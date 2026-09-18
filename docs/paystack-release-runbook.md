# Paystack release runbook

This runbook covers the Paystack configuration and production checks required before enabling checkout for a Portland ERP deployment.

## Environment variables

Configure these in the deployment environment, not in source control or browser-exposed configuration:

```text
DATABASE_URL=postgresql://...
AUTH_SECRET=<at least 32 random characters>
PAYSTACK_SECRET_KEY=sk_test_... or sk_live_...
PAYSTACK_CURRENCY=NGN
PAYSTACK_AMOUNT_MULTIPLIER=100
APP_URL=https://shop.example.com
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASSWORD=...
SMTP_SECURE=false
EMAIL_FROM=Portland <no-reply@example.com>
```

`APP_URL` is used by admin verification resend actions to create links. `NEXT_PUBLIC_APP_URL` may be used as a fallback, but the Paystack secret must never use a `NEXT_PUBLIC_` variable.

For NGN, database order amounts are whole naira and Paystack amounts are kobo. Keep `PAYSTACK_AMOUNT_MULTIPLIER=100` unless the selected currency's provider unit contract has been reviewed. The application converts at the Paystack boundary and rejects non-representable minor-unit values.

## Paystack dashboard configuration

1. In the Paystack dashboard, select the same test or live mode as the deployed secret key.
2. Set the webhook URL to `https://<deployment-domain>/api/paystack/webhook`.
3. Use HTTPS and the canonical production domain. Do not configure a localhost, preview, or HTTP URL for production events.
4. The browser callback is `https://<deployment-domain>/api/paystack/callback`. It is supplied during transaction initialization and redirects the customer to `/cart/checkout/complete`.
5. Add the production domain to the application and Paystack allowed-domain settings where applicable. Keep preview domains separate from live checkout.
6. Confirm the Paystack currency and test/live keys match the application variables.

The webhook is authenticated by Paystack's `x-paystack-signature` HMAC. Requests with a missing or invalid signature are rejected before JSON processing.

## Deployment order

1. Back up the production database.
2. Verify all environment variables in the Vercel project and the intended environment scope.
3. Run `npx prisma migrate status` against the target database.
4. Apply reviewed migrations with `npx prisma migrate deploy`.
5. Deploy the application.
6. Confirm the deployed health path loads and the admin dashboard can authenticate.
7. Configure or re-check the Paystack webhook after the final deployment URL is known.

Do not use `prisma db push` as a production release step, and do not rely on the local schema being applied automatically by the build.

## Payment behavior

- Checkout pricing, stock, customer identity, address, currency, and amount are rebuilt or stored server-side in `CheckoutIntent`.
- Paystack receives minor units; `Order.amount` and `OrderItem.unitPrice` store whole major units.
- A successful `charge.success` webhook finalizes the order through the idempotent order service and conditionally decrements stock.
- Repeated callbacks or webhooks are safe because `Order.reference` is unique.
- Failed charges mark pending intents `FAILED`; abandoned verification can mark them `ABANDONED`.
- `refund.processed` changes an existing order to `REFUNDED`; `charge.dispute.create` changes it to `CHARGEBACK`.
- Admin refund requests call Paystack but do not mark the order refunded locally. The provider webhook is the final status authority.
- Zero-value carts bypass Paystack and use the same finalization service with a zero amount.

## Smoke test matrix

Use test-mode credentials first. For each successful payment, verify both the Paystack dashboard and the application database.

- Initialize a positive-value checkout and confirm the callback URL and reference.
- Deliver a valid `charge.success` webhook and verify one order, one fulfilled intent, and the expected stock decrement.
- Deliver the same webhook twice and verify no duplicate order or second stock decrement.
- Send an invalid signature and verify HTTP 401 with no database mutation.
- Verify wrong amount and wrong currency are rejected by order finalization.
- Verify `charge.failed` leaves no fulfilled order and closes the pending intent.
- Verify a zero-value checkout creates one order without a provider redirect.
- Request an admin refund and verify the local order remains unchanged until `refund.processed` arrives.
- Deliver a dispute event and verify `CHARGEBACK` is visible in admin and customer order views.
- Close the browser before callback, then confirm the webhook or completion-page check resolves the same reference.

## Incident recovery

If Paystack shows a successful charge but the application has no fulfilled order, preserve the reference and provider response, inspect the checkout intent, and replay the signed webhook through Paystack's delivery tools or invoke the reviewed reconciliation procedure. Do not create an order manually from browser-provided cart data.

If a webhook returns a 500, inspect the server logs using the payment reference, correct the underlying issue, and replay the event. Treat amount, currency, reference, and stock errors as release incidents rather than bypassing validation.

## Production checklist

- [ ] Live `PAYSTACK_SECRET_KEY` is configured only in the deployment secret store.
- [ ] `APP_URL` is the canonical HTTPS deployment URL.
- [ ] Webhook and callback URLs use the canonical HTTPS domain.
- [ ] Test-mode smoke tests passed before switching to live keys.
- [ ] `prisma migrate deploy` completed successfully.
- [ ] Duplicate delivery, wrong amount, wrong currency, failed charge, refund, dispute, and zero-value cases were checked.
- [ ] Webhook failures and unfulfilled successful references have an owner and monitoring path.
