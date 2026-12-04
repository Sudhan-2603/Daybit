import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { firebaseAuth } from './firebase';

export interface GmailAttachment {
  filename: string;
  mimeType: string;
  size: number;
}

export interface GmailMessage {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  body: string;
  unread: boolean;
  labelIds: string[];
  attachments: GmailAttachment[];
}

export interface GmailInboxPage {
  messages: GmailMessage[];
  nextPageToken?: string;
  resultSizeEstimate?: number;
}

const GMAIL_TOKEN_KEY = 'daybit.gmail_access_token';
const GMAIL_EMAIL_KEY = 'daybit.gmail_email';
export const GOOGLE_GMAIL_API_KEY =
  import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAyrC1S8pwDBHDDN8xQlttqVRv4T-eWnU4';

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

export async function connectGmailWithToken(
  accessToken: string,
  fallbackEmail?: string
): Promise<{ accessToken: string; email: string }> {
  const cleanToken = accessToken.trim();
  if (!cleanToken) {
    throw new Error('Please enter a valid Gmail OAuth access token.');
  }

  let resolvedEmail = fallbackEmail?.trim() || 'Connected Gmail';
  try {
    const profileRes = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/profile?key=${encodeURIComponent(GOOGLE_GMAIL_API_KEY)}`,
      {
        headers: { Authorization: `Bearer ${cleanToken}` },
      }
    );
    if (profileRes.ok) {
      const profile = await profileRes.json();
      if (profile.emailAddress) {
        resolvedEmail = profile.emailAddress;
      }
    } else if (profileRes.status === 401) {
      throw new Error('Invalid or expired Gmail OAuth access token.');
    }
  } catch (err: any) {
    if (err?.message?.includes('Invalid or expired')) throw err;
  }

  localStorage.setItem(GMAIL_TOKEN_KEY, cleanToken);
  localStorage.setItem(GMAIL_EMAIL_KEY, resolvedEmail);

  return { accessToken: cleanToken, email: resolvedEmail };
}

function getHeader(headers: { name: string; value: string }[] | undefined, key: string): string {
  if (!headers) return '';
  const match = headers.find((h) => h.name.toLowerCase() === key.toLowerCase());
  return match?.value || '';
}

function decodeBase64Url(data: string): string {
  try {
    const base64 = data.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4;
    const padded = pad ? base64 + '='.repeat(4 - pad) : base64;
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return '';
  }
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractBodyAndAttachments(payload: any): { body: string; attachments: GmailAttachment[] } {
  let plainText = '';
  let htmlText = '';
  const attachments: GmailAttachment[] = [];

  const walk = (part: any) => {
    if (!part) return;
    if (part.filename && part.filename.trim().length > 0) {
      attachments.push({
        filename: part.filename,
        mimeType: part.mimeType || 'application/octet-stream',
        size: part.body?.size || 0,
      });
    }
    if (part.mimeType === 'text/plain' && part.body?.data && !plainText) {
      plainText = decodeBase64Url(part.body.data);
    } else if (part.mimeType === 'text/html' && part.body?.data && !htmlText) {
      htmlText = decodeBase64Url(part.body.data);
    }
    if (Array.isArray(part.parts)) {
      part.parts.forEach(walk);
    }
  };

  walk(payload);

  if (!plainText && !htmlText && payload?.body?.data) {
    plainText = decodeBase64Url(payload.body.data);
  }

  const body = plainText.trim() || (htmlText ? stripHtmlTags(htmlText) : '');
  return { body, attachments };
}

export async function fetchGmailInbox(
  accessToken: string,
  maxResults = 25,
  query = 'in:inbox',
  pageToken?: string
): Promise<GmailInboxPage> {
  const params = new URLSearchParams({
    maxResults: String(maxResults),
    q: query,
    key: GOOGLE_GMAIL_API_KEY,
  });
  if (pageToken) {
    params.set('pageToken', pageToken);
  }

  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?${params.toString()}`,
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
  if (messageRefs.length === 0) {
    return {
      messages: [],
      nextPageToken: listJson.nextPageToken,
      resultSizeEstimate: listJson.resultSizeEstimate || 0,
    };
  }

  const details = await Promise.all(
    messageRefs.map(async (ref) => {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${ref.id}?format=full&key=${encodeURIComponent(GOOGLE_GMAIL_API_KEY)}`,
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
      const { body, attachments } = extractBodyAndAttachments(msg.payload);

      return {
        id: msg.id,
        threadId: msg.threadId,
        subject: getHeader(headers, 'Subject') || '(No Subject)',
        from: getHeader(headers, 'From') || 'Unknown sender',
        to: getHeader(headers, 'To') || '',
        date: getHeader(headers, 'Date') || '',
        snippet: msg.snippet || '',
        body: body || msg.snippet || '',
        unread: labelIds.includes('UNREAD'),
        labelIds,
        attachments,
      } satisfies GmailMessage;
    })
  );

  return {
    messages: details.filter((item): item is GmailMessage => item !== null),
    nextPageToken: listJson.nextPageToken,
    resultSizeEstimate: listJson.resultSizeEstimate,
  };
}
