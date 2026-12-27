mod browser_login;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(browser_login::PendingLogin::default())
        .invoke_handler(tauri::generate_handler![
            browser_login::google_login,
            browser_login::cancel_google_login
        ])
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_notification::init())
        .run(tauri::generate_context!())
        .expect("error while running Daybit Tauri application");
}

