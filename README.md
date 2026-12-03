# thumbnailer.ai

**Generate and iterate on YouTube-style thumbnails from a prompt and a reference image.**

Live demo: **[thumbnailerai.vercel.app](https://thumbnailerai.vercel.app)**

<!-- TODO: add a screenshot or short GIF of the editor here: ![thumbnailer.ai demo](docs/demo.gif) -->

## What it does

- Upload a reference image, describe the thumbnail you want, and get a generated image back.
- Every generation gets a short auto-generated title (in the same language as your prompt) and is saved as a version, so you can compare and go back.
- Per-user history, sign-up / login / password reset, and a simple token budget per account.

## How it works

```
React (Vite) SPA  ──▶  Supabase Auth (JWT)
       │
       └──▶  Supabase Edge Function `generate`  ──▶  Gemini 2.5 Flash Image
       └──▶  Supabase Edge Function `history`   ──▶  Postgres + Storage
```

- **Frontend:** React 19, React Router, state split into small hooks (`useGenerationState`, `useVersionsState`, `useHistoryState`, `useTokensState`).
- **Backend:** two Deno edge functions on Supabase. `generate` validates the user's JWT, sends prompt + image to Gemini, and stores the result; `history` returns a user's past generations.
- **Hosting:** Vercel (SPA rewrites in `vercel.json`).

## Run locally

```bash
npm install
cp .env.example .env   # then fill in the values below
npm run dev
```

| Variable | What it is |
| --- | --- |
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key |
| `VITE_FUNCTION_GENERATE_URL` | URL of the deployed `generate` edge function |
| `VITE_FUNCTION_HISTORY_URL` | URL of the deployed `history` edge function |

Edge functions need `GEMINI_API_KEY` set as a Supabase secret:

```bash
supabase secrets set GEMINI_API_KEY=...
supabase functions deploy generate
supabase functions deploy history
```

## Roadmap

- [ ] Side-by-side version compare
- [ ] Text-overlay editor on top of generated images
- [ ] Server-side token accounting (currently client-side)

