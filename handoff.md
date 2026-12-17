# Sylva Intelligence — Website Chatbot & Rebrand (Handoff)

Living handoff doc so work can stop and resume on any day. Read this first.

Last updated: 2026-12-16

## Goal

A floating AI chat assistant on the Sylva Intelligence website that answers visitor
questions about services, pricing, timelines and contact options, then guides them
to the inquiry form / consultation / WhatsApp.

## Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4
- **LLM:** Groq (OpenAI-compatible API), model `openai/gpt-oss-120b`
- **Grounding:** "RAG-lite" — website config injected into the system prompt (no vector DB)
- **Channel:** Website widget + WhatsApp bot integration (in progress)

## Architecture

```
ChatWidget (client)  →  POST /api/chat (server route)
                              ↓
                 Groq API + chatbotSystemPrompt
                              ↓
                  cleanReply() → { reply } to widget
```

## Recent Updates (2026-12-16)

1. **Complete Rebrand to Sylva Intelligence:**
   - All 35+ source files, configs, metadata, headers, footers, form responses, and emails renamed from Nexora to **Sylva Intelligence**.
   - Custom gold-on-dark "S" monogram mark generated and wired across all logos, favicons, and app icons (`public/logos/sylva-mark-*.png`).
   - Footer watermark letter updated from "N" to "S".
   - Social link updated: Facebook set to `https://www.facebook.com/dev.shafiq01/`.

2. **Live Background & UI Polish:**
   - Added a subtle, professional animated live backdrop (layered dark depth base, slow drifting gold/teal glows, aurora sweep, and grain overlay) across all pages by making section wrappers transparent.
   - Fixed interactive state and linter checks (0 lint errors).

3. **WhatsApp Number Split:**
   - **Floating WhatsApp button** (`siteConfig.whatsappNumber`): `+923469748031` (designated for the upcoming WhatsApp AI bot).
   - **Footer "WhatsApp" link** (`siteConfig.personalWhatsAppNumber`): `+923419295071` (personal contact link).

## Files added / changed

| File | Purpose |
|---|---|
| `src/config/siteConfig.ts` | Brand name, tagline, social links (`facebookURL`, separate WhatsApp numbers) |
| `src/config/chatbotKnowledge.ts` | System prompt grounded in Sylva Intelligence config |
| `src/app/layout.tsx` + `globals.css` | Live background styling and global theme updates |
| `src/components/Footer.tsx` | Updated branding, "S" watermark, personal WhatsApp link |
| `src/components/WhatsAppButton.tsx` | Points to bot WhatsApp number |
| `src/app/api/whatsapp/route.ts` | Webhook handler for Cloud API bot (temporary debug logs cleaned up) |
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
- [ ] **Pending:** Replace `public/videos/intro.mp4` with the new Sylva video when ready.
- [ ] **Pending:** Commit + push to GitHub (auto-deploys to Netlify). Working tree is clean and verified; untracked `public/videos/Scree Records/` (old test recording) is gitignored.

## WhatsApp bot — live-activation plan (2026-12-17)

The bot **code is already built and deployed** (webhook, Groq assistant, history, dedupe,
handoff). What's missing is the Meta-side plumbing. Plan:

1. **Migrate `923469748031` (the 031 number) to a production WABA** inside the Sylva
   Intelligence portfolio (Meta Business Manager → WhatsApp). Do NOT delete the WhatsApp
   Business account — moving the number to Cloud API unlinks it from the app (bot-only
   from then on; human contact goes to `923419295071`).
   - Blocker last seen: "number already on a WhatsApp Business account in a portfolio
     you don't manage" → must unregister it from the other portfolio first (admin access).
2. **Permanent System User token** (Business Settings → System Users; scopes
   `whatsapp_business_messaging` + `whatsapp_business_management`) to replace the expired
   24h API-Setup token.
3. **Netlify env updates (user must run — auto mode blocks netlify env writes):**
   - `WHATSAPP_TOKEN` → new System User token
   - `WHATSAPP_PHONE_NUMBER_ID` → new 031 phone-number ID
   - `WHATSAPP_OWNER_NUMBER` → `923419295071` (currently still 031; alerts must go to
     the personal number). Command: `netlify env:set WHATSAPP_OWNER_NUMBER 923419295071`
   - then `netlify deploy --prod` (env changes need a redeploy).
4. **Test:** message 031 from 071 → bot auto-replies → "talk to a human" → alert lands on
   071 → `release <number>` resumes bot.
5. Add `923419295071` as a test recipient if still in test mode.

Cost note: test WABA is free but sends from Meta's 555 number, not 031 — so real
customer clicks (`wa.me/923419295071` … actually `wa.me/923469748031`) only hit the bot
in **production** mode, which has a small per-number fee + per-conversation fees with
free monthly tiers. "Free" holds at low volume, not literally $0.
