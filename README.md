# LinkVault
One-time, self-destructing text and text-file sharing (MERN).

```mermaid
sequenceDiagram
  Sender->>API: POST /api/secrets (over HTTPS)
  API->>MongoDB: AES-256-GCM ciphertext + TTL
  API-->>Sender: link
  Recipient->>API: GET /api/secrets/:id (metadata only)
  Recipient->>API: POST /api/secrets/:id/reveal
  API->>MongoDB: atomic view decrement, delete at 0
  API-->>Recipient: plaintext
```

## Run locally (Node 20.6+, MongoDB)
    cd server && cp .env.example .env   # set MASTER_KEY
    npm install && npm run dev
    cd ../client && cp .env.example .env
    npm install && npm run dev

## Deploy
1. **Atlas:** create a cluster and copy the connection string.
2. **Render/Railway:** root `server`, build `npm install`, start `npm start`; set `MONGO_URI`, `MASTER_KEY`, `CLIENT_URL` (no trailing slash).
3. **Vercel:** root `client`; set `VITE_API_URL` to the API URL.

## Security notes
- Encryption happens on the server, so the server sees plaintext: this is not end-to-end.
- Without a passphrase, a database dump **plus** MASTER_KEY can decrypt secrets.
- Anyone with the link can read it; send the passphrase through a different channel.
- A view is used even if the response is lost in transit.
- Changing MASTER_KEY makes existing secrets unreadable.
- Reveal is a POST (not GET) so link previews cannot burn a secret.
