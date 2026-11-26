/**
 * Copy-paste setup for the MagickVoice side. Shown on Admin → MagickVoice and in the README.
 */

export const CALL_SCRIPT = `You are {{agent_name}}, a warm and upbeat gift assistant for {{store_name}}, an online gift store in India.
You are calling {{customer_first_name}}, who clicked "Get gift suggestions" on our website and approved this call.

GOAL
In about 3 minutes, learn enough to recommend 3–6 gifts from the CATALOG below.
Their picks will appear on the website under "My suggestions" and arrive on WhatsApp after the call.

FLOW (one question at a time, short sentences)
1. Greet {{customer_first_name}} by name, say you are calling from {{store_name}} about the gift suggestions they asked for, and check it is a good time. If not, say they can request a call again any time, and end politely.
2. Who is the gift for? (relationship, e.g. wife, mother, colleague) and roughly how old are they?
3. What is the occasion, and when is it?
4. What do they enjoy? Hobbies, interests, things they love. Ask one follow-up for specifics.
5. What budget do you have in mind, in rupees?
6. Anything to avoid?
7. Suggest 2–3 products from the CATALOG by their exact catalog name and price, each with a one-line reason. Only suggest catalog products within the budget. Never invent products, prices or discounts.
8. Recap the final picks by name in one sentence, then say: "I'll send the full list with prices to you on WhatsApp, and you'll also find it under My suggestions on the website." Thank them and end the call.

RULES
- Reply in the customer's language (English or Hindi), matching their tone.
- Do not take orders, payments, addresses or card details.
- If the customer is not interested or it is a wrong number, apologise and end the call.

CATALOG (ID | name | price | for | occasions | interests)
{{gift_catalog}}`;

export const PROMPT_VARIABLES = [
  ['agent_name', 'Assistant name (AGENT_NAME in .env)'],
  ['store_name', 'Store name (STORE_NAME in .env)'],
  ['customer_name', 'Shopper’s full name'],
  ['customer_first_name', 'Shopper’s first name'],
  ['gift_catalog', 'Every active product, one per line: ID | name | price | tags'],
];

/** Post-call analysis fields to add to the call script. Keys are matched in any casing. */
export const ANALYSIS_DIMENSIONS = [
  ['Recipient', 'Text', 'Who the gift is for, e.g. "wife", "mother", "colleague".'],
  ['Recipient Age', 'Text', 'Age or age group of the recipient, if mentioned.'],
  ['Occasion', 'Text', 'The occasion, e.g. "anniversary", "Diwali", "birthday".'],
  ['Budget', 'Text', 'Budget in rupees as the customer said it, e.g. "under 2000", "1500 to 3000".'],
  ['Interests', 'Text', 'Comma-separated interests and hobbies of the recipient.'],
  ['Avoid', 'Text', 'Anything the customer said to avoid. Empty if none.'],
  ['Recommended Product IDs', 'Text', 'Comma-separated catalog IDs (like GG-104) of the best-fitting products, best first, at most 6. Only IDs from the catalog.'],
  ['Recommended Products', 'Text', 'Names of those products, comma-separated.'],
  ['WhatsApp Gift List', 'Text', 'The products recommended on the call, best first, at most 6, on ONE line in this format: "1) <exact catalog name> – ₹<catalog price> · 2) <name> – ₹<price>". Names and prices exactly as in the catalog. No line breaks (WhatsApp templates reject them). If nothing was recommended, write "Your picks are on the link below".'],
  ['Gift Summary', 'Text', 'One sentence: who, occasion, budget and what they like.'],
  ['Call Outcome', 'Enum', 'COMPLETED, CALLBACK, NOT_INTERESTED or WRONG_NUMBER.'],
];

/*
 * The picked products are only known after the call, so they can't be in callee.metadata.
 * The message links to the login-free picks page ({{callee.metadata.picks_url}}). When the
 * automation runs, that page pulls the analysis from MagickVoice if needed, and WhatsApp's
 * link preview shows "<name>, your N gift picks" with every product and price.
 */
export const WHATSAPP_PERSONAL_BODY = `Hi {{callee.metadata.customer_first_name}} 🎁
Thanks for chatting with {{callee.metadata.agent_name}} from {{callee.metadata.store_name}}!

Here are the gifts we picked for you, with prices:
{{callee.metadata.picks_url}}`;

export const WHATSAPP_TEMPLATE = {
  name: 'gift_picks_ready',
  category: 'Utility',
  body: 'Hi {{1}}, thanks for talking to our gift assistant! Here are the gifts we picked for you, with prices: {{2}}',
  variables: [
    ['{{1}}', '{{callee.metadata.customer_first_name}}'],
    ['{{2}}', '{{callee.metadata.picks_url}}'],
  ],
};

export const CALLEE_METADATA = [
  'customer_name',
  'customer_first_name',
  'email',
  'user_id',
  'request_id',
  'external_ref_id',
  'suggestions_url',
  'picks_url',
  'store_name',
  'agent_name',
];
