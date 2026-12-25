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
  const [file, setFile] = useState(null);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const { id } = await api('', { ...form, maxViews: Number(form.maxViews),
        ...(file && { text: 'lvfile:' + JSON.stringify(file) }) });
      setLink(`${location.origin}/s/${id}`);
      setForm(empty);
      setFile(null);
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
      <textarea required={!file} disabled={!!file} rows="9" maxLength="50000" spellCheck="false" aria-label="Secret"
        placeholder="Paste a password, API key or .env file"
        value={form.text} onChange={(e) => set('text', e.target.value)} />
      {file ? (
        <>
          <p>Attached: {file.name}</p>
          <button type="button" className="quiet" onClick={() => setFile(null)}>Remove file</button>
        </>
      ) : (
        <input type="file" aria-label="Attach a file (up to 10 MB)" onChange={async (e) => {
          const picked = e.target.files[0];
          if (!picked) return;
          setError('');
          if (picked.size > 10 * 1024 * 1024) return setError('Choose a file under 10 MB.');
          try {
            const text = new TextDecoder('utf-8', { fatal: true }).decode(await picked.arrayBuffer());
            if (!text.includes('\0') && text.length <= 50000) return set('text', text);
          } catch { /* not plain text: attach it instead */ }
          const reader = new FileReader();
          reader.onload = () => setFile({ name: picked.name, data: reader.result });
          reader.onerror = () => setError('Could not read that file.');
          reader.readAsDataURL(picked);
        }} />
      )}
      <div className="row">
        <label>Expires after
          <select value={form.ttl} onChange={(e) => set('ttl', Number(e.target.value))}>
            <option value="300">5 minutes</option><option value="3600">1 hour</option>
            <option value="86400">1 day</option><option value="604800">7 days</option>
          </select>
        </label>
        <label>How many views (1 to 100)
          <input type="number" min="1" max="100" step="1" required value={form.maxViews}
            onChange={(e) => set('maxViews', e.target.value)} />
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
