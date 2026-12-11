'use client';

import type { Me } from '@mhq/contracts';
import { apiRequest, ApiError, setApiAuthToken, USE_MOCKS } from '@/services/apiClient';
import { API_ENDPOINTS } from '@/services/endpoints';
import { findDemoAdmin } from '@/services/demoAdminStore';
import { MOCK_APPROVED_TEACHER, MOCK_USERS_BY_STATUS } from '@/services/mocks/mockData';
import type {
  AccountStatus,
  AuthResponse,
  ForgotPasswordPayload,
  ResetPasswordPayload,
  Role,
  SignInPayload,
  SignUpPayload,
  User,
  VerifyEmailPayload,
} from '@/types';

const MOCK_STORAGE_USER_KEY = 'medhq_mock_user';
const MOCK_STORAGE_TOKEN_KEY = 'medhq_mock_token';
const MOCK_REGISTERED_ACCOUNTS_KEY = 'medhq_mock_registered_accounts';
const DEMO_SUPER_ADMIN_EMAIL = 'superadmin@medhq.demo';
const DEMO_SUPER_ADMIN_PASSWORD = 'DemoAdmin123!';

export function getDestinationForAccountStatus(status: AccountStatus, role?: Role) {
  switch (status) {
    case 'unverified':
      return '/verify-email';
    case 'onboarding_required':
      return '/onboarding';
    case 'suspended':
      return '/onboarding/suspended';
    // Pending and refused users browse like validated ones; a banner explains
    // that learning starts after validation (spec v3, D-25).
    case 'pending':
    case 'refused':
    case 'approved':
      if (role === 'admin' || role === 'super_admin') return '/admin';
      if (role === 'teacher') return '/teach';
      return '/learn';
  }
}

interface StoredMockAccount {
  password: string;
  user: User;
}

const delay = (ms = 420) => new Promise((resolve) => setTimeout(resolve, ms));

function loadRegisteredAccounts(): Record<string, StoredMockAccount> {
  if (typeof window === 'undefined') return {};
  const raw = localStorage.getItem(MOCK_REGISTERED_ACCOUNTS_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, StoredMockAccount>;
  } catch {
    return {};
  }
}

function saveRegisteredAccount(email: string, account: StoredMockAccount): void {
  if (typeof window === 'undefined') return;
  const accounts = loadRegisteredAccounts();
  accounts[email.toLowerCase()] = account;
  localStorage.setItem(MOCK_REGISTERED_ACCOUNTS_KEY, JSON.stringify(accounts));
}

function saveMockSession(user: User, token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(MOCK_STORAGE_USER_KEY, JSON.stringify(user));
  localStorage.setItem(MOCK_STORAGE_TOKEN_KEY, token);
}

export function getMockStoredSession(): { user: User | null; token: string | null } {
  if (typeof window === 'undefined') return { user: null, token: null };
  const rawUser = localStorage.getItem(MOCK_STORAGE_USER_KEY);
  const token = localStorage.getItem(MOCK_STORAGE_TOKEN_KEY);
  if (!rawUser || !token) return { user: null, token: null };
  try {
    return { user: JSON.parse(rawUser) as User, token };
  } catch {
    return { user: null, token: null };
  }
}

export function updateMockUser(user: User): void {
  if (typeof window === 'undefined') return;
  const token = localStorage.getItem(MOCK_STORAGE_TOKEN_KEY) || 'mock_jwt_medhq_token';
  saveMockSession(user, token);
}

export function clearMockSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(MOCK_STORAGE_USER_KEY);
  localStorage.removeItem(MOCK_STORAGE_TOKEN_KEY);
}

/** Better-Auth user as returned by the backend. */
interface BackendUser {
  id: string;
  email: string;
  name?: string | null;
  role?: Role | null;
  status?: string | null;
  emailVerified?: boolean | null;
  permissions?: unknown;
  /** Present on GET /me (contracts `Me`). */
  latestReview?: { comment: string | null } | null;
  createdAt?: string | number | Date | null;
}

interface BackendAuthResponse {
  user: BackendUser;
  token?: string;
  session?: { token?: string } | null;
}

/**
 * Maps Better-Auth backend user and session into the SOURCE User interface
 */
export function mapBackendUserToUser(backendUser: BackendUser | null | undefined): User {
  if (!backendUser) return null as unknown as User;
  const rawName = (backendUser.name || '').trim();
  const spaceIdx = rawName.indexOf(' ');
  const firstName = spaceIdx > 0 ? rawName.slice(0, spaceIdx) : rawName;
  const lastName = spaceIdx > 0 ? rawName.slice(spaceIdx + 1) : '';

  let mappedStatus: AccountStatus = 'pending';
  const statusStr = backendUser.status || '';
  if (statusStr === 'validated' || statusStr === 'approved') {
    mappedStatus = 'approved';
  } else if (statusStr === 'incomplete') {
    mappedStatus = backendUser.emailVerified ? 'onboarding_required' : 'unverified';
  } else if (statusStr === 'refused') {
    mappedStatus = 'refused';
  } else if (statusStr === 'suspended') {
    mappedStatus = 'suspended';
  } else if (statusStr === 'pending') {
    mappedStatus = 'pending';
  }

  return {
    id: backendUser.id,
    email: backendUser.email,
    firstName: firstName || backendUser.email.split('@')[0],
    lastName: lastName,
    role: backendUser.role || 'student',
    status: mappedStatus,
    permissions: Array.isArray(backendUser.permissions)
      ? (backendUser.permissions as string[])
      : undefined,
    statusReason: backendUser.latestReview?.comment ?? undefined,
    createdAt: backendUser.createdAt ? new Date(backendUser.createdAt).toISOString() : new Date().toISOString(),
  };
}

export const authService = {
  /**
   * Register a new student or teacher account.
   */
  async signUp(payload: SignUpPayload): Promise<AuthResponse> {
    if (USE_MOCKS) {
      await delay();
      const normalizedEmail = payload.email.trim().toLowerCase();
      const existingAccounts = loadRegisteredAccounts();

      if (normalizedEmail === 'existe@medhq.edu' || existingAccounts[normalizedEmail]) {
        throw new ApiError('Un compte utilise déjà cette adresse e-mail.', 422, {
          email: 'Cette adresse e-mail est déjà associée à un compte MedHQ.',
        });
      }

      const documents = [payload.studentCard, payload.diploma].filter(
        (doc): doc is NonNullable<typeof doc> => Boolean(doc)
      );

      const newUser: User = {
        id: `usr_${Date.now()}`,
        email: normalizedEmail,
        firstName: payload.firstName.trim(),
        lastName: payload.lastName.trim(),
        role: payload.role,
        status: 'pending',
        university: payload.university,
        major: payload.major,
        academicLevel: payload.academicYear,
        specialty: payload.specialty?.trim() || undefined,
        professionalSerialNumber: payload.professionalSerialNumber?.trim() || undefined,
        documents,
        createdAt: new Date().toISOString(),
      };

      saveRegisteredAccount(normalizedEmail, {
        password: payload.password,
        user: newUser,
      });

      clearMockSession();
      setApiAuthToken(null);
      return { user: newUser, token: '' };
    }

    const name = `${payload.firstName} ${payload.lastName}`.trim();
    const res = await apiRequest<BackendAuthResponse>(
      API_ENDPOINTS.AUTH.SIGN_UP,
      {
        method: 'POST',
        body: {
          name,
          email: payload.email,
          password: payload.password,
          role: payload.role,
          locale: 'fr',
        },
      }
    );

    const user = mapBackendUserToUser(res.user);
    const token = res.token || res.session?.token || '';
    if (user.status === 'approved' && token) {
      setApiAuthToken(token);
    }
    return { user, token };
  },

  /**
   * Verify account email with token or code.
   */
  async verifyEmail(payload: VerifyEmailPayload): Promise<AuthResponse> {
    if (USE_MOCKS) {
      await delay();
      if (payload.code.trim() === '000000') {
        throw new ApiError('Code de vérification invalide.', 422, {
          code: 'Le code saisi est incorrect ou expiré (essayez 123456).',
        });
      }

      const stored = getMockStoredSession();
      const baseUser = stored.user || {
        ...MOCK_USERS_BY_STATUS.unverified,
        email: payload.email,
      };
      const updatedUser: User = {
        ...baseUser,
        status: 'onboarding_required',
      };
      const token = stored.token || `mock_jwt_${updatedUser.id}`;
      setApiAuthToken(token);
      saveMockSession(updatedUser, token);
      return { user: updatedUser, token };
    }

    const res = await apiRequest<BackendAuthResponse>(
      `${API_ENDPOINTS.AUTH.VERIFY_EMAIL}?token=${encodeURIComponent(payload.code)}`,
      { method: 'GET' }
    );
    const user = mapBackendUserToUser(res.user);
    const token = res.token || res.session?.token || '';
    if (token) setApiAuthToken(token);
    return { user, token };
  },

  /**
   * Resend verification email.
   */
  async resendVerification(email: string): Promise<{ message: string }> {
    if (USE_MOCKS) {
      await delay(300);
      return {
        message: `Un nouveau code de confirmation vient d'être envoyé à ${email}.`,
      };
    }

    await apiRequest<void>(API_ENDPOINTS.AUTH.RESEND_VERIFICATION, {
      method: 'POST',
      body: { email },
    });
    return {
      message: `Un e-mail de confirmation vient d'être envoyé à ${email}.`,
    };
  },

  /**
   * Sign in with email and password.
   */
  async signIn(payload: SignInPayload): Promise<AuthResponse> {
    if (USE_MOCKS) {
      await delay();
      const emailLower = payload.email.trim().toLowerCase();

      if (payload.password === 'wrong') {
        throw new ApiError('Identifiants incorrects.', 401, {
          password: 'Le mot de passe saisi est incorrect.',
        });
      }

      if (emailLower === DEMO_SUPER_ADMIN_EMAIL) {
        if (payload.password !== DEMO_SUPER_ADMIN_PASSWORD) {
          throw new ApiError('Identifiants incorrects.', 401, {
            password: 'Le mot de passe saisi est incorrect.',
          });
        }

        const user: User = {
          id: 'demo-super-admin',
          email: DEMO_SUPER_ADMIN_EMAIL,
          firstName: 'Demo Super Admin',
          lastName: '',
          role: 'super_admin',
          status: 'approved',
          createdAt: new Date().toISOString(),
        };
        const token = `mock_jwt_${user.id}`;
        setApiAuthToken(token);
        saveMockSession(user, token);
        return { user, token };
      }

      const registeredAccounts = loadRegisteredAccounts();
      const registered = registeredAccounts[emailLower];
      if (registered) {
        if (registered.password !== payload.password) {
          throw new ApiError('Identifiants incorrects.', 401, {
            password: 'Le mot de passe saisi est incorrect.',
          });
        }
        if (registered.user.status === 'pending') {
          throw new ApiError(
            'Votre inscription est actuellement en attente de validation par un administrateur. Vous ne pouvez pas encore vous connecter.',
            403
          );
        }
        const token = `mock_jwt_${registered.user.id}`;
        setApiAuthToken(token);
        saveMockSession(registered.user, token);
        return { user: registered.user, token };
      }

      const demoAdmin = findDemoAdmin(emailLower);
      if (demoAdmin) {
        if (demoAdmin.password !== payload.password) {
          throw new ApiError('Identifiants incorrects.', 401, {
            password: 'Le mot de passe saisi est incorrect.',
          });
        }
        if (demoAdmin.status === 'suspended') {
          throw new ApiError('Ce compte administrateur est suspendu.', 403);
        }
        const user: User = {
          id: demoAdmin.id,
          email: demoAdmin.email,
          firstName: demoAdmin.name,
          lastName: '',
          role: 'admin',
          status: 'approved',
          permissions: demoAdmin.permissions,
          createdAt: new Date().toISOString(),
        };
        const token = `mock_jwt_${user.id}`;
        setApiAuthToken(token);
        saveMockSession(user, token);
        return { user, token };
      }

      let user: User;
      if (
        emailLower === MOCK_APPROVED_TEACHER.email.toLowerCase() ||
        emailLower.startsWith('teacher@') ||
        emailLower === 'claire.dubois@medhq.edu'
      ) {
        user = {
          ...MOCK_APPROVED_TEACHER,
          email: emailLower,
        };
      } else {
        const matchedStatusEntry = (Object.entries(MOCK_USERS_BY_STATUS) as [AccountStatus, User][]).find(
          ([status, u]) =>
            u.email.toLowerCase() === emailLower || emailLower.startsWith(`${status}@`)
        );

        if (matchedStatusEntry) {
          user = matchedStatusEntry[1];
        } else {
          const stored = getMockStoredSession();
          if (stored.user && stored.user.email.toLowerCase() === emailLower) {
            user = stored.user;
          } else {
            user = {
              ...MOCK_USERS_BY_STATUS.approved,
              email: emailLower,
            };
          }
        }
      }

      if (user.status === 'pending') {
        throw new ApiError(
          'Votre inscription est actuellement en attente de validation par un administrateur. Vous ne pouvez pas encore vous connecter.',
          403
        );
      }

      const token = `mock_jwt_${user.id}`;
      setApiAuthToken(token);
      saveMockSession(user, token);
      return { user, token };
    }

    try {
      const res = await apiRequest<BackendAuthResponse>(
        API_ENDPOINTS.AUTH.SIGN_IN,
        {
          method: 'POST',
          body: {
            email: payload.email,
            password: payload.password,
          },
        }
      );

      const token = res.token || res.session?.token || '';
      if (token) setApiAuthToken(token);
      // The sign-in response has no admin permissions or profile: load GET /me
      // so the session matches what a page reload would give.
      const me = await authService.getMe();
      const user = me ?? mapBackendUserToUser(res.user);
      return { user, token };
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          throw new ApiError('Identifiants incorrects.', 401, {
            password: 'Le mot de passe saisi est incorrect.',
          });
        }
      }
      throw err;
    }
  },

  /**
   * Request password reset email.
   */
  async forgotPassword(payload: ForgotPasswordPayload): Promise<{ message: string }> {
    if (USE_MOCKS) {
      await delay();
      if (payload.email.toLowerCase() === 'inconnu@medhq.edu') {
        throw new ApiError('Aucun compte trouvé pour cette adresse.', 404, {
          email: 'Aucun compte MedHQ n’est enregistré avec cette adresse e-mail.',
        });
      }
      return {
        message: `Si un compte existe pour ${payload.email}, un lien de réinitialisation vient d’être envoyé.`,
      };
    }

    // Without redirectTo the emailed link has an empty callbackURL and Better
    // Auth sends the user to its own error page instead of our reset form.
    const locale =
      typeof window !== 'undefined' && window.location.pathname.startsWith('/ar') ? 'ar' : 'fr';
    await apiRequest<void>(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, {
      method: 'POST',
      body: { email: payload.email, redirectTo: `/${locale}/reset-password` },
    });

    return {
      message: `Si un compte existe pour ${payload.email}, un lien de réinitialisation vient d’être envoyé.`,
    };
  },

  /**
   * Reset password with token from email link.
   */
  async resetPassword(payload: ResetPasswordPayload): Promise<{ message: string }> {
    if (USE_MOCKS) {
      await delay();
      if (payload.token === 'expired') {
        throw new ApiError('Ce lien de réinitialisation a expiré.', 400);
      }
      return {
        message: 'Votre mot de passe a été mis à jour. Vous pouvez maintenant vous connecter.',
      };
    }

    await apiRequest<void>(API_ENDPOINTS.AUTH.RESET_PASSWORD, {
      method: 'POST',
      body: {
        token: payload.token,
        newPassword: payload.password,
      },
    });

    return {
      message: 'Votre mot de passe a été mis à jour. Vous pouvez maintenant vous connecter.',
    };
  },

  /**
   * Fetch current authenticated user profile & account status.
   */
  async getMe(): Promise<User | null> {
    if (USE_MOCKS) {
      const { user, token } = getMockStoredSession();
      if (token) setApiAuthToken(token);
      return user;
    }

    try {
      // GET /me (contracts `Me`) carries status, permissions and the latest review.
      // A session implies a verified email (sign-in requires it, spec §4).
      const me = await apiRequest<Me>('/me', { method: 'GET' });
      if (!me) return null;
      return mapBackendUserToUser({ ...me, emailVerified: true });
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 404)) {
        return null;
      }
      return null;
    }
  },

  /**
   * Sign out current session.
   */
  async signOut(): Promise<void> {
    if (USE_MOCKS) {
      await delay(150);
      clearMockSession();
      setApiAuthToken(null);
      return;
    }

    try {
      // Better Auth needs a JSON body here: none is 400, no content type is 415.
      await apiRequest<void>(API_ENDPOINTS.AUTH.SIGN_OUT, { method: 'POST', body: {} });
    } finally {
      setApiAuthToken(null);
    }
  },
};
