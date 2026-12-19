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
