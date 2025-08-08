## Environment Setup

This project uses Vercel KV for multiplayer state (no Firebase required).

Create a `.env.local` file at the project root with the following variables (from your Vercel project after adding the KV integration):

```
KV_REST_API_URL=...
KV_REST_API_TOKEN=...
# Optional if you use reads via read-only token
KV_REST_API_READ_ONLY_TOKEN=...
```

On Vercel, set these in Project Settings → Environment Variables or via the KV integration. Locally, you can run `vercel env pull .env.local`.
