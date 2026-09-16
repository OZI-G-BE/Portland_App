# Payment and order integrity

## Money contract

`Order.amount`, `OrderItem.unitPrice`, `CheckoutIntent.amount`, product prices, and cart totals are integer **major currency units**. For the current NGN configuration, that means whole naira. They are never Paystack kobo values.

Paystack expects integer **minor currency units**. Conversion is limited to `lib/money.ts` and the Paystack request boundary:

- `toPaystackMinorUnits(naira)` converts an integer database amount before initialization.
- `fromPaystackMinorUnits(minor)` validates that the provider amount converts exactly to whole major units.
- `PAYSTACK_AMOUNT_MULTIPLIER` defaults to `100` for NGN and must be a positive integer.

Do not divide or multiply amounts in route handlers. A provider amount must enter order fulfillment as `amountMinor`; an order amount must be read and displayed as a major-unit amount.

### Historical data repair

The application cannot safely infer whether an old row was inflated: a legitimate amount may also be divisible by 100. Inspect the affected rows and run the guarded repair command only for confirmed legacy rows:

```text
npx tsx prisma/repair-order-money.ts --multiplier=100 --order-ids=12,19
npx tsx prisma/repair-order-money.ts --multiplier=100 --order-ids=12,19 --confirm
```

The first command is a dry run. The second updates `Order.amount` and every related `OrderItem.unitPrice` in one transaction. It refuses missing IDs and values that are not exactly divisible by the requested multiplier. Take a database backup and record the evidence for each repaired order before using `--confirm`.

## Fulfillment authority

`CheckoutIntent` is the server-owned snapshot for a checkout reference. It contains the authenticated user, receipt email, saved delivery address, major-unit amount, currency, and catalog cart snapshot. The browser cart, callback query string, and Paystack metadata are not authoritative order inputs.

`recordConfirmedOrder` in `lib/orders.ts` is the only order-finalization service:

1. It loads the intent by the unique payment reference.
2. It compares the provider's minor-unit amount and currency with the stored intent.
3. It creates the customer, order, order items, and stock deductions in one transaction.
4. It marks the intent `FULFILLED` only after the order transaction succeeds.
5. The order reference unique constraint makes repeated webhook deliveries idempotent; a concurrent duplicate re-reads the already-created order.

A missing intent is rejected. This prevents legacy or fabricated provider callbacks from creating an order from caller-supplied cart data.

## Paystack flows

### Paid checkout

`/api/paystack/initialize` validates the signed-in user, saved address, product IDs, current prices, stock, and cart total. It creates a `PENDING` intent before redirecting to Paystack.

The webhook endpoint is the authoritative fulfillment path. A valid `charge.success` webhook calls the finalization service using only the event reference, provider amount in minor units, and provider currency. Metadata is useful for Paystack, but it is not used to select the customer, address, or cart.

The browser callback only verifies the reference for customer navigation and clears the browser cart after a successful provider response. It never creates an order. A missing or delayed callback cannot prevent a valid webhook from fulfilling an order.

### Zero-value checkout

Paystack cannot process a zero-value charge. Initialization creates the same intent and calls the same finalization service with `amountMinor: 0`; no provider redirect is used. The resulting order is idempotent by the same reference constraint.

### Failures and recovery

`charge.failed`, failed verification, and abandoned verification transition a pending intent to `FAILED` or `ABANDONED`. Refund and dispute webhooks transition an existing order to `REFUNDED` or `CHARGEBACK`. These status updates do not create orders or alter stored money values.

If a webhook is delayed, the completion page and status endpoint can report the provider state, but they do not fulfill the order. Operations should reconcile successful Paystack charges whose webhook delivery failed by replaying the signed webhook or invoking the same server-side finalization process with the verified reference.

## Release checklist

- Set `PAYSTACK_SECRET_KEY`, `PAYSTACK_CURRENCY`, and `PAYSTACK_AMOUNT_MULTIPLIER` consistently in every environment.
- Configure Paystack to deliver events to `/api/paystack/webhook` over HTTPS.
- Deploy Prisma migrations with `prisma migrate deploy` before enabling checkout.
- Confirm order and checkout-intent amounts are major units in reports and admin screens.
- Test duplicate success webhooks, wrong amount, wrong currency, failed charge, zero total, and concurrent delivery before release.
- Monitor webhook failures and reconcile any successful provider references that do not have a fulfilled intent/order pair.
