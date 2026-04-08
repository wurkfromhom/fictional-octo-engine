import { google } from 'googleapis';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getStore, updateStore } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOKENS_FILE = path.join(__dirname, 'tokens.json');

const SCOPES = ['https://www.googleapis.com/auth/gmail.modify'];

function createOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3001/api/auth/callback'
  );
}

export function getAuthUrl() {
  const client = createOAuth2Client();
  return client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
  });
}

export async function handleCallback(code) {
  const client = createOAuth2Client();
  const { tokens } = await client.getToken(code);
  saveTokens(tokens);
  updateStore({ authenticated: true, tokens });
  return tokens;
}

function saveTokens(tokens) {
  fs.writeFileSync(TOKENS_FILE, JSON.stringify(tokens, null, 2));
}

export function initAuth() {
  if (fs.existsSync(TOKENS_FILE)) {
    const tokens = JSON.parse(fs.readFileSync(TOKENS_FILE, 'utf8'));
    updateStore({ authenticated: true, tokens });
    return true;
  }
  return false;
}

export function clearAuth() {
  if (fs.existsSync(TOKENS_FILE)) fs.unlinkSync(TOKENS_FILE);
  updateStore({
    authenticated: false,
    tokens: null,
    lastRun: null,
    results: { important: [], notImportant: [], trash: [] },
  });
}

export async function getGmailClient() {
  const { tokens } = getStore();
  if (!tokens) throw new Error('Not authenticated with Gmail');

  const client = createOAuth2Client();
  client.setCredentials(tokens);

  // Persist refreshed tokens automatically
  client.on('tokens', (newTokens) => {
    const merged = { ...tokens, ...newTokens };
    saveTokens(merged);
    updateStore({ tokens: merged });
  });

  return google.gmail({ version: 'v1', auth: client });
}

export async function fetchRecentEmails() {
  const gmail = await getGmailClient();

  const listRes = await gmail.users.messages.list({
    userId: 'me',
    q: 'is:unread newer_than:1d',
    maxResults: 50,
  });

  const messages = listRes.data.messages || [];

  const emails = await Promise.all(
    messages.map(async ({ id }) => {
      const msg = await gmail.users.messages.get({
        userId: 'me',
        id,
        format: 'metadata',
        metadataHeaders: ['From', 'Subject', 'Date'],
      });

      const headers = msg.data.payload.headers;
      const get = (name) => headers.find((h) => h.name === name)?.value || '';

      return {
        id,
        from: get('From'),
        subject: get('Subject') || '(no subject)',
        date: get('Date'),
        snippet: msg.data.snippet || '',
      };
    })
  );

  return emails;
}

export async function markAsImportant(emailId) {
  const gmail = await getGmailClient();
  await gmail.users.messages.modify({
    userId: 'me',
    id: emailId,
    requestBody: { addLabelIds: ['STARRED', 'IMPORTANT'] },
  });
}

export async function moveToTrash(emailId) {
  const gmail = await getGmailClient();
  await gmail.users.messages.trash({ userId: 'me', id: emailId });
}
