import test from 'node:test';
import assert from 'node:assert/strict';
import { safeErrorMessage, validateSignupInput } from './validation';

test('validateSignupInput rejects malformed signup payloads', () => {
  assert.throws(() => validateSignupInput({
    name: '',
    email: 'not-an-email',
    password: 'short',
    passwordConfirmation: 'different',
    phone: '',
  }));
});

test('validateSignupInput accepts a valid payload', () => {
  const parsed = validateSignupInput({
    name: 'Jane Doe',
    email: 'jane@example.com',
    password: 'StrongPass123',
    passwordConfirmation: 'StrongPass123',
    phone: '+2348000000000',
  });

  assert.equal(parsed.email, 'jane@example.com');
  assert.equal(parsed.name, 'Jane Doe');
});

test('safeErrorMessage hides raw provider details', () => {
  assert.equal(safeErrorMessage(new Error('Database error: secret')).startsWith('Something went wrong'), true);
  assert.equal(safeErrorMessage('Paystack 401 secret'), 'Something went wrong while processing your request.');
});
