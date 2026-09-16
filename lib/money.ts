const DEFAULT_PAYSTACK_MULTIPLIER = 100;

export function getPaystackAmountMultiplier() {
  const multiplier = Number(
    process.env.PAYSTACK_AMOUNT_MULTIPLIER || DEFAULT_PAYSTACK_MULTIPLIER,
  );

  if (!Number.isInteger(multiplier) || multiplier < 1) {
    throw new Error('PAYSTACK_AMOUNT_MULTIPLIER must be a positive integer');
  }

  return multiplier;
}

/** Database and order amounts are integer major units, such as whole naira. */
export function assertNairaAmount(amount: number, field = 'Amount') {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new Error(`${field} must be a non-negative integer in naira.`);
  }

  return amount;
}

/** Paystack amounts are integer minor units, such as kobo for NGN. */
export function toPaystackMinorUnits(nairaAmount: number) {
  return assertNairaAmount(nairaAmount, 'Naira amount') * getPaystackAmountMultiplier();
}

export function fromPaystackMinorUnits(minorAmount: number) {
  if (!Number.isSafeInteger(minorAmount) || minorAmount < 0) {
    throw new Error('Paystack amount must be a non-negative integer in minor units.');
  }

  const multiplier = getPaystackAmountMultiplier();
  if (minorAmount % multiplier !== 0) {
    throw new Error('Paystack amount cannot be represented as whole naira.');
  }

  return minorAmount / multiplier;
}