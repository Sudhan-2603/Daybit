use std::{
    future::IntoFuture,
    net::{Ipv4Addr, Ipv6Addr},
    sync::Mutex,
    time::Duration,
};

use axum::{
    body::Bytes,
    extract::{ws::Message, WebSocketUpgrade},
    http::{header, HeaderMap, StatusCode},
    response::Html,
    routing::get,
    Router,
};
use tokio::{net::TcpListener, sync::oneshot, time::timeout};
use uuid::Uuid;

#[derive(Default)]
pub struct PendingLogin(Mutex<Option<oneshot::Sender<()>>>);

#[tauri::command]
pub fn cancel_google_login(pending: tauri::State<'_, PendingLogin>) {
    // Dropping the sender wakes the waiting command and closes the socket.
    pending.0.lock().unwrap().take();
}

#[tauri::command]
pub async fn google_login(
    window: tauri::WebviewWindow,
    pending: tauri::State<'_, PendingLogin>,
) -> Result<String, String> {
    let (cancel, cancelled) = oneshot::channel();
    pending.0.lock().unwrap().replace(cancel);
    let result = tokio::select! {
        _ = cancelled => return Err("Sign-in cancelled.".into()),
        result = timeout(Duration::from_secs(300), browser_login(&window)) =>
            result.map_err(|_| "Google sign-in timed out. Please start again.")?,
    };
    let _ = window.unminimize();
    let _ = window.set_focus();
    result
}

async fn browser_login(window: &tauri::WebviewWindow) -> Result<String, String> {
    use tauri::Manager;
    let script = window
        .app_handle()
        .asset_resolver()
        .get("desktop-auth/signin.js".into())
        .filter(|asset| asset.mime_type.contains("javascript"))
        .ok_or("The Daybit browser sign-in page is missing. Rebuild the desktop app.")?;
    let script = Bytes::from(script.bytes);
    let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0))
        .await
        .map_err(|_| "Daybit could not open a local connection for Google sign-in.")?;
    let port = listener
        .local_addr()
        .map_err(|_| "Could not start sign-in.")?
        .port();
    // Firebase authorizes the hostname localhost. A browser can resolve it to
    // either loopback address. Do not open a port owned by a second listener.
    let ipv6 = match TcpListener::bind((Ipv6Addr::LOCALHOST, port)).await {
        Ok(listener) => Some(listener),
        Err(e) if e.kind() == std::io::ErrorKind::AddrInUse => {
            return Err("The local sign-in port is busy. Please try again.".into());
        }
        Err(_) => None, // IPv6 can be disabled on the device.
    };
    let host = format!("localhost:{port}");
    let origin = format!("http://{host}");
    let attempt = Uuid::new_v4().simple().to_string();
    let url = format!("{origin}/#{attempt}");
    let (connected, connection) = oneshot::channel();
    let connected = std::sync::Arc::new(Mutex::new(Some(connected)));

    let routes = Router::new()
        .route(
            "/",
            get(|| async {
                (
                    [
                        (header::CACHE_CONTROL, "no-store"),
                        (
                            header::CONTENT_SECURITY_POLICY,
                            "frame-ancestors 'none'; base-uri 'none'",
                        ),
                    ],
                    Html(include_str!("signin.html")),
                )
            }),
        )
        .route(
            "/signin.js",
            get(move || async move {
                (
                    [
                        (header::CONTENT_TYPE, "text/javascript"),
                        (header::CACHE_CONTROL, "no-store"),
                    ],
                    script,
                )
            }),
        )
        .route(
            "/session",
            get(move |headers: HeaderMap, ws: WebSocketUpgrade| async move {
                // Only the tab opened by this attempt has the random subprotocol.
                if headers.get(header::HOST).and_then(|v| v.to_str().ok()) != Some(host.as_str())
                    || headers.get(header::ORIGIN).and_then(|v| v.to_str().ok())
                        != Some(origin.as_str())
                    || headers
                        .get(header::SEC_WEBSOCKET_PROTOCOL)
                        .and_then(|v| v.to_str().ok())
                        != Some(attempt.as_str())
                {
                    return Err(StatusCode::FORBIDDEN);
                }
                let sender = connected.lock().unwrap().take().ok_or(StatusCode::GONE)?;
                Ok(ws
                    .protocols([attempt])
                    .max_message_size(16384)
                    .max_frame_size(16384)
                    .on_upgrade(move |socket| async move {
                        let _ = sender.send(socket);
                    }))
            }),
        );

    open::that_detached(url)
        .map_err(|_| "Could not open your default browser. Check your default browser settings.")?;
    // Stop accepting connections as soon as the single browser tab is attached.
    let ipv4_server = axum::serve(listener, routes.clone()).into_future();
    let ipv6_server = async move {
        match ipv6 {
            Some(listener) => axum::serve(listener, routes).await,
            None => std::future::pending().await,
        }
    };
    let mut socket = tokio::select! {
        _ = ipv4_server => return Err("The sign-in connection stopped.".into()),
        _ = ipv6_server => return Err("The sign-in connection stopped.".into()),
        result = connection => result.map_err(|_| "Could not connect to the sign-in tab.")?,
    };
    let Some(Ok(Message::Text(token))) = socket.recv().await else {
        return Err("The browser tab closed before sign-in finished. Please try again.".into());
    };
    if token.split('.').count() != 3 || token.split('.').any(str::is_empty) {
        return Err("Google sign-in returned an incomplete response. Please try again.".into());
    }
    let _ = socket.send(Message::Text("received".into())).await;
    let _ = socket.close().await;
    Ok(token)
}
