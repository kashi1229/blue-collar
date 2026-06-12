import { getAppwriteAccount, getAppwriteDatabases, appwriteConfig } from '@/lib/appwrite';
import type { User } from '@/types';

export async function getCurrentUser(): Promise<User | null> {
  try {
    const account = getAppwriteAccount();
    const session = await account.get();
    const prefs = session.prefs as Record<string, string>;

    return {
      $id: session.$id,
      email: session.email,
      name: session.name,
      businessName: prefs?.businessName || '',
      trade: (prefs?.trade as User['trade']) || 'electrician',
      serviceArea: prefs?.serviceArea || '',
      phone: prefs?.phone || '',
      plan: (prefs?.plan as User['plan']) || 'starter',
      createdAt: session.$createdAt,
    };
  } catch {
    return null;
  }
}

export async function requireAuth(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error('Unauthorized');
  }
  return user;
}

export async function updateUserPrefs(
  prefs: Partial<Pick<User, 'businessName' | 'trade' | 'serviceArea' | 'phone' | 'plan'>>
) {
  const account = getAppwriteAccount();
  const current = await account.get();
  const currentPrefs = (current.prefs || {}) as Record<string, string>;

  return account.updatePrefs({
    ...currentPrefs,
    ...prefs,
  });
}

export async function updateUserName(name: string) {
  const account = getAppwriteAccount();
  return account.updateName(name);
}
