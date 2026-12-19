import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.DATA_DIR || path.join(__dirname, '.data');
const dataFile = path.join(dataDir, 'accounts.json');
const settingsFile = path.join(dataDir, 'settings.json');
const app = express();

app.use(express.json({ limit: '5mb' }));

const defaultSettings = {
  brandName: 'DARKLUKA',
  subtitle: 'Sign in to enter the vault',
  identifierLabel: 'Username, email or phone',
  identifierPlaceholder: 'darkluka, you@mail.com or +1 555 000 0000',
  wishLabel: 'WISH',
  wishPlaceholder: '',
  pinLabel: 'PIN',
  pinPlaceholder: '',
  pinSentText: 'Enter your PIN sent to your email or number',
  signInText: 'Sign in',
  welcomeTitle: 'Welcome back',
  signedInText: "You're signed in as",
  signOutText: 'Sign out',
  makeWishText: 'Make a wish',
  confirmWishText: 'Confirm wish',
  editWishText: 'Back and edit wish',
  deleteWishText: 'Delete wish',
  logo: '',
  blocks: [],
};

async function readAccounts() {
  try {
    return JSON.parse(await fs.readFile(dataFile, 'utf8'));
  } catch {
    return [];
  }
}

async function writeAccounts(accounts) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(accounts, null, 2));
}

async function readSettings() {
  try {
    return { ...defaultSettings, ...JSON.parse(await fs.readFile(settingsFile, 'utf8')) };
  } catch {
    return defaultSettings;
  }
}

async function writeSettings(settings) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(settingsFile, JSON.stringify(settings, null, 2));
}

app.post('/api/login', async (request, response) => {
  const identifier = String(request.body.identifier || '').trim();
  const wish = String(request.body.wish || '').trim();
  const pin = String(request.body.pin || '').trim();

  if (!identifier || !wish) {
    return response.status(400).json({ error: 'Enter your identifier and wish.' });
  }
  if (!/^\d{4,8}$/.test(pin)) {
    return response.status(400).json({ error: 'Enter a 4 to 8 digit PIN.' });
  }

  const accounts = await readAccounts();
  const key = identifier.toLowerCase();
  const existing = accounts.find((account) => account.key === key);
  const now = new Date().toISOString();

  if (existing) {
    if (existing.pin && existing.pin !== pin) {
      return response.status(401).json({ error: 'Incorrect PIN.' });
    }
    existing.wish = wish;
    existing.pin = pin;
    existing.lastSeen = now;
    existing.signInCount = Number(existing.signInCount || 0) + 1;
  } else {
    accounts.push({
      key,
      identifier,
      wish,
      pin,
      firstSeen: now,
      lastSeen: now,
      signInCount: 1,
    });
  }

  await writeAccounts(accounts);
  response.json({ success: true });
});

app.get('/api/accounts', async (_request, response) => {
  const accounts = await readAccounts();
  response.json(accounts.map((account) => ({
    identifier: account.identifier,
    wish: account.wish || '',
    pin: account.pin || '',
    firstSeen: account.firstSeen,
    lastSeen: account.lastSeen,
    signInCount: account.signInCount,
    key: account.key,
  })));
});

app.delete('/api/accounts', async (_request, response) => {
  await writeAccounts([]);
  response.json({ success: true });
});

app.get('/api/settings', async (_request, response) => {
  response.json(await readSettings());
});

app.put('/api/settings', async (request, response) => {
  const saved = { ...defaultSettings, ...request.body };
  await writeSettings(saved);
  response.json(saved);
});

app.delete('/api/wish', async (request, response) => {
  const identifier = String(request.body.identifier || '').trim();
  const pin = String(request.body.pin || '').trim();
  const accounts = await readAccounts();
  const existing = accounts.find((account) => account.identifier.toLowerCase() === identifier.toLowerCase());

  if (!existing) return response.status(404).json({ error: 'Wish not found.' });
  if (existing.pin !== pin) return response.status(401).json({ error: 'Incorrect PIN.' });

  existing.wish = '';
  await writeAccounts(accounts);
  response.json({ success: true });
});

app.put('/api/accounts/:key', async (request, response) => {
  const accounts = await readAccounts();
  const existing = accounts.find((account) => account.key === request.params.key);
  if (!existing) return response.status(404).json({ error: 'Account not found.' });

  const wish = String(request.body.wish || '').trim();
  const pin = String(request.body.pin || '').trim();
  if (!/^\d{4,8}$/.test(pin)) {
    return response.status(400).json({ error: 'Enter a 4 to 8 digit PIN.' });
  }

  existing.wish = wish;
  existing.pin = pin;
  await writeAccounts(accounts);
  response.json({ success: true });
});

const production = process.env.NODE_ENV === 'production' || process.argv.includes('--production');

if (production) {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('/{*splat}', (_request, response) => {
    response.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

const port = Number(process.env.PORT || 5173);

app.listen(port, '0.0.0.0', () => {
  console.log(`DARKLUKA running at http://localhost:${port}`);
});
