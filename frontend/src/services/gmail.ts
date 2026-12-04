import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { firebaseAuth } from './firebase';

export interface GmailMessage {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
  unread: boolean;
  labelIds: string[];
}

const GMAIL_TOKEN_KEY = 'daybit.gmail_access_token';
const GMAIL_EMAIL_KEY = 'daybit.gmail_email';

const gmailProvider = new GoogleAuthProvider();
gmailProvider.addScope('https://www.googleapis.com/auth/gmail.readonly');
gmailProvider.setCustomParameters({ prompt: 'consent select_account' });

export function getStoredGmailSession(): { accessToken: string | null; email: string | null } {
  return {
    accessToken: localStorage.getItem(GMAIL_TOKEN_KEY),
    email: localStorage.getItem(GMAIL_EMAIL_KEY),
  };
}

export function disconnectGmail(): void {
  localStorage.removeItem(GMAIL_TOKEN_KEY);
  localStorage.removeItem(GMAIL_EMAIL_KEY);
}

export async function connectGmail(): Promise<{ accessToken: string; email: string }> {
  const result = await signInWithPopup(firebaseAuth, gmailProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken;
  const email = result.user?.email || 'Connected Gmail';

  if (!accessToken) {
    throw new Error('Google did not return a Gmail API access token. Please allow Gmail read access and try again.');
  }

  localStorage.setItem(GMAIL_TOKEN_KEY, accessToken);
  localStorage.setItem(GMAIL_EMAIL_KEY, email);

  return { accessToken, email };
}

function getHeader(headers: { name: string; value: string }[] | undefined, key: string): string {
  if (!headers) return '';
  const match = headers.find((h) => h.name.toLowerCase() === key.toLowerCase());
  return match?.value || '';
}

export async function fetchGmailInbox(
  accessToken: string,
  maxResults = 15,
  query = 'in:inbox'
): Promise<GmailMessage[]> {
  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}&q=${encodeURIComponent(query)}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (listRes.status === 401) {
    disconnectGmail();
    throw new Error('Gmail session expired. Please reconnect your Gmail account.');
  }

  if (!listRes.ok) {
    const errText = await listRes.text().catch(() => '');
    throw new Error(`Gmail API error (${listRes.status}): ${errText || 'Failed to load messages'}`);
  }

  const listJson = await listRes.json();
  const messageRefs: { id: string; threadId: string }[] = listJson.messages || [];
  if (messageRefs.length === 0) return [];

  const details = await Promise.all(
    messageRefs.map(async (ref) => {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${ref.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );
      if (!msgRes.ok) return null;
      const msg = await msgRes.json();
      const headers = msg.payload?.headers as { name: string; value: string }[] | undefined;
      const labelIds: string[] = msg.labelIds || [];
      return {
        id: msg.id,
        threadId: msg.threadId,
        subject: getHeader(headers, 'Subject') || '(No Subject)',
        from: getHeader(headers, 'From') || 'Unknown sender',
        date: getHeader(headers, 'Date') || '',
        snippet: msg.snippet || '',
        unread: labelIds.includes('UNREAD'),
        labelIds,
      } satisfies GmailMessage;
    })
  );

  return details.filter((item): item is GmailMessage => item !== null);
}
