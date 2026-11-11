/**
 * Auth, onboarding and profile contracts.
 * TODO: request/response schemas for /me, /me/onboarding and /me/document.
 */
import { z } from 'zod';
import { localeSchema } from './enums';

/** Roles a visitor may choose at sign-up (spec §4). Any other role is refused. */
export const signUpRoleSchema = z.enum(['student', 'teacher']);
export type SignUpRole = z.infer<typeof signUpRoleSchema>;

/** Better Auth password length limits (its defaults). */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export const passwordSchema = z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH);

/** Body of `POST /api/auth/sign-up/email` (Better Auth). */
export const signUpBodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.email(),
  password: passwordSchema,
  role: signUpRoleSchema,
  locale: localeSchema.optional(),
  callbackURL: z.string().optional(),
});
export type SignUpBody = z.infer<typeof signUpBodySchema>;

/** Body of `POST /api/auth/sign-in/email` (Better Auth). */
export const signInBodySchema = z.object({
  email: z.email(),
  password: z.string().min(1),
  callbackURL: z.string().optional(),
});
export type SignInBody = z.infer<typeof signInBodySchema>;

/** Body of `POST /api/auth/request-password-reset` (Better Auth). */
export const requestPasswordResetBodySchema = z.object({
  email: z.email(),
  redirectTo: z.string().optional(),
});
export type RequestPasswordResetBody = z.infer<typeof requestPasswordResetBodySchema>;

/** Body of `POST /api/auth/reset-password` (Better Auth). */
export const resetPasswordBodySchema = z.object({
  token: z.string().min(1),
  newPassword: passwordSchema,
});
export type ResetPasswordBody = z.infer<typeof resetPasswordBodySchema>;
