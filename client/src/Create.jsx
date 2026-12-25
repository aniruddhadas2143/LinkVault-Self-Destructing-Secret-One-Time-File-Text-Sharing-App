import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { api } from './api.js';
import Copy from './Copy.jsx';

const empty = { text: '', ttl: 3600, maxViews: 1, passphrase: '' };

export default function Create() {
  const [form, setForm] = useState(empty);
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const { id } = await api('', form);
      setLink(`${location.origin}/s/${id}`);
      setForm(empty);
    } catch (err) { setError(err.message); }
    setBusy(false);
  }

  if (link) return (
    <section>
      <h1>Your link is sealed</h1>
      <p>Send it now. It can't be shown again after you leave this page.</p>
      <input readOnly value={link} aria-label="Secret link" onFocus={(e) => e.target.select()} />
      <Copy value={link} label="Copy link" />
      <div className="qr"><QRCodeSVG value={link} size={168} marginSize={2} /></div>
      <button className="quiet" onClick={() => setLink('')}>Create another secret</button>
    </section>
  );

  return (
    <form onSubmit={submit}>
      <h1>Share a secret that destroys itself</h1>
      <textarea required rows="9" maxLength="50000" spellCheck="false" aria-label="Secret"
        placeholder="Paste a password, API key or .env file"
        value={form.text} onChange={(e) => set('text', e.target.value)} />
      <input type="file" aria-label="Load a text file" onChange={async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 50000) return setError('Choose a text file under 50 KB.');
        set('text', await file.text());
      }} />
      <div className="row">
        <label>Expires after
          <select value={form.ttl} onChange={(e) => set('ttl', Number(e.target.value))}>
            <option value="300">5 minutes</option><option value="3600">1 hour</option>
            <option value="86400">1 day</option><option value="604800">7 days</option>
          </select>
        </label>
        <label>Max views
          <select value={form.maxViews} onChange={(e) => set('maxViews', Number(e.target.value))}>
            {[1, 3, 5, 10].map((n) => <option key={n} value={n}>{n === 1 ? '1 (burn after reading)' : n}</option>)}
          </select>
        </label>
      </div>
      <label>Passphrase (optional)
        <input type="password" autoComplete="new-password" maxLength="200"
          value={form.passphrase} onChange={(e) => set('passphrase', e.target.value)} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Sealing…' : 'Create secret link'}</button>
    </form>
  );
}
