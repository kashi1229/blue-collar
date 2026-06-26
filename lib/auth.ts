import {
  getAppwriteAccount,
  getAppwriteDatabases,
} from '@/lib/appwrite';
import { appwriteConfig } from '@/lib/appwrite-config';
import { getUser as getUserFromDB } from '@/lib/database';
import type { User } from '@/types';

// ─── Helpers ─────────────────────────────────────────────

/**
 * Resolves a field value from DB (authoritative) → Auth prefs → default.
 * DB value wins when present (non-null, non-undefined).
 */
function resolveField<T>(dbVal: T | undefined | null, authVal: T | undefined | null, defaultVal: T): T {
  if (dbVal !== undefined && dbVal !== null) return dbVal;
  if (authVal !== undefined && authVal !== null) return authVal;
  return defaultVal;
}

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
      businessName: resolveField(dbData?.businessName as string | undefined, prefs.businessName, ''),
      trade: resolveField(dbData?.trade as string | undefined, prefs.trade, 'electrician') as User['trade'],
      serviceArea: resolveField(dbData?.serviceArea as string | undefined, prefs.serviceArea, ''),
      phone: resolveField(dbData?.phone as string | undefined, prefs.phone, ''),
      plan: resolveField(dbData?.plan as string | undefined, prefs.plan, 'free') as User['plan'],
      role: resolveField(dbData?.role as string | undefined, prefs.role, 'user') as User['role'],
      stripeCustomerId: resolveField(dbData?.stripeCustomerId as string | undefined, prefs.stripeCustomerId, ''),
      stripeSubscriptionId: resolveField(dbData?.stripeSubscriptionId as string | undefined, prefs.stripeSubscriptionId, ''),
      subscriptionStatus: resolveField(dbData?.subscriptionStatus as string | undefined, prefs.subscriptionStatus, '') as User['subscriptionStatus'],
      currentPeriodEnd: resolveField(dbData?.currentPeriodEnd as string | undefined, prefs.currentPeriodEnd, ''),
      billingInterval: resolveField(dbData?.billingInterval as string | undefined, prefs.billingInterval, 'month') as 'month' | 'year',
      billingEmail: resolveField(dbData?.billingEmail as string | undefined, prefs.billingEmail, ''),
      billingAddress: resolveField(dbData?.billingAddress as string | undefined, prefs.billingAddress, ''),
      taxId: resolveField(dbData?.taxId as string | undefined, prefs.taxId, ''),
      stripeDefaultPaymentMethodId: resolveField(dbData?.stripeDefaultPaymentMethodId as string | undefined, prefs.stripeDefaultPaymentMethodId, ''),
      avatarUrl: resolveField(dbData?.avatarUrl as string | undefined, prefs.avatarUrl, ''),
      notifyEmail: resolveField(dbData?.notifyEmail as string | undefined, prefs.notifyEmail, 'true'),
      notifySms: resolveField(dbData?.notifySms as string | undefined, prefs.notifySms, 'true'),
      notifyPush: resolveField(dbData?.notifyPush as string | undefined, prefs.notifyPush, 'false'),
      notifyMarketing: resolveField(dbData?.notifyMarketing as string | undefined, prefs.notifyMarketing, 'false'),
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

/**
 * Check if a user has super admin privileges.
 */
export function isAdmin(user: User | null | undefined): boolean {
  return user?.role === 'super_admin';
}

// ─── Update User Prefs ───────────────────────────────────

/**
 * Attributes that exist in the Appwrite `users` collection schema.
 * Used to filter out any extra keys from Auth prefs before syncing to the DB.
 * Appwrite rejects documents that contain attributes not in the schema.
 */
const DB_USER_ATTRIBUTES = [
  'email', 'name', 'businessName', 'trade', 'serviceArea',
  'phone', 'plan', 'role', 'avatarUrl', 'createdAt',
  'stripeCustomerId', 'stripeSubscriptionId', 'subscriptionStatus', 'currentPeriodEnd',
  'billingInterval', 'billingEmail', 'billingAddress', 'taxId', 'stripeDefaultPaymentMethodId',
  'notifyEmail', 'notifySms', 'notifyPush', 'notifyMarketing',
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
 *
 * @throws Error if Auth prefs update fails OR DB sync fails (after create fallback)
 */
export async function updateUserPrefs(
  prefs: Partial<Pick<User, 'businessName' | 'trade' | 'serviceArea' | 'phone' | 'plan' | 'role' | 'avatarUrl' | 'stripeCustomerId' | 'stripeSubscriptionId' | 'subscriptionStatus' | 'currentPeriodEnd' | 'billingInterval' | 'billingEmail' | 'billingAddress' | 'taxId' | 'stripeDefaultPaymentMethodId' | 'notifyEmail' | 'notifySms' | 'notifyPush' | 'notifyMarketing'>>
): Promise<void> {
  const account = getAppwriteAccount();
  const current = await account.get();
  const currentPrefs = (current.prefs || {}) as Record<string, string>;

  // 1. Update Appwrite Auth prefs (what account.get() returns)
  //    If this fails, throw immediately — nothing else should proceed
  await account.updatePrefs({
    ...currentPrefs,
    ...prefs,
  });

  // 2. Sync to users database collection (what database queries read)
  //    Only send attributes that exist in the DB schema — Appwrite rejects unknown keys
  const mergedPrefs = { ...currentPrefs, ...prefs };
  const dbData = pickDbAttrs(mergedPrefs);
  const databases = getAppwriteDatabases();

  try {
    await databases.updateDocument(
      appwriteConfig.databaseId,
      appwriteConfig.collections.users,
      current.$id,
      dbData
    );
  } catch (updateErr) {
    const updateCode = (updateErr as { code?: number })?.code;

    // 404 — document doesn't exist yet, create it
    if (updateCode === 404) {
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
      return;
    }

    // Any other error (permission, schema validation, etc.) — throw so caller knows
    throw updateErr;
  }
}

// ─── Update User Name ────────────────────────────────────

/**
 * Updates user name in BOTH Appwrite Auth AND the users database collection.
 * DB sync is best-effort — if it fails, the name is still saved in Auth prefs.
 */
export async function updateUserName(name: string): Promise<void> {
  const account = getAppwriteAccount();
  await account.updateName(name);

  // Sync to database (best-effort — name is already in Auth)
  try {
    const user = await account.get();
    const userPrefs = (user.prefs || {}) as Record<string, string>;
    const dbData = pickDbAttrs({ ...userPrefs, name });
    const databases = getAppwriteDatabases();

    try {
      await databases.updateDocument(
        appwriteConfig.databaseId,
        appwriteConfig.collections.users,
        user.$id,
        dbData
      );
    } catch (updateErr) {
      // 404 — document doesn't exist, create it
      if ((updateErr as { code?: number })?.code === 404) {
        await databases.createDocument(
          appwriteConfig.databaseId,
          appwriteConfig.collections.users,
          user.$id,
          {
            ...dbData,
            email: user.email,
            name: user.name,
          }
        );
      } else {
        console.warn('Failed to sync user name to database collection:', updateErr);
      }
    }
  } catch (err) {
    console.warn('Failed to sync user name to database collection:', err);
  }
}
