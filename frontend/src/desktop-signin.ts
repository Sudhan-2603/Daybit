import { initializeApp } from 'firebase/app';
import {
  browserPopupRedirectResolver, GoogleAuthProvider, inMemoryPersistence,
  initializeAuth, signInWithPopup,
} from 'firebase/auth';
import { firebaseConfig } from './services/firebaseConfig';

const attempt = location.hash.slice(1);
history.replaceState(null, '', '/');
const button = document.querySelector('button')!;
const status = document.querySelector('[role="status"]')!;
const heading = document.querySelector('h1')!;
const expired = 'This connection has ended. Start sign-in again from Daybit.';

function connect() {
  const auth = initializeAuth(initializeApp(firebaseConfig), {
    persistence: inMemoryPersistence,
    popupRedirectResolver: browserPopupRedirectResolver,
  });
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  // Keep one live connection to the app that opened this tab. Never reconnect
  // or send credentials to a port that may have since been reused.
  const socket = new WebSocket('ws://' + location.host + '/session', attempt);
  let sent = false;
  let received = false;
  socket.onopen = () => {
    status.textContent = 'Choose your Google account to open your workspace in the desktop app.';
    button.disabled = false;
  };
  socket.onclose = () => {
    button.hidden = true;
    if (!received) status.textContent = expired;
  };
  socket.onmessage = event => {
    if (!sent || event.data !== 'received') return;
    received = true;
    heading.textContent = 'Return to Daybit';
    status.textContent = 'Daybit received your Google sign-in. You can close this tab.';
    button.hidden = true;
  };
  button.onclick = async () => {
    button.disabled = true;
    status.textContent = 'Finish signing in with Google in the new window.';
    try {
      const result = await signInWithPopup(auth, provider);
      const token = await result.user.getIdToken();
      if (socket.readyState !== WebSocket.OPEN) return;
      sent = true;
      socket.send(token);
      status.textContent = 'Returning to Daybit…';
    } catch (err) {
      if (socket.readyState !== WebSocket.OPEN) return;
      const code = (err as { code?: string }).code;
      status.textContent = code === 'auth/popup-blocked'
        ? 'Allow pop-ups for this page and try again.'
        : code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request'
          ? 'The Google window closed before sign-in finished. Please try again.'
          : 'Google sign-in failed' + (code ? ' (' + code + ')' : '') + '. Please try again.';
      button.disabled = false;
    }
  };
}

if (location.hostname === 'localhost' && /^[a-f0-9]{32}$/.test(attempt)) {
  connect();
} else {
  status.textContent = expired;
}
