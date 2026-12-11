# Nexora AI Studio — Website Chatbot (Handoff)

Living handoff doc so work can stop and resume on any day. Read this first.

Last updated: 2026-12-11

## Goal

A floating AI chat assistant on the Nexora AI Studio website that answers visitor
questions about services, pricing, timelines and contact options, then guides them
to the inquiry form / consultation / WhatsApp.

## Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4
- **LLM:** Groq (OpenAI-compatible API), model `openai/gpt-oss-120b`
- **Grounding:** "RAG-lite" — website config injected into the system prompt (no vector DB)
- **Channel:** Website widget only (WhatsApp bot not built yet)

## Architecture

```
ChatWidget (client)  →  POST /api/chat (server route)
                              ↓
                 Groq API + chatbotSystemPrompt
                              ↓
                  cleanReply() → { reply } to widget
```

## Files added / changed

| File | Purpose |
|---|---|
| `src/config/chatbotKnowledge.ts` | Builds system prompt from siteConfig, services, pricing, faq; plain-text formatting rules |
| `src/app/api/chat/route.ts` | Server route: validates messages, calls Groq, cleans output, returns reply |
| `src/components/ChatWidget.tsx` | Floating chat UI (launcher + panel + quick suggestions) |
| `src/app/layout.tsx` | Mounts `<ChatWidget />` next to `<WhatsAppButton />` |
| `.env.example` | Documents `GROQ_API_KEY` and optional `GROQ_MODEL` |
| `.env.local` | Local secrets only (gitignored) — contains the real Groq key |
| `handoff.md` | This file |

## Environment

`.env.local` already exists with a working key:

```
GROQ_API_KEY=<real key, set locally>
GROQ_MODEL=openai/gpt-oss-120b
```

`.env*` is gitignored (only `.env.example` is committed). Never commit the key.
For Netlify, add `GROQ_API_KEY` under Site settings → Environment variables.

### Model note (important)

The original default `llama-3.3-70b-versatile` returned
`model_not_found` for this Groq account. The key has access to:
`openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`, `allam-2-7b`.
We switched the default to **`openai/gpt-oss-120b`**. If that ever changes, run:

```
# list models available to the current key
curl https://api.groq.com/openai/v1/models -H "Authorization: Bearer $GROQ_API_KEY"
```

## Run

```
npm install        # if node_modules is missing
npm run dev        # http://localhost:3000, chat button above the WhatsApp button
```

## Status

- [x] Knowledge base grounded in site config
- [x] `/api/chat` route with Groq + error handling
- [x] Floating chat widget matching the site's dark/gold design
- [x] Mounted in root layout
- [x] Env vars documented
- [x] `GROQ_API_KEY` added to `.env.local`
- [x] Live reply tested end-to-end (services + pricing answers correct)
- [x] `npm run lint` passes
- [x] `npm run build` passes (`/api/chat` is a dynamic route)
- [x] Cleaned up output formatting (see below)
- [x] Deployed to Netlify with `GROQ_API_KEY` set (Functions scope) — live chat verified
- [x] Rate limiting on `/api/chat` (in-memory, per-IP, best-effort)
- [x] Shared assistant logic extracted to `src/lib/assistant.ts` (web + WhatsApp)
- [x] WhatsApp Cloud API webhook (`/api/whatsapp`) + bot↔human handoff code
- [ ] WhatsApp: create Meta app, register number, set env vars, configure webhook (external)
- [ ] Optional: fallback model when rate-limited (e.g. `openai/gpt-oss-20b`)
- [ ] Optional: streaming responses (SSE)

## Formatting fix (2026-12-11)

Problem: replies showed literal Markdown (`**bold**`, `#`, backticks) and fancy
Unicode punctuation (non-breaking hyphens `‑`, en/em dashes, curly quotes).

Cause: the widget renders plain text, but the model returns Markdown and Unicode.

Fix (two layers):
1. `chatbotSystemPrompt` now has explicit FORMATTING RULES: plain text only, no
   Markdown, hyphens for bullets, ASCII punctuation only, no random quotes.
2. `cleanReply()` (now in `src/lib/assistant.ts`) normalizes any reply server-side:
   converts fancy dashes/quotes/bullets to ASCII, strips `**`, `__`, backticks,
   heading and blockquote markers.

Verified: `MARKDOWN PRESENT: False`, `FANCY UNICODE PRESENT: False`.

## Rate limiting (2026-12-11)

`src/lib/rateLimit.ts` implements a sliding-window limiter keyed by client IP
(`x-nf-client-connection-ip`, falling back to `x-forwarded-for` / `x-real-ip`).
`/api/chat` calls it before doing any work; over-limit requests get `429` with a
`Retry-After` header.

Config: `CHAT_RATE_LIMIT_MAX` (requests per minute per IP, default `10`), window
60s. Stale buckets are pruned once the map exceeds 5000 keys.

Caveat: on Netlify the state is per serverless instance, so it is best-effort
(not shared across instances and resets on cold starts). Fine as a basic abuse
brake; upgrade to Netlify Blobs or Upstash Redis if real distributed limits are
needed. Verified with limit=2: requests returned `400, 400, 429`.

## WhatsApp bot + human handoff (2026-12-11)

Chosen stack: direct Meta WhatsApp Cloud API + Netlify Blobs for conversation state.

Files:
- `src/lib/assistant.ts` — shared Groq call + `cleanReply()`; used by `/api/chat` and `/api/whatsapp`.
- `src/lib/whatsapp.ts` — signature verification (`META_APP_SECRET`), send text, parse inbound, handoff intent.
- `src/lib/conversationStore.ts` — per-phone state (`mode`, `history`, dedupe ids) in Netlify Blobs with in-memory fallback.
- `src/app/api/whatsapp/route.ts` — `GET` webhook verification, `POST` message handler.

Behaviour:
- Bot replies to inbound WhatsApp text using the same knowledge base, with short history.
- Customer asks for a human ("agent", "real person", "call me", ...) → mode set to `human`, customer gets an
  ack, owner gets an alert on `WHATSAPP_OWNER_NUMBER`, bot goes silent for that thread.
- Owner commands (sent from `WHATSAPP_OWNER_NUMBER` to the bot number):
  `takeover <number>`, `release <number>`, `status <number>`.
- Auto-resume to bot after `WHATSAPP_AUTO_RESUME_MINUTES` (default 60) from takeover.
- Webhook requires a valid `X-Hub-Signature-256` (fails closed if `META_APP_SECRET` missing).
- Messages are deduped by WhatsApp message id (Meta retries webhooks).

Setup still required (external): create Meta app → add WhatsApp product → get permanent token +
phone number id → set `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`,
`META_APP_SECRET`, `WHATSAPP_OWNER_NUMBER` in Netlify → set webhook URL to
`https://<site>/api/whatsapp` with the verify token → subscribe to `messages` → point
`siteConfig.whatsappNumber` at the bot number (marketing the bot number, not the personal one).

Note: a Cloud API number generally cannot stay active in the normal WhatsApp app at the same time.
Use a dedicated number or migrate. No WhatsApp send/webhook test has run yet (no Meta creds).

Local verification (2026-12-11): web chat still 200 after refactor; webhook `GET` returns the
challenge for the right token and `403` otherwise; `POST` returns `401` on a bad signature and
`200` on a valid one. `npm run lint` and `npm run build` pass (`/api/whatsapp` is dynamic).

## Cost / limits

Groq free tier is **free but rate-limited** (per model: requests/min, requests/day,
tokens/min, tokens/day) — not unlimited. Fine for a new, low-traffic site; limits
are visible in the Groq console. Review for paid tier or a second provider if
traffic grows.

## NEXT ACTION

Web chat is live and rate-limited. Next: enable the WhatsApp bot by completing the
external Meta setup (create app, get token + phone number id, set the WhatsApp env
vars in Netlify, register the `/api/whatsapp` webhook, subscribe to `messages`),
then test a real message from a phone. See the "WhatsApp bot + human handoff" section.

## Conventions / notes

- Client components need `'use client'`.
- Keep secrets server-side only — the Groq key is read in the API route, never `NEXT_PUBLIC_`.
- Design tokens: gold `#C9A96E`, ink `#080B10`, panel `#10151D`, card `#141B24`, cream `#F5F5F2`, muted `#A2A9B3`.
- The chat launcher sits at `bottom-28 right-8` so it stacks above the WhatsApp button.
- A dev server was started locally during testing; it is not required to persist.
