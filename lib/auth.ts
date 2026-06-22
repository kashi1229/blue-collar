import {
  getAppwriteAccount,
  getAppwriteDatabases,
  appwriteConfig,
} from '@/lib/appwrite';
import { getUser as getUserFromDB } from '@/lib/database';
import type { User } from '@/types';

// ─── Read Current User ───────────────────────────────────

export async function getCurrentUser(): Promise<User | null> {
  try {
    const account = getAppwriteAccount();
    const session = await account.get();
    const prefs = (session.prefs || {}) as Record<string, string>;

    // Try DB collection first (authoritative for business data)
    let dbData: Record<string, unknown> | null = null;
    try {
      dbData = await getUserFromDB(session.$id);
    } catch {
      // DB read failed — fall back to Auth prefs only
    }

    return {
      $id: session.$id,
      email: session.email,
      name: session.name,
      businessName: (dbData?.businessName as string) || prefs.businessName || '',
      trade: ((dbData?.trade as User['trade']) || (prefs.trade as User['trade'])) || 'electrician',
      serviceArea: (dbData?.serviceArea as string) || prefs.serviceArea || '',
      phone: (dbData?.phone as string) || prefs.phone || '',
      plan: ((dbData?.plan as User['plan']) || (prefs.plan as User['plan'])) || 'starter',
      avatarUrl: (dbData?.avatarUrl as string) || prefs.avatarUrl || '',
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
 * Attributes that exist in the Appwrite `users` collection schema.
 * Used to filter out any extra keys from Auth prefs before syncing to the DB.
 * Appwrite rejects documents that contain attributes not in the schema.
 */
const DB_USER_ATTRIBUTES = [
  'email', 'name', 'businessName', 'trade', 'serviceArea',
  'phone', 'plan', 'avatarUrl', 'createdAt',
] as const;

function pickDbAttrs(source: Record<string, unknown>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const key of DB_USER_ATTRIBUTES) {
    if (key in source && source[key] !== undefined && source[key] !== null) {
      result[key] = String(source[key]);
    }
  }
  return result;
}

/**
 * Updates user preferences in BOTH Appwrite Auth prefs AND the users
 * database collection. Auth prefs are what the SDK returns from
 * account.get(). The DB collection is what other queries read from.
 *
 * If the user document doesn't exist yet (first onboarding), it creates one.
 *
 * IMPORTANT: All attributes in DB_USER_ATTRIBUTES MUST exist in the Appwrite
 * users collection schema. Add missing attributes in Appwrite Console →
 * Database → users collection → Attributes → String, max 2048 chars.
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
  //    Only send attributes that exist in the DB schema — Appwrite rejects unknown keys
  const mergedPrefs = { ...currentPrefs, ...prefs };
  const dbData = pickDbAttrs(mergedPrefs);

  try {
    const databases = getAppwriteDatabases();
    await databases.updateDocument(
      appwriteConfig.databaseId,
      appwriteConfig.collections.users,
      current.$id,
      dbData
    );
  } catch (updateErr) {
    // Document may not exist yet — create it
    const isNotFound = (updateErr as { code?: number })?.code === 404;
    if (!isNotFound) {
      console.warn('Failed to update user prefs in database:', updateErr);
    }
    try {
      const databases = getAppwriteDatabases();
      await databases.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.users,
        current.$id,
        {
          ...dbData,
          email: current.email,
          name: current.name,
        }
      );
    } catch (createErr) {
      console.error('Failed to create user document in database:', createErr);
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
    const user = await account.get();
    const userPrefs = (user.prefs || {}) as Record<string, string>;
    const dbData = pickDbAttrs({ ...userPrefs, name });
    const databases = getAppwriteDatabases();
    await databases.updateDocument(
      appwriteConfig.databaseId,
      appwriteConfig.collections.users,
      user.$id,
      dbData
    );
  } catch (err) {
    console.warn('Failed to sync user name to database collection:', err);
  }
}
