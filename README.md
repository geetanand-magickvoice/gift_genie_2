# Gift Genie — gift store + CRM with AI gift-suggestion calls (MagickVoice) and WhatsApp follow-up

One Next.js app (same stack and MagickVoice client as the screening CRM):

1. **Store** (`/`): shoppers browse gifts by category, search and sort, and open product pages. They can sign up or log in.
2. **Get gift suggestions from our AI assistant**: the shopper approves a call to their number in a consent dialog. Gift Genie asks MagickVoice to call them (`POST /proxy/calls`), sending the live catalog as `{{gift_catalog}}`.
3. **The call**: the agent asks who the gift is for, the occasion, interests and budget, and names products from the catalog by ID.
4. **After the call**: a MagickVoice **automation** (*After analysis is ready*) sends the shopper a **WhatsApp** message with a link to their picks. Its **Webhook** step then posts the analysis back to Gift Genie.
5. **My suggestions** (`/suggestions`): a live tracker (Call requested → On call → Picking gifts → Picks ready), what the shopper said, and the product cards.
6. **Admin CRM** (`/admin`): requests pipeline with funnel stats and filters, request detail (preferences, suggested products, call info, WhatsApp status, timeline, raw payloads, Sync / Recompute), customers, a product catalog editor, and a MagickVoice setup page.

```
Shopper ──approve call──► Gift Genie ──POST /proxy/calls──► MagickVoice ──AI call──► Shopper
                              ▲                                   │ analysis ready
                              │                                   ├──► WhatsApp to {{callee.phone}}
                              └──── Webhook (analysis) ◄──────────┘
                     products → /suggestions
```

## Quick start

```bash
npm install
cp .env.example .env      # then fill in the values (see below)
npm run dev               # http://localhost:3000
```

- Store: <http://localhost:3000>
- Admin CRM: <http://localhost:3000/admin>. Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
- `npm test`: 25 server-side checks against a mock MagickVoice (sign-up, consent, call payload, webhooks, WhatsApp status, sync, recommendations, admin).
- Production: `npm run build && npm start`. Requires Node 20.9+. Data is stored in `./data/db.json`.

## `.env`

Copy `MAGICKVOICE_API_KEY`, `MAGICKVOICE_TENANT_ID`, `MAGICKVOICE_ACCOUNT_ID`, `MAGICKVOICE_CALLER_ID` and the AI-quality values from your screening CRM's `.env`; it uses the same workspace and auth. Then set:

| Key | What |
|---|---|
| `MAGICKVOICE_PROMPT_ID` | Id of the new **Gift Genie Assistant** call script (step 1 below) |
| `MAGICKVOICE_AUTOMATION_IDS` | Id of the **Gift picks → WhatsApp** automation (step 2) |
| `PUBLIC_BASE_URL` | Public https URL of this app. Used in the WhatsApp link and for webhooks |
| `WEBHOOK_TOKEN`, `SESSION_SECRET` | Long random strings |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | CRM login |
| `STORE_NAME`, `AGENT_NAME` | Shown on the site and sent to the call script |

## MagickVoice setup (one time)

**Admin → MagickVoice** shows all of this with copy buttons, plus a connection test and recent webhooks.

### 1. Call script "Gift Genie Assistant"
Call scripts → New. Paste the prompt from the admin page (source: `src/lib/setup-text.js`). It uses `{{agent_name}}`, `{{store_name}}`, `{{customer_first_name}}` and `{{gift_catalog}}`.

Add these **post-call analysis fields**: Recipient, Recipient Age, Occasion, Budget, Interests, Avoid, **Recommended Product IDs**, Recommended Products, WhatsApp Gift List, Gift Summary, Call Outcome. Keys can use any casing.

### 2. Automation "Gift picks → WhatsApp"
Per the MagickVoice docs, automations can send WhatsApp, WhatsApp Personal, Telegram or Email, or call a Webhook after a call:

1. **Trigger:** *After analysis is ready*. **Workflow condition:** `call.status = completed`.
2. **Step 1: WhatsApp Personal** (QR-linked number, free text) or **WhatsApp** (Business API, Meta-approved template). Set **To** to `{{callee.phone}}`. Body:
   ```
   Hi {{callee.metadata.customer_first_name}} 🎁
   Thanks for chatting with {{callee.metadata.agent_name}} from {{callee.metadata.store_name}}!

   Here are the gifts we picked for you, with prices:
   {{callee.metadata.picks_url}}
   ```
   For the Business API, create the Utility template `gift_picks_ready`: "Hi {{1}}, … Here are the gifts we picked for you, with prices: {{2}}", with `{{2}}` = `{{callee.metadata.picks_url}}`.
3. **Step 2: Webhook.** URL = the webhook URL from the admin page, method `POST`, body blank.
4. Save the automation, put its id in `MAGICKVOICE_AUTOMATION_IDS`, and restart the app.

### How the picked items reach WhatsApp
The products are only known after the call, so they can't be put in `callee.metadata` when the call starts, and MagickVoice's docs don't list a variable for analysis fields. Instead:

1. Every request gets an unguessable `shareToken`. `{{callee.metadata.picks_url}}` = `PUBLIC_BASE_URL/p/<shareToken>`, a login-free page listing each pick with its price.
2. The automation fires on *After analysis is ready*. When the WhatsApp step sends the link, WhatsApp fetches the page for its preview. If Gift Genie doesn't have the analysis yet (its webhook step runs after WhatsApp), the page pulls it from `GET /proxy/calls/:id` on the spot and builds the picks.
3. The page's Open Graph tags carry the list, so the WhatsApp preview reads "Ravi, your 6 gift picks from Gift Genie 🎁 · 1. Star Map… – ₹1,499 · 2. …". Tapping opens the full page.
4. WhatsApp's preview fetch (user agent `WhatsApp/…`) also marks the request's WhatsApp status **Sent**.

Optional: to put the item names in the message body too, add the **WhatsApp Gift List** analysis field (one line, `1) name – ₹price · 2) …`, safe for WhatsApp templates), find its path in the automation's **Dry-run → A recent run** and add it as a `{{…}}` line.

Keep WhatsApp **before** the webhook. A webhook delivery then means the WhatsApp step has already run, so the CRM marks it **Sent**. A custom body with `"whatsapp_status": "sent"` overrides this.

## How suggestions are chosen (`src/lib/recommend.js`)
1. The agent's **Recommended Product IDs** come first, in the agent's order. Unknown, inactive or clearly over-budget IDs are dropped.
2. The remaining slots (up to `MAX_SUGGESTIONS`, default 6) are filled by scoring each active product's tags against the call: recipient (e.g. wife → her/couple), occasion, interests (e.g. "gym" → fitness), the avoid list and the budget ("under 2k", "1500–3000", "around 2000").
3. If nothing usable comes back, the request is marked **Needs review** and the shopper is asked to request another call.

Edit tags in **Admin → Products**. Use **Recompute picks** on a request to re-run the matching after catalog changes.

## Testing without a public URL
- Webhooks need a public `https://` URL. Without one, the app **polls** `GET /proxy/calls/:id` every `SCHEDULER_INTERVAL_SECONDS`, and also when the shopper's page is open. Suggestions still arrive, but WhatsApp shows **Awaiting confirmation** because the automation's webhook never reaches the app. The WhatsApp message itself is still sent by MagickVoice.
- To fake a finished call: `npm run simulate:call -- <requestId>`.
- For real webhooks, run `ngrok http 3000` or `cloudflared tunnel --url http://localhost:3000` and set `PUBLIC_BASE_URL` to the tunnel URL.

## Layout
```
src/app/page.js, products/[id], login, signup, suggestions   store
src/app/p/[token]                                            public picks page (the WhatsApp link)
src/app/admin/(app)/…                                        CRM: requests, customers, products, integration
src/app/api/suggestions/request                              POST – consent → MagickVoice call
src/app/api/suggestions/status                               GET  – shopper's requests (live)
src/app/api/webhooks/magickvoice                             POST – MagickVoice → Gift Genie
src/lib/magickvoice.js   API client + call payload            src/lib/payload.js    webhook/API parsing
src/lib/suggestions.js   request lifecycle                    src/lib/recommend.js  product matching
src/lib/db.js            JSON store (swap for Postgres later) src/lib/setup-text.js call script + WhatsApp text
```
# gift_genie_2
