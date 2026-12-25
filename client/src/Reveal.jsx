import { useEffect, useState } from 'react';
import { api } from './api.js';
import Copy from './Copy.jsx';

export default function Reveal({ id }) {
  const [meta, setMeta] = useState(null);
  const [secret, setSecret] = useState(null);
  const [passphrase, setPassphrase] = useState('');
  const [error, setError] = useState('');
  const [dead, setDead] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/' + encodeURIComponent(id)).then(setMeta, (e) => setDead(e.message));
  }, [id]);

  async function reveal(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      setSecret(await api(`/${encodeURIComponent(id)}/reveal`, { passphrase }));
    } catch (err) {
      err.status === 404 ? setDead(err.message) : setError(err.message);
    }
    setBusy(false);
  }

  if (dead) return <section><h1>Nothing to reveal</h1><p className="error">{dead}</p></section>;

  let file = null;
  if (secret?.text.startsWith('lvfile:')) {
    try { file = JSON.parse(secret.text.slice(7)); } catch { /* ordinary text */ }
    if (!file?.data?.startsWith('data:')) file = null;
  }

  if (secret) return (
    <section>
      <h1>Secret revealed</h1>
      {file ? (
        <a href={file.data} download={file.name}>Download {file.name}</a>
      ) : (
        <>
          <pre>{secret.text}</pre>
          <Copy value={secret.text} label="Copy secret" />
        </>
      )}
      <p>{secret.viewsLeft
        ? `${secret.viewsLeft} view(s) left.`
        : 'Destroyed on the server. Save it before closing this page.'}</p>
    </section>
  );

  if (!meta) return <p>Checking the vault…</p>;

  return (
    <form className="gate" onSubmit={reveal}>
      <div className="seal" aria-hidden="true" />
      <h1>Someone sent you a secret</h1>
      <p>Revealing uses 1 of {meta.viewsLeft} remaining view(s). Expires {new Date(meta.expiresAt).toLocaleString()}.</p>
      {meta.hasPassphrase && (
        <input type="password" required autoFocus placeholder="Passphrase" aria-label="Passphrase"
          value={passphrase} onChange={(e) => setPassphrase(e.target.value)} />
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Opening…' : 'Reveal secret'}</button>
    </form>
  );
}
