This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Payments

The checkout uses Paystack. Copy `.env.example` to `.env.local` and set
`PAYSTACK_SECRET_KEY` before running the app. The default currency is `NGN`;
`PAYSTACK_CURRENCY` and `PAYSTACK_AMOUNT_MULTIPLIER` can be changed for a
different Paystack-supported currency.

Set the Paystack webhook URL to `/api/paystack/webhook` on your deployed
application. Successful charges are recorded in Prisma and decrement stock
idempotently by Paystack reference.

The database money contract, webhook-authoritative fulfillment design, recovery
states, and guarded legacy amount repair procedure are documented in
[`docs/payment-integrity.md`](docs/payment-integrity.md).

The deployment configuration, Paystack webhook/callback URLs, test/live key
handling, smoke tests, and incident recovery procedure are in
[`docs/paystack-release-runbook.md`](docs/paystack-release-runbook.md).

## Account verification

New accounts collect a phone number and home address, then receive a verification
link before they can log in. Configure SMTP email delivery in `.env.local`:

```text
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-smtp-user
SMTP_PASSWORD=your-smtp-password
SMTP_SECURE=false
EMAIL_FROM=Portland <no-reply@example.com>
```

The verification link expires after 24 hours. Existing accounts are marked as
verified when the onboarding migration is applied.

Inventory product models are resolved dynamically from `productModel`. Any new
inventory model used in the catalog must expose `id`, `current_stock`, and
`total` fields so stock deductions remain compatible.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
