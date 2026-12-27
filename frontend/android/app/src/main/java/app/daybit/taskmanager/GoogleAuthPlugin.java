package app.daybit.taskmanager;

import android.app.Activity;
import android.os.CancellationSignal;
import android.util.Log;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.GetCredentialUnsupportedException;
import androidx.credentials.exceptions.NoCredentialException;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import com.google.firebase.auth.AuthCredential;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseUser;
import com.google.firebase.auth.GoogleAuthProvider;

@CapacitorPlugin(name = "GoogleAuth")
public class GoogleAuthPlugin extends Plugin {
    private static final String TAG = "GoogleAuthPlugin";

    @PluginMethod
    public void signIn(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Android activity is unavailable.", "NO_ACTIVITY");
            return;
        }

        String serverClientId = resolveServerClientId(call);
        if (serverClientId == null || serverClientId.isEmpty()) {
            call.reject(
                "Missing default_web_client_id. Check google-services.json includes a Web OAuth client (client_type: 3).",
                "CONFIG_ERROR"
            );
            return;
        }

        CredentialManager credentialManager = CredentialManager.create(activity);
        GetSignInWithGoogleOption googleIdOption = new GetSignInWithGoogleOption.Builder(serverClientId)
            .build();
        GetCredentialRequest request = new GetCredentialRequest.Builder()
            .addCredentialOption(googleIdOption)
            .build();

        CancellationSignal cancellationSignal = new CancellationSignal();
        credentialManager.getCredentialAsync(
            activity,
            request,
            cancellationSignal,
            ContextCompat.getMainExecutor(activity),
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(@NonNull GetCredentialResponse response) {
                    handleCredentialResponse(call, response);
                }

                @Override
                public void onError(@NonNull GetCredentialException e) {
                    Log.w(TAG, "Credential Manager sign-in failed", e);
                    String message = safeMessage(e);
                    if (e instanceof GetCredentialCancellationException) {
                        call.reject("Google Sign-In was canceled.", "CANCELLED");
                    } else if (e instanceof NoCredentialException) {
                        call.reject(
                            "No Google account is available on this device. Add a Google account in Settings or sign in with Email & Password.",
                            "NO_CREDENTIAL"
                        );
                    } else if (e instanceof GetCredentialUnsupportedException) {
                        call.reject(
                            "Google Credential Manager is not supported on this device. Please update Google Play Services or use Email & Password.",
                            "UNSUPPORTED"
                        );
                    } else if (isConfigError(message)) {
                        call.reject(
                            "Google Sign-In is not configured for this APK's SHA-1 fingerprint. Add the SHA-1 key in Firebase Console, replace google-services.json, and rebuild.",
                            "CONFIG_ERROR"
                        );
                    } else {
                        call.reject(message, "CREDENTIAL_ERROR");
                    }
                }
            }
        );
    }

    @PluginMethod
    public void restore(PluginCall call) {
        FirebaseUser user = FirebaseAuth.getInstance().getCurrentUser();
        if (user == null) {
            call.resolve(new JSObject());
            return;
        }
        user.getIdToken(false)
            .addOnSuccessListener(token -> {
                JSObject result = new JSObject();
                result.put("idToken", token.getToken());
                call.resolve(result);
            })
            .addOnFailureListener(e -> call.reject("Could not restore Google sign-in.", "AUTH_ERROR"));
    }

    @PluginMethod
    public void signOut(PluginCall call) {
        FirebaseAuth.getInstance().signOut();
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }

        CredentialManager credentialManager = CredentialManager.create(activity);
        ClearCredentialStateRequest clearRequest = new ClearCredentialStateRequest();
        credentialManager.clearCredentialStateAsync(
            clearRequest,
            new CancellationSignal(),
            ContextCompat.getMainExecutor(activity),
            new CredentialManagerCallback<Void, ClearCredentialException>() {
                @Override
                public void onResult(Void unused) {
                    call.resolve();
                }

                @Override
                public void onError(@NonNull ClearCredentialException e) {
                    Log.w(TAG, "Failed to clear credential state", e);
                    call.resolve();
                }
            }
        );
    }

    private void handleCredentialResponse(PluginCall call, GetCredentialResponse response) {
        Credential credential = response.getCredential();
        if (!(credential instanceof CustomCredential)
            || !GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())) {
            call.reject("Unexpected credential type returned by Google.", "INVALID_CREDENTIAL");
            return;
        }

        final GoogleIdTokenCredential googleCredential;
        try {
            googleCredential = GoogleIdTokenCredential.createFrom(credential.getData());
        } catch (Exception e) {
            call.reject("Failed to parse Google ID token: " + safeMessage(e), "INVALID_CREDENTIAL");
            return;
        }

        String googleIdToken = googleCredential.getIdToken();
        if (googleIdToken == null || googleIdToken.isEmpty()) {
            call.reject("Google returned an empty ID token.", "INVALID_CREDENTIAL");
            return;
        }

        AuthCredential firebaseCredential = GoogleAuthProvider.getCredential(googleIdToken, null);
        FirebaseAuth.getInstance()
            .signInWithCredential(firebaseCredential)
            .addOnSuccessListener(authResult -> {
                FirebaseUser firebaseUser = authResult.getUser();
                if (firebaseUser == null) {
                    call.reject("Firebase authentication returned no user.", "AUTH_ERROR");
                    return;
                }

                firebaseUser.getIdToken(false)
                    .addOnSuccessListener(tokenResult -> {
                        String firebaseIdToken = tokenResult.getToken();
                        if (firebaseIdToken == null || firebaseIdToken.isEmpty()) {
                            call.reject("Failed to retrieve Firebase ID token.", "AUTH_ERROR");
                            return;
                        }

                        JSObject result = new JSObject();
                        result.put("idToken", firebaseIdToken);
                        result.put("googleIdToken", googleIdToken);
                        result.put(
                            "email",
                            firebaseUser.getEmail() != null ? firebaseUser.getEmail() : googleCredential.getId()
                        );
                        result.put("displayName", firebaseUser.getDisplayName() != null ? firebaseUser.getDisplayName() : "");
                        result.put("photoUrl", firebaseUser.getPhotoUrl() != null ? firebaseUser.getPhotoUrl().toString() : "");
                        result.put("uid", firebaseUser.getUid());
                        call.resolve(result);
                    })
                    .addOnFailureListener(e ->
                        call.reject("Failed to retrieve Firebase ID token: " + safeMessage(e), "AUTH_ERROR")
                    );
            })
            .addOnFailureListener(e ->
                call.reject("Firebase Google Sign-In failed: " + safeMessage(e), "AUTH_ERROR")
            );
    }

    private String resolveServerClientId(PluginCall call) {
        String provided = call.getString("serverClientId");
        if (provided != null && !provided.trim().isEmpty()) {
            return provided.trim();
        }
        int resId = getContext().getResources().getIdentifier(
            "default_web_client_id",
            "string",
            getContext().getPackageName()
        );
        if (resId != 0) {
            return getContext().getString(resId);
        }
        return null;
    }

    private boolean isConfigError(String message) {
        String lower = message.toLowerCase();
        return lower.contains("28444")
            || lower.contains("developer console")
            || lower.contains("sha-1")
            || lower.contains("invalid_audience")
            || lower.contains("not registered")
            || lower.contains("reauth failed")
            || lower.contains("[10]");
    }

    private String safeMessage(Throwable t) {
        String msg = t.getMessage();
        return (msg == null || msg.trim().isEmpty()) ? t.getClass().getSimpleName() : msg.trim();
    }
}
