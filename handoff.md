# Sylva Intelligence — Website Chatbot & Rebrand (Handoff)

Living handoff doc so work can stop and resume on any day. Read this first.

Last updated: 2026-12-18

## Goal

A floating AI chat assistant on the Sylva Intelligence website that answers visitor questions about services, pricing, timelines and contact options, then guides them to the inquiry form / consultation / WhatsApp.

## Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4
- **LLM:** Groq (OpenAI-compatible API), model `openai/gpt-oss-120b`
- **Grounding:** "RAG-lite" — website config injected into the system prompt (no vector DB)
- **Channel:** Website widget + WhatsApp bot integration (live)

## Architecture

```
ChatWidget (client)  →  POST /api/chat (server route)
                              ↓
                 Groq API + chatbotSystemPrompt
                              ↓
                  cleanReply() → { reply } to widget
```

## Recent Updates (2026-12-17)

1. **Complete Rebrand to Sylva Intelligence:**
   - All 35+ source files, configs, metadata, headers, footers, form responses, and emails renamed from Nexora to **Sylva Intelligence**.
   - Custom gold-on-dark "S" monogram mark generated and wired across all logos, favicons, and app icons (`public/logos/sylva-mark-*.png`).
   - Footer watermark letter updated from "N" to "S".
   - Social link updated: Facebook set to `https://www.facebook.com/dev.shafiq01/`.

2. **Live Background & UI Polish:**
   - Added a subtle, professional animated live backdrop (layered dark depth base, slow drifting gold/teal glows, aurora sweep, and grain overlay) across all pages by making section wrappers transparent.
   - Fixed interactive state and linter checks (0 lint errors).

3. **WhatsApp Number Split:**
   - **Floating WhatsApp button** (`siteConfig.whatsappNumber`): `+923469748031` (designated for the WhatsApp AI bot).
   - **Footer "WhatsApp" link** (`siteConfig.personalWhatsAppNumber`): `+923419295071` (personal contact link).

4. **WhatsApp Bot - LIVE (2026-12-17):**
   - The bot is now LIVE and auto-replying on the 031 number (`+923469748031`)
   - Production WhatsApp Business API account (Phone Number ID `1557006430…3655`,
     found in Meta Business Manager → API Setup) with System User token set on Netlify
   - Fixed Blobs-hang issue in `conversationStore.ts` with read timeout + non-blocking writes
   - All debug logs removed from WhatsApp route
   - Auto-reply confirmed working: messaging 031 from 071 triggers bot response and handoff to personal number when needed

## Files added / changed

| File | Purpose |
|---|---|
| `src/config/siteConfig.ts` | Brand name, tagline, social links (`facebookURL`, separate WhatsApp numbers) |
| `src/config/chatbotKnowledge.ts` | System prompt grounded in Sylva Intelligence config |
| `src/app/layout.tsx` + `globals.css` | Live background styling and global theme updates |
| `src/components/Footer.tsx` | Updated branding, "S" watermark, personal WhatsApp link |
| `src/components/WhatsAppButton.tsx` | Points to bot WhatsApp number |
| `src/app/api/whatsapp/route.ts` | Webhook handler for Cloud API bot (debug logs removed) |
| `handoff.md` | This file |

## Environment

`.env.local` already exists with a working Groq key:

```
GROQ_API_KEY=<real key, set locally>
GROQ_MODEL=openai/gpt-oss-120b
```

## Run

```
npm install        # if node_modules is missing
npm run dev        # http://localhost:3000
```

## Status / NEXT ACTION

- [x] Full rebrand to Sylva Intelligence
- [x] New "S" monogram logo and favicons
- [x] Live animated background + transparent section wrappers
- [x] Split WhatsApp numbers (bot vs. personal)
- [x] Temporary `[wa]` debug logs removed from WhatsApp route
- [x] Lint + build passing successfully (2026-12-17: fixed duplicate `personalWhatsAppNumber` key that broke the build)
- [x] Fixed self-link leak + double-reply on WhatsApp bot (2026-12-18, commit `76b3cfc`)
- [x] Pushed + deployed (2026-12-18). Note: deploys `26a308c` and `76b3cfc` initially failed
  Netlify's secret scanner on the 16-digit phone number ID in this file; it is now masked
  (`1557006430…3655`). If a future deploy fails with "Exposed secrets detected", look for a
  new long digit/token string in `handoff.md` or committed config.
- [ ] **Pending:** Replace `public/videos/intro.mp4` with the new Sylva video when ready.
- [x] Lead tracker live (2026-12-18, commits `b10b5c0`/`dbe0dd4`/`d0ecc4c`): every
  form submission is appended to the "Sylva Leads" Google Sheet (via `LEAD_SHEET_URL`
  env var on Netlify) AND emailed to the owner inbox. Verified end-to-end with a
  marked test submission.

## Lead tracking (2026-12-18)

Every website form submission (`project-inquiry`, `consultation-booking`) is recorded in
three places, all automatic:

1. **Netlify Forms dashboard** (Forms tab) — structured records, CSV export.
2. **"Sylva Leads" Google Sheet** — a bound Apps Script `doPost` web app (deployed
   from the user's other Google account, `shafitheflash@gmail.com`); the script's
   `/exec` URL is stored on Netlify as `LEAD_SHEET_URL` (do not commit it to the repo).
3. **Owner email** — `submission-created.ts` forwards the full submission to
   `shafiqulh246@gmail.com` (or `OWNER_RECORD_EMAIL` if set) as a plain-text record.

Notes:
- The `submission-created` function is triggered by its reserved filename
  (Netlify's form-submissions event) and receives fields **flat at the top level**
  of the JSON body (plus a `form-name` key), not nested under `data` — the
  `extractSubmission()` helper in `netlify/functions/submission-created.ts`
  handles both shapes.
- If the sheet stops receiving rows, check: (a) the Apps Script deployment still
  exists (Deploy → Manage deployments), (b) `LEAD_SHEET_URL` is still set
  (`netlify env:list`).
- Keep the `/exec` URL private — it is an unauthenticated write endpoint.

## WhatsApp bot — LIVE (2026-12-17), hardening (2026-12-18)

The bot code is already built and deployed (webhook, Groq assistant, history, dedupe, handoff). What's missing was the Meta-side plumbing, which is now complete. The bot is active and auto-replying on the 031 number (`+923469748031`):

- Production WhatsApp Business API account (Phone Number ID `1557006430…3655`)
- System User token set on Netlify with `whatsapp_business_messaging` + `whatsapp_business_management` scopes
- Blobs-hang fix implemented in `conversationStore.ts` with 1.5s timeout + non-blocking writes
- Auto-reply confirmed working: messaging 031 from 071 triggers bot response and handoff to personal number when needed
- No more "Permission for this action was denied...[Data Exfiltration]" errors (Netlify env permissions updated)
- All GitHub pushes trigger Netlify auto-deploy

### Hardening (commit `76b3cfc`)

Two customer-reported bugs fixed in this commit:

1. **Bot pasted a `wa.me/…923469748031` link into every reply.** The system prompt handed the model a `wa.me` link, so it copied it into each message — even though the customer was *already* chatting with the bot on WhatsApp.
   - Added a dedicated `whatsappSystemPrompt` (`src/config/chatbotKnowledge.ts`) that appends channel overrides: never offer/paste any URL or WhatsApp link; only mention the owner's direct number (`+92 341 9295071`, from `personalWhatsAppNumber`) when explicitly asked.
   - `generateAssistantReply` now takes a `channel` arg (`'web' | 'whatsapp'`); web chat keeps the base prompt, the WhatsApp route uses the override.

2. **Bot replied "out of the blue" / doubled messages.** Meta retries webhook deliveries with the same message id; the old dedupe only committed the id *after* replying, so a retry landing on a different function instance slipped through.
   - Added `claimMessage` (`src/lib/conversationStore.ts`): reserves the message id and **persists it to Blobs before any async work**, with a `pendingMessageIds` window. `isDuplicateMessage` now checks both recent and pending; `rememberMessage` moves ids from pending to recent. Webhook retries are now skipped instead of double-replying.

Cost note: test WABA is free but sends from Meta's 555 number, not 031 — so real customer clicks only hit the bot in production mode, which has a small per-number fee + per-conversation fees with free monthly tiers. "Free" holds at low volume, not literally $0.