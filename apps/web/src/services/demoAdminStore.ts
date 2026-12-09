export interface DemoAdminAccount {
  id: string;
  name: string;
  email: string;
  password?: string;
  status: 'active' | 'suspended';
  permissions: string[];
}

const STORAGE_KEY = 'medhq_demo_admin_accounts';

export function getDemoAdminAccounts(): DemoAdminAccount[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const accounts = JSON.parse(raw) as DemoAdminAccount[];
    return Array.isArray(accounts) ? accounts : [];
  } catch (error) {
    console.error('Unable to read demo admin accounts from local storage.', error);
    return [];
  }
}

export function findDemoAdmin(email: string): DemoAdminAccount | undefined {
  return getDemoAdminAccounts().find(
    (account) =>
      account.password !== undefined && account.email.toLowerCase() === email.toLowerCase(),
  );
}
