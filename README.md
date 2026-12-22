This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

Use Node.js 26.x. With nvm, the repository's `.nvmrc` selects the right major version:

```bash
nvm install
nvm use
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

Set `REDIS_KV_REST_API_URL` and `REDIS_KV_REST_API_TOKEN` in `.env.local` to use the group and expense APIs.

## Settlement currencies

Choose single currency or multiple currencies when creating a group. For a
multi-currency group, add at least two supported currencies and select one
when recording each expense. The group page shows payments separately for
each currency; amounts are never converted or offset against other currencies.
Existing groups keep their original yen settlement behavior.

Run the project checks with `npm test`, `npm run lint`, and `npm run typecheck`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel

`package.json` declares Node.js 26.x for builds and functions. If an existing project still lists Node.js 20.x, set **Settings → Build and Deployment → Node.js Version** to **26.x** and redeploy. See the [Vercel Node.js version documentation](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).

## Receipt recognition

Set these server-only variables in `.env.local` (Next.js loads it automatically):

```dotenv
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Install dependencies with `npm ci`. `GEMINI_MODEL` is optional and overrides the
default model `gemini-3.5-flash-lite`; choose a model available to your Gemini project if the
default is unavailable. Never prefix the API key with `NEXT_PUBLIC_` or commit it.

In the expense editor, use **Scan receipt** to take a photo or choose JPEG, PNG,
or WebP (up to 20 MB). The browser compresses it to JPEG at quality 0.8 with a
maximum long edge of 1280 px. If the JPEG exceeds 320 KiB, the browser tries
quality 0.72 at the same dimensions and keeps the smaller version. It uploads
the binary image directly, with a 2 MiB limit after compression.
Images are sent to Gemini by the server and are not stored by this application.
The API returns only `description`, `amount`, and `currency` (nullable). Scan
descriptions use `Category(Merchant)`, at most 15 visible characters including
parentheses, with the category in the editor's language and the merchant in its
original language. For restaurant receipts, a legible local transaction time can
give Breakfast (05:00–10:59), Lunch (11:00–14:59), or Dinner (17:00–21:59);
otherwise the category stays Dining. If the merchant is unreadable, only the
category is filled when identifiable. The scan limit does not restrict manual edits.
Review all values and the payer/split before saving; recognition never saves an expense.
Single-currency and legacy yen groups keep their currency. Multi-currency groups
only switch to a detected currency already enabled for that group. No conversion
is performed. Unreadable images, rate limits and timeouts allow retry or manual entry.
The server uses a 30-second Gemini timeout without retries; deployments should
allow the receipt route to run for 40 seconds. Like the existing public group APIs,
this endpoint has no account authentication; configure hosting-level rate limits
for public deployments according to your Gemini quota.

To diagnose slow scans, inspect the receipt request in the browser Network
panel. Its `Server-Timing` header separates server body reading/validation
(`body`) from the Gemini request and result parsing (`gemini`). The body timing
does not necessarily include upload time buffered before the route starts.
