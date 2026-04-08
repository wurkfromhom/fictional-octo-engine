import Anthropic from '@anthropic-ai/sdk';
import { fetchRecentEmails, markAsImportant, moveToTrash } from './gmail.js';
import { updateStore } from './store.js';

const client = new Anthropic();

async function categorizeEmail(email) {
  const response = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 256,
    thinking: { type: 'adaptive' },
    messages: [
      {
        role: 'user',
        content: `Categorize this email into exactly one of three categories.

Categories:
- "important": Requires action, time-sensitive, from a known contact, work/finance/health related, personal messages
- "not_important": Newsletters, social media notifications, promotions you might read later, receipts/confirmations
- "trash": Spam, mass marketing blasts, unsolicited ads, automated system alerts you don't need

Email details:
From: ${email.from}
Subject: ${email.subject}
Preview: ${email.snippet}

Respond ONLY with valid JSON (no extra text):
{"category": "important" | "not_important" | "trash", "reason": "one sentence reason"}`,
      },
    ],
  });

  const text = response.content.find((b) => b.type === 'text')?.text || '';

  try {
    const match = text.match(/\{[\s\S]*?\}/);
    if (match) return JSON.parse(match[0]);
  } catch (_) {}

  return { category: 'not_important', reason: 'Unable to parse response' };
}

export async function runCategorization() {
  updateStore({ running: true });

  try {
    const emails = await fetchRecentEmails();
    const results = { important: [], notImportant: [], trash: [] };

    for (const email of emails) {
      const { category, reason } = await categorizeEmail(email);
      const entry = { ...email, reason };

      if (category === 'important') {
        await markAsImportant(email.id);
        results.important.push(entry);
      } else if (category === 'trash') {
        await moveToTrash(email.id);
        results.trash.push(entry);
      } else {
        results.notImportant.push(entry);
      }
    }

    const lastRun = new Date().toISOString();
    updateStore({ running: false, lastRun, results });
    return results;
  } catch (err) {
    updateStore({ running: false });
    throw err;
  }
}
