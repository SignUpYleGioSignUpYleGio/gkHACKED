import { useEffect, useState } from 'react';
import {
  User,
  ShieldCheck,
  CheckCircle2,
  Users,
  Clock3,
  Trash2,
  ArrowLeft,
  Palette,
  Save,
  Image as ImageIcon,
  Plus,
  Type,
  MapPin,
  Lock,
  Search,
  Radar,
  Activity,
  Database,
  Fingerprint,
} from 'lucide-react';

type FormValues = {
  identifier: string;
  wish: string;
  pin: string;
};

type SiteSettings = {
  brandName: string;
  subtitle: string;
  identifierLabel: string;
  identifierPlaceholder: string;
  signInText: string;
  welcomeTitle: string;
  signOutText: string;
  logo: string;
  wishLabel: string;
  wishPlaceholder: string;
  pinLabel: string;
  pinPlaceholder: string;
  pinSentText: string;
  makeWishText: string;
  confirmWishText: string;
  editWishText: string;
  blocks: PageBlock[];
};

type PageBlock = {
  id: string;
  type: 'text' | 'logo';
  text: string;
  image: string;
  x: number;
  y: number;
  width: number;
};

const defaultSettings: SiteSettings = {
  brandName: 'DARKLUKA',
  subtitle: 'Sign in to enter the vault',
  identifierLabel: 'Username, email or phone',
  identifierPlaceholder: 'darkluka, you@mail.com or +1 555 000 0000',
  signInText: 'Sign in',
  welcomeTitle: 'Welcome back',
  signOutText: 'Sign out',
  logo: '',
  wishLabel: 'WISH',
  wishPlaceholder: '',
  pinLabel: 'PIN',
  pinPlaceholder: '',
  pinSentText: 'Enter your PIN sent to your email or number',
  makeWishText: 'Make a wish',
  confirmWishText: 'Confirm wish',
  editWishText: 'Edit wish',
  blocks: [],
};

type AccountRecord = {
  key: string;
  identifier: string;
  wish: string;
  pin: string;
  firstSeen: string;
  lastSeen: string;
  signInCount: number;
};

export default function App() {
  const [form, setForm] = useState<FormValues>({ identifier: '', wish: '', pin: '' });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(window.location.pathname === '/admin');
  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [askingPin, setAskingPin] = useState(false);
  const [placeMode, setPlaceMode] = useState<'text' | 'logo' | null>(null);
  const [blockText, setBlockText] = useState('');
  const [blockLogo, setBlockLogo] = useState('');

  async function loadAccounts() {
    const response = await fetch('/api/accounts');
    if (response.ok) setAccounts(await response.json());
  }

  async function loadSettings() {
    const response = await fetch('/api/settings');
    if (response.ok) setSettings(await response.json());
  }

  async function saveSettings() {
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    setSettingsSaved(true);
    window.setTimeout(() => setSettingsSaved(false), 1800);
  }

  useEffect(() => {
    loadSettings();
    if (isAdmin) loadAccounts();

    const handlePopState = () => setIsAdmin(window.location.pathname === '/admin');
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isAdmin]);

  function navigate(path: string) {
    window.history.pushState({}, '', path);
    setIsAdmin(path === '/admin');
  }

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!form.identifier.trim()) {
      setError('Enter your username, email or phone.');
      return;
    }
    if (!form.wish.trim()) {
      setError('Enter your wish.');
      return;
    }

    if (!askingPin) {
      setAskingPin(true);
      setError(null);
      return;
    }

    if (!/^\d{4,8}$/.test(form.pin)) {
      setError('Enter a 4 to 8 digit PIN.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: form.identifier, wish: form.wish, pin: form.pin }),
      });
      const result = await response.json();

      if (!response.ok) {
        setError(result.error || 'Sign-in failed.');
        return;
      }

      setSignedIn(true);
    } catch {
      setError('Cannot reach the server.');
    } finally {
      setLoading(false);
    }
  }

  async function clearAccounts() {
    await fetch('/api/accounts', { method: 'DELETE' });
    setAccounts([]);
  }

  async function updateAccount(account: AccountRecord) {
    await fetch(`/api/accounts/${encodeURIComponent(account.key)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ wish: account.wish, pin: account.pin }),
    });
  }

  function placeBlock(event: React.MouseEvent<HTMLDivElement>) {
    if (!placeMode) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;

    if (placeMode === 'text' && !blockText.trim()) return;
    if (placeMode === 'logo' && !blockLogo) return;

    const block: PageBlock = {
      id: crypto.randomUUID(),
      type: placeMode,
      text: placeMode === 'text' ? blockText.trim() : '',
      image: placeMode === 'logo' ? blockLogo : '',
      x,
      y,
      width: placeMode === 'logo' ? 120 : 220,
    };

    setSettings((current) => ({ ...current, blocks: [...(current.blocks || []), block] }));
    setPlaceMode(null);
  }

  function removeBlock(id: string) {
    setSettings((current) => ({
      ...current,
      blocks: (current.blocks || []).filter((block) => block.id !== id),
    }));
  }

  const inputWrap =
    'flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 transition-colors focus-within:border-lime-400/60 focus-within:bg-white/[0.07]';
  const inputField =
    'w-full bg-transparent py-3 text-sm text-neutral-100 placeholder-neutral-500 outline-none';

  return (
    <div className="relative min-h-screen overflow-hidden bg-neutral-950 text-neutral-100">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-lime-500/10 blur-3xl" />

      {(settings.blocks || []).map((block) => (
        <div
          key={block.id}
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${block.x}%`, top: `${block.y}%`, width: block.width }}
        >
          {block.type === 'text' ? (
            <p className="text-center text-sm font-medium text-white drop-shadow-lg">{block.text}</p>
          ) : (
            <img src={block.image} alt="" className="h-auto w-full object-contain drop-shadow-lg" />
          )}
        </div>
      ))}

      {isAdmin ? (
        <main className="relative mx-auto min-h-screen w-full max-w-5xl px-4 py-8 sm:py-12">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-[0.2em] text-lime-400">DARKLUKA</p>
              <h1 className="text-2xl font-bold text-white">Admin panel</h1>
            </div>
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm text-neutral-300 transition hover:bg-white/5"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
          </div>

          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-neutral-900/60 p-5">
              <Users className="mb-3 h-5 w-5 text-lime-400" />
              <p className="text-sm text-neutral-400">Saved accounts</p>
              <p className="mt-1 text-3xl font-bold text-white">{accounts.length}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-neutral-900/60 p-5">
              <Clock3 className="mb-3 h-5 w-5 text-lime-400" />
              <p className="text-sm text-neutral-400">Total sign-ins</p>
              <p className="mt-1 text-3xl font-bold text-white">
                {accounts.reduce((total, account) => total + account.signInCount, 0)}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/60">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h2 className="font-semibold text-white">Accounts</h2>
            </div>

            {accounts.length === 0 ? (
              <p className="px-5 py-12 text-center text-sm text-neutral-500">No accounts have been saved yet.</p>
            ) : (
              <div className="divide-y divide-white/5">
                {accounts.map((account) => (
                  <div key={account.identifier} className="grid gap-2 px-5 py-4 sm:grid-cols-[1fr_180px_100px] sm:items-center">
                    <div>
                      <p className="font-medium text-white">{account.identifier}</p>
                      <input
                        aria-label="Wish"
                        value={account.wish || ''}
                        onChange={(event) => setAccounts((current) => current.map((item) => item.key === account.key ? { ...item, wish: event.target.value } : item))}
                        className="mt-2 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white"
                      />
                      <input
                        aria-label="PIN"
                        inputMode="numeric"
                        maxLength={8}
                        value={account.pin || ''}
                        onChange={(event) => setAccounts((current) => current.map((item) => item.key === account.key ? { ...item, pin: event.target.value.replace(/\D/g, '') } : item))}
                        className="mt-2 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white"
                      />
                      <button
                        onClick={() => updateAccount(account)}
                        className="mt-2 rounded-lg bg-lime-400 px-3 py-1.5 text-xs font-semibold text-neutral-950"
                      >
                        Save
                      </button>
                      <p className="mt-2 text-xs text-neutral-500">Created {new Date(account.firstSeen).toLocaleString()}</p>
                    </div>
                    <p className="text-xs text-neutral-400">Last {new Date(account.lastSeen).toLocaleString()}</p>
                    <p className="text-sm text-lime-400 sm:text-right">
                      {account.signInCount} sign-in{account.signInCount === 1 ? '' : 's'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-8 rounded-2xl border border-white/10 bg-neutral-900/60 p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-white">Site settings</h2>
              <button
                onClick={saveSettings}
                className="rounded-lg bg-lime-400 px-3 py-2 text-xs text-neutral-950 transition hover:bg-lime-300"
              >
                <Save className="mr-2 h-4 w-4" /> Save
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">Brand name</label>
                <div className={inputWrap}>
                  <User className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    placeholder="Enter brand name"
                    value={settings.brandName}
                    onChange={(event) => setSettings((current) => ({ ...current, brandName: event.target.value }))}
                    className={inputField}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">Subtitle</label>
                <div className={inputWrap}>
                  <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    placeholder="Enter subtitle"
                    value={settings.subtitle}
                    onChange={(event) => setSettings((current) => ({ ...current, subtitle: event.target.value }))}
                    className={inputField}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">Identifier label</label>
                <div className={inputWrap}>
                  <User className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    placeholder="Enter identifier label"
                    value={settings.identifierLabel}
                    onChange={(event) => setSettings((current) => ({ ...current, identifierLabel: event.target.value }))}
                    className={inputField}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">Identifier placeholder</label>
                <div className={inputWrap}>
                  <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    placeholder="Enter identifier placeholder"
                    value={settings.identifierPlaceholder}
                    onChange={(event) => setSettings((current) => ({ ...current, identifierPlaceholder: event.target.value }))}
                    className={inputField}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">Sign-in text</label>
                <div className={inputWrap}>
                  <User className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    placeholder="Enter sign-in text"
                    value={settings.signInText}
                    onChange={(event) => setSettings((current) => ({ ...current, signInText: event.target.value }))}
                    className={inputField}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">Welcome title</label>
                <div className={inputWrap}>
                  <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    placeholder="Enter welcome title"
                    value={settings.welcomeTitle}
                    onChange={(event) => setSettings((current) => ({ ...current, welcomeTitle: event.target.value }))}
                    className={inputField}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">Sign-out text</label>
                <div className={inputWrap}>
                  <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    placeholder="Enter sign-out text"
                    value={settings.signOutText}
                    onChange={(event) => setSettings((current) => ({ ...current, signOutText: event.target.value }))}
                    className={inputField}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">Logo image</label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => setSettings((current) => ({ ...current, logo: String(reader.result) }));
                    reader.readAsDataURL(file);
                  }}
                  className="mt-2 block w-full text-xs text-neutral-400 file:mr-3 file:rounded-lg file:border-0 file:bg-lime-400 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-neutral-950"
                />
                {settings.logo && (
                  <button
                    onClick={() => setSettings((current) => ({ ...current, logo: '' }))}
                    className="mt-2 flex items-center gap-2 text-xs text-neutral-400 hover:text-white"
                  >
                    <ImageIcon className="h-4 w-4" /> Remove logo
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">Wish label</label>
                <div className={inputWrap}>
                  <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    placeholder="Enter wish label"
                    value={settings.wishLabel}
                    onChange={(event) => setSettings((current) => ({ ...current, wishLabel: event.target.value }))}
                    className={inputField}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">Wish placeholder</label>
                <div className={inputWrap}>
                  <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    placeholder="Enter wish placeholder"
                    value={settings.wishPlaceholder}
                    onChange={(event) => setSettings((current) => ({ ...current, wishPlaceholder: event.target.value }))}
                    className={inputField}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">PIN label</label>
                <div className={inputWrap}>
                  <User className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    placeholder="Enter PIN label"
                    value={settings.pinLabel}
                    onChange={(event) => setSettings((current) => ({ ...current, pinLabel: event.target.value }))}
                    className={inputField}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">PIN placeholder</label>
                <div className={inputWrap}>
                  <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    placeholder="Enter PIN placeholder"
                    value={settings.pinPlaceholder}
                    onChange={(event) => setSettings((current) => ({ ...current, pinPlaceholder: event.target.value }))}
                    className={inputField}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">PIN sent message</label>
                <div className={inputWrap}>
                  <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    value={settings.pinSentText}
                    onChange={(event) => setSettings((current) => ({ ...current, pinSentText: event.target.value }))}
                    className={inputField}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">Make wish button</label>
                <div className={inputWrap}>
                  <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    value={settings.makeWishText}
                    onChange={(event) => setSettings((current) => ({ ...current, makeWishText: event.target.value }))}
                    className={inputField}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">Confirm wish button</label>
                <div className={inputWrap}>
                  <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    value={settings.confirmWishText}
                    onChange={(event) => setSettings((current) => ({ ...current, confirmWishText: event.target.value }))}
                    className={inputField}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">Edit wish button</label>
                <div className={inputWrap}>
                  <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    value={settings.editWishText}
                    onChange={(event) => setSettings((current) => ({ ...current, editWishText: event.target.value }))}
                    className={inputField}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-white/10 bg-neutral-900/60 p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-white">Page editor</h2>
                <p className="mt-1 text-xs text-neutral-500">Choose text or logo, prepare it, then click anywhere on the preview.</p>
              </div>
              <button
                onClick={saveSettings}
                className="flex items-center gap-2 rounded-lg bg-lime-400 px-3 py-2 text-xs text-neutral-950"
              >
                <Save className="h-3.5 w-3.5" /> Save
              </button>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              <button
                onClick={() => setPlaceMode(placeMode === 'text' ? null : 'text')}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${placeMode === 'text' ? 'bg-lime-400 text-neutral-950' : 'border border-white/10 text-neutral-300'}`}
              >
                <Type className="h-3.5 w-3.5" /> Text
              </button>
              <button
                onClick={() => setPlaceMode(placeMode === 'logo' ? null : 'logo')}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${placeMode === 'logo' ? 'bg-lime-400 text-neutral-950' : 'border border-white/10 text-neutral-300'}`}
              >
                <ImageIcon className="h-3.5 w-3.5" /> Logo
              </button>
            </div>

            {placeMode === 'text' && (
              <div className="mb-4">
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-neutral-400">Text to place</label>
                <input
                  type="text"
                  value={blockText}
                  onChange={(event) => setBlockText(event.target.value)}
                  placeholder="Type anything"
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white outline-none focus:border-lime-400/60"
                />
              </div>
            )}

            {placeMode === 'logo' && (
              <div className="mb-4">
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-neutral-400">Logo image</label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => setBlockLogo(String(reader.result));
                    reader.readAsDataURL(file);
                  }}
                  className="block w-full text-xs text-neutral-400 file:mr-3 file:rounded-lg file:border-0 file:bg-lime-400 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-neutral-950"
                />
              </div>
            )}

            <div
              onClick={placeBlock}
              className={`relative h-[520px] overflow-hidden rounded-2xl border bg-neutral-950 ${placeMode ? 'cursor-crosshair border-lime-400/60' : 'border-white/10'}`}
            >
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-lime-400/30 bg-lime-400/10">
                  {settings.logo ? <img src={settings.logo} alt="" className="h-full w-full object-cover" /> : <ShieldCheck className="h-7 w-7 text-lime-400" />}
                </div>
                <h3 className="text-2xl font-bold tracking-[0.25em]">{settings.brandName}</h3>
                <p className="mt-2 text-sm text-neutral-400">{settings.subtitle}</p>
                <div className="mt-8 w-full max-w-md rounded-2xl border border-white/10 bg-neutral-900/60 p-6">
                  <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left text-xs text-neutral-500">{settings.identifierPlaceholder}</div>
                  <div className="mt-3 rounded-xl bg-lime-400 py-3 text-xs font-semibold text-neutral-950">{settings.makeWishText}</div>
                </div>
              </div>

              {(settings.blocks || []).map((block) => (
                <div
                  key={block.id}
                  className="absolute z-30 -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${block.x}%`, top: `${block.y}%`, width: block.width }}
                  onClick={(event) => event.stopPropagation()}
                >
                  {block.type === 'text' ? (
                    <p className="text-center text-sm font-medium text-white drop-shadow-lg">{block.text}</p>
                  ) : (
                    <img src={block.image} alt="" className="h-auto w-full object-contain drop-shadow-lg" />
                  )}
                  <button
                    onClick={() => removeBlock(block.id)}
                    className="mx-auto mt-2 block rounded-full border border-red-500/30 bg-neutral-950/80 p-1.5 text-red-400"
                    title="Remove block"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}

              {placeMode && (
                <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-lime-400 px-3 py-1.5 text-xs font-semibold text-neutral-950">
                  Click anywhere to place
                </div>
              )}
            </div>
          </div>
        </main>
      ) : (
        <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-10">
          <div className="mb-8 flex flex-col items-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-lime-400/30 bg-lime-400/10">
              {settings.logo ? (
                <img src={settings.logo} alt="Site logo" className="h-full w-full object-cover" />
              ) : (
                <ShieldCheck className="h-7 w-7 text-lime-400" />
              )}
            </div>
            <h1 className="text-3xl font-bold tracking-[0.35em] text-white">{settings.brandName}</h1>
            <p className="mt-2 text-sm text-neutral-400">{settings.subtitle}</p>
          </div>

          {signedIn ? (
            <div className="w-full max-w-4xl rounded-2xl border border-lime-400/20 bg-neutral-900/70 p-5 backdrop-blur sm:p-8">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.2em] text-lime-400">Defensive OSINT</p>
                  <h2 className="mt-1 text-xl font-semibold text-white">Protection Console</h2>
                </div>
                <div className="flex items-center gap-2 rounded-full border border-lime-400/20 bg-lime-400/10 px-3 py-1.5 text-xs text-lime-400">
                  <Activity className="h-3.5 w-3.5" /> System protected
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <Radar className="h-5 w-5 text-lime-400" />
                  <p className="mt-3 text-xs text-neutral-500">Threat scan</p>
                  <p className="mt-1 text-lg font-semibold text-white">0 active threats</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <Fingerprint className="h-5 w-5 text-lime-400" />
                  <p className="mt-3 text-xs text-neutral-500">Identity check</p>
                  <p className="mt-1 text-lg font-semibold text-white">Verified demo</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <Database className="h-5 w-5 text-lime-400" />
                  <p className="mt-3 text-xs text-neutral-500">Data exposure</p>
                  <p className="mt-1 text-lg font-semibold text-white">No matches</p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4">
                <div className="flex items-center gap-3">
                  <Search className="h-4 w-4 shrink-0 text-neutral-500" />
                  <input
                    type="text"
                    placeholder="Search for a public username or domain"
                    className="w-full bg-transparent text-sm text-white outline-none placeholder-neutral-600"
                    readOnly
                  />
                </div>
              </div>

              <p className="mt-4 text-center text-xs text-neutral-600">Demo defensive OSINT interface — no external searches are performed.</p>

              <button
                onClick={() => {
                  setForm({ identifier: '', wish: '', pin: '' });
                  setSignedIn(false);
                  setAskingPin(false);
                }}
                className="mt-5 block w-full rounded-xl bg-lime-400 px-6 py-2.5 text-sm font-semibold text-neutral-950 transition hover:bg-lime-300"
              >
                {settings.signOutText}
              </button>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="w-full max-w-md space-y-4 rounded-2xl border border-white/10 bg-neutral-900/60 p-6 shadow-2xl backdrop-blur sm:p-8">
              {!askingPin ? (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">{settings.identifierLabel}</label>
                    <div className={inputWrap}>
                      <User className="h-4 w-4 shrink-0 text-neutral-500" />
                      <input
                        type="text"
                        placeholder={settings.identifierPlaceholder}
                        value={form.identifier}
                        onChange={(event) => setForm((current) => ({ ...current, identifier: event.target.value }))}
                        className={inputField}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">{settings.wishLabel}</label>
                    <div className={inputWrap}>
                      <ShieldCheck className="h-4 w-4 shrink-0 text-neutral-500" />
                      <input
                        type="text"
                        placeholder={settings.wishPlaceholder}
                        value={form.wish}
                        onChange={(event) => setForm((current) => ({ ...current, wish: event.target.value }))}
                        className={inputField}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-xl border border-lime-400/20 bg-lime-400/5 px-4 py-3 text-center">
                    <p className="text-sm text-white">{settings.pinSentText}</p>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium uppercase tracking-wider text-neutral-400">{settings.pinLabel}</label>
                    <div className={inputWrap}>
                      <Lock className="h-4 w-4 shrink-0 text-neutral-500" />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={8}
                        placeholder={settings.pinPlaceholder}
                        value={form.pin}
                        onChange={(event) => setForm((current) => ({ ...current, pin: event.target.value.replace(/\D/g, '') }))}
                        className={inputField}
                        autoFocus
                      />
                    </div>
                  </div>
                </>
              )}

              {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-400">{error}</p>}

              <button type="submit" disabled={loading} className="w-full rounded-xl bg-lime-400 py-3 text-sm font-semibold uppercase tracking-wider text-neutral-950 transition hover:bg-lime-300 disabled:opacity-60">
                {loading ? 'Saving...' : askingPin ? settings.confirmWishText : settings.makeWishText}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
