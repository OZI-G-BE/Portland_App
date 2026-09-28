import { z } from 'zod';

export const PASSWORD_MIN_LENGTH = 12;

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name is required.'),
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`),
  passwordConfirmation: z.string().min(1, 'Please confirm your password.'),
  phone: z.string().trim().min(7, 'Enter a valid phone number.'),
}).superRefine((value, ctx) => {
  if (!/[a-z]/.test(value.password) || !/[A-Z]/.test(value.password) || !/[0-9]/.test(value.password)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['password'],
      message: 'Password must include lowercase, uppercase, and numeric characters.',
    });
  }

  if (value.password !== value.passwordConfirmation) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['passwordConfirmation'],
      message: 'Passwords do not match.',
    });
  }
});

export type SignupInput = z.infer<typeof signupSchema>;

export function validateSignupInput(data: unknown): SignupInput {
  return signupSchema.parse(data);
}

export function validatePassword(password: string) {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`;
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include lowercase, uppercase, and numeric characters.';
  }
  return null;
}

export function safeErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    const message = error.message.trim();
    if (!message) {
      return 'Something went wrong while processing your request.';
    }

    const sensitivePatterns = [
      /database/i,
      /sql/i,
      /postgres/i,
      /paystack/i,
      /smtp/i,
      /secret/i,
      /token/i,
      /jwt/i,
      /password/i,
    ];

    if (sensitivePatterns.some((pattern) => pattern.test(message))) {
      return 'Something went wrong while processing your request.';
    }

    return message;
  }

  if (typeof error === 'string' && error.trim()) {
    return safeErrorMessage(new Error(error));
  }

  return 'Something went wrong while processing your request.';
}