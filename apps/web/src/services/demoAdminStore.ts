export interface DemoAdminAccount {
  id: string;
  name: string;
  email: string;
  password?: string;
  status: 'active' | 'suspended';
  permissions: string[];
}

const STORAGE_KEY = 'medhq_demo_admin_accounts';
const DASHBOARD_DATA_KEY = 'medhq_admin_demo_data';

export function getDemoDashboardValue<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  const raw = localStorage.getItem(DASHBOARD_DATA_KEY);
  if (!raw) return fallback;
  try {
    const data = JSON.parse(raw) as Record<string, T>;
    return data[key] ?? fallback;
  } catch (error) {
    console.error('Unable to read demo admin dashboard data from local storage.', error);
    return fallback;
  }
}

export function saveDemoDashboardValue<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  const raw = localStorage.getItem(DASHBOARD_DATA_KEY);
  const data = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  localStorage.setItem(DASHBOARD_DATA_KEY, JSON.stringify({ ...data, [key]: value }));
}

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

export function saveDemoAdminAccounts(accounts: DemoAdminAccount[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
}

export function findDemoAdmin(email: string): DemoAdminAccount | undefined {
  return getDemoAdminAccounts().find(
    (account) =>
      account.password !== undefined && account.email.toLowerCase() === email.toLowerCase(),
  );
}
