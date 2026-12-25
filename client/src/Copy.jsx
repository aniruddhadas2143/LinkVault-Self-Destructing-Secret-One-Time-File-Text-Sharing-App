import { useState } from 'react';

export default function Copy({ value, label }) {
  const [status, setStatus] = useState(label);
  const copy = () => navigator.clipboard.writeText(value)
    .then(() => setStatus('Copied'), () => setStatus('Copy failed, select it manually'));
  return <button type="button" onClick={copy}>{status}</button>;
}
