import {
  getAppwriteAccount,
  getAppwriteDatabases,
  appwriteConfig,
} from '@/lib/appwrite';
import type { User } from '@/types';

// ─── Read Current User ───────────────────────────────────

export async function getCurrentUser(): Promise<User | null> {
  try {
    const account = getAppwriteAccount();
    const session = await account.get();
    const prefs = (session.prefs || {}) as Record<string, string>;

    return {
      $id: session.$id,
      email: session.email,
      name: session.name,
      businessName: prefs.businessName || '',
      trade: (prefs.trade as User['trade']) || 'electrician',
      serviceArea: prefs.serviceArea || '',
      phone: prefs.phone || '',
      plan: (prefs.plan as User['plan']) || 'starter',
      avatarUrl: prefs.avatarUrl || '',
      createdAt: session.$createdAt,
    };
  } catch {
    return null;
  }
}

/**
 * Same as getCurrentUser but throws if not authenticated.
 * Used in API routes that require auth.
 */
export async function requireAuth(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error('Unauthorized');
  }
  return user;
}

// ─── Update User Prefs ───────────────────────────────────

/**
 * Updates user preferences in BOTH Appwrite Auth prefs AND the users
 * database collection. Auth prefs are what the SDK returns from
 * account.get(). The DB collection is what other queries read from.
 *
 * If the user document doesn't exist yet (first onboarding), it creates one.
 */
export async function updateUserPrefs(
  prefs: Partial<Pick<User, 'businessName' | 'trade' | 'serviceArea' | 'phone' | 'plan' | 'avatarUrl'>>
): Promise<void> {
  const account = getAppwriteAccount();
  const current = await account.get();
  const currentPrefs = (current.prefs || {}) as Record<string, string>;

  // 1. Update Appwrite Auth prefs (what account.get() returns)
  await account.updatePrefs({
    ...currentPrefs,
    ...prefs,
  });

  // 2. Sync to users database collection (what database queries read)
  try {
    const databases = getAppwriteDatabases();
    await databases.updateDocument(
      appwriteConfig.databaseId,
      appwriteConfig.collections.users,
      current.$id,
      { ...currentPrefs, ...prefs }
    );
  } catch {
    // Document may not exist yet — create it
    try {
      const databases = getAppwriteDatabases();
      await databases.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.users,
        current.$id, // Use auth user ID as document ID for upsert pattern
        {
          email: current.email,
          name: current.name,
          ...prefs,
          createdAt: new Date().toISOString(),
        }
      );
    } catch {
      // If both fail, Auth prefs are still updated — that's the primary source
      console.warn('Failed to sync user prefs to database collection');
    }
  }
}

// ─── Update User Name ────────────────────────────────────

/**
 * Updates user name in BOTH Appwrite Auth AND the users database collection.
 */
export async function updateUserName(name: string): Promise<void> {
  const account = getAppwriteAccount();
  await account.updateName(name);

  // Sync to database
  try {
    const databases = getAppwriteDatabases();
    await databases.updateDocument(
      appwriteConfig.databaseId,
      appwriteConfig.collections.users,
      (await account.get()).$id,
      { name }
    );
  } catch {
    console.warn('Failed to sync user name to database collection');
  }
}
