import { getAdminDatabases, getAdminUsers } from '@/lib/server-appwrite';
import { appwriteConfig } from '@/lib/appwrite-config';
import { Query } from 'node-appwrite';
import type { User, UserRole } from '@/types';

const db = () => getAdminDatabases();

// ─── Users (cross-user queries) ─────────────────────────

export async function getAllUsers(page = 1, limit = 50) {
  const offset = (page - 1) * limit;
  return db().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.users,
    [Query.orderDesc('$createdAt'), Query.limit(limit), Query.offset(offset)]
  );
}

export async function getUserById(userId: string) {
  return db().getDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.users,
    userId
  );
}

export async function searchUsers(query: string) {
  return db().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.users,
    [
      Query.or([
        Query.search('name', query),
        Query.search('email', query),
      ]),
      Query.limit(50),
    ]
  );
}

export async function getUsersByPlan(plan: string) {
  return db().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.users,
    [Query.equal('plan', plan), Query.limit(100)]
  );
}

export async function updateUserRole(userId: string, role: UserRole) {
  return db().updateDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.users,
    userId,
    { role }
  );
}

export async function updateUserPlan(userId: string, plan: string) {
  return db().updateDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.users,
    userId,
    { plan }
  );
}

export async function deleteUser(userId: string) {
  return db().deleteDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.users,
    userId
  );
}

// ─── Platform Stats ─────────────────────────────────────

export async function getPlatformStats() {
  const allUsers = await db().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.users,
    [Query.limit(1000)]
  );

  const usersByPlan: Record<string, number> = { free: 0, starter: 0, pro: 0, business: 0 };
  const usersByTrade: Record<string, number> = { electrician: 0, plumber: 0, hvac: 0, general: 0 };

  for (const doc of allUsers.documents) {
    const plan = (doc.plan as string) || 'free';
    const trade = (doc.trade as string) || 'electrician';
    if (plan in usersByPlan) usersByPlan[plan]++;
    if (trade in usersByTrade) usersByTrade[trade]++;
  }

  return {
    totalUsers: allUsers.total,
    usersByPlan,
    usersByTrade,
  };
}

export async function getRevenueStats() {
  const invoices = await db().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invoices,
    [Query.limit(1000)]
  );

  let totalRevenue = 0;
  let monthlyRevenue = 0;
  let pendingAmount = 0;
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  for (const doc of invoices.documents) {
    const total = (doc.total as number) || 0;
    const status = doc.status as string;
    const createdAt = doc.$createdAt as string;

    if (status === 'paid') {
      totalRevenue += total;
      if (createdAt >= monthStart) {
        monthlyRevenue += total;
      }
    } else if (status === 'sent' || status === 'overdue') {
      pendingAmount += total;
    }
  }

  return {
    totalRevenue,
    monthlyRevenue,
    pendingAmount,
    totalInvoices: invoices.total,
  };
}

export async function getRecentUsers(limit = 10) {
  return db().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.users,
    [Query.orderDesc('$createdAt'), Query.limit(limit)]
  );
}

// ─── Announcements ──────────────────────────────────────

export interface AnnouncementData {
  title: string;
  body: string;
  type: 'info' | 'warning' | 'success';
  active: boolean;
  createdBy: string;
}

export async function createAnnouncement(data: AnnouncementData) {
  return db().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.announcements,
    'unique()',
    { ...data, createdAt: new Date().toISOString() }
  );
}

export async function getAnnouncements() {
  return db().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.announcements,
    [Query.orderDesc('$createdAt'), Query.limit(100)]
  );
}

export async function getActiveAnnouncements() {
  return db().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.announcements,
    [Query.equal('active', true), Query.orderDesc('$createdAt'), Query.limit(50)]
  );
}

export async function updateAnnouncement(id: string, data: Partial<AnnouncementData>) {
  return db().updateDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.announcements,
    id,
    data
  );
}

export async function deleteAnnouncement(id: string) {
  return db().deleteDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.announcements,
    id
  );
}

// ─── Invitations ────────────────────────────────────────

export interface InvitationData {
  token: string;
  email?: string;
  createdBy: string;
  maxUses?: number;
  expiresAt?: string;
}

export async function createInvitation(data: InvitationData) {
  return db().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invitations,
    'unique()',
    {
      ...data,
      usedCount: 0,
      status: 'active',
      createdAt: new Date().toISOString(),
    }
  );
}

export async function getInvitations() {
  return db().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invitations,
    [Query.orderDesc('$createdAt'), Query.limit(100)]
  );
}

export async function getInvitationByToken(token: string) {
  const result = await db().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invitations,
    [Query.equal('token', token), Query.limit(1)]
  );
  return result.documents[0] || null;
}

export async function useInvitation(id: string, userId: string) {
  const doc = await db().getDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invitations,
    id
  );
  return db().updateDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invitations,
    id,
    {
      usedCount: ((doc.usedCount as number) || 0) + 1,
      usedBy: userId,
      usedAt: new Date().toISOString(),
      status: 'used',
    }
  );
}

export async function revokeInvitation(id: string) {
  return db().updateDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invitations,
    id,
    { status: 'revoked' }
  );
}

export async function deleteInvitation(id: string) {
  return db().deleteDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.invitations,
    id
  );
}

// ─── Admin Content ──────────────────────────────────────

export interface AdminContentData {
  theme: {
    primaryColor: string;
    accentColor: string;
    darkModeDefault: boolean;
  };
  copy: {
    heroTitle: string;
    heroSubtitle: string;
    featuresTitle: string;
  };
}

export async function getAdminContent() {
  const result = await db().listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.collections.adminContent,
    [Query.limit(1)]
  );
  return result.documents[0] || null;
}

export async function updateAdminContent(data: AdminContentData) {
  const existing = await getAdminContent();
  if (existing) {
    return db().updateDocument(
      appwriteConfig.databaseId,
      appwriteConfig.collections.adminContent,
      existing.$id,
      { ...data, updatedAt: new Date().toISOString() }
    );
  }
  return db().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.adminContent,
    'unique()',
    { ...data, updatedAt: new Date().toISOString() }
  );
}

// ─── Analytics ──────────────────────────────────────────

export async function trackPageView(userId: string, page: string) {
  return db().createDocument(
    appwriteConfig.databaseId,
    appwriteConfig.collections.analytics,
    'unique()',
    {
      userId,
      page,
      type: 'pageview',
      timestamp: new Date().toISOString(),
    }
  );
}

export async function getAnalyticsSummary() {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [todayViews, weekViews, totalEvents] = await Promise.all([
    db().listDocuments(
      appwriteConfig.databaseId,
      appwriteConfig.collections.analytics,
      [Query.greaterThanEqual('timestamp', todayStart), Query.limit(1000)]
    ),
    db().listDocuments(
      appwriteConfig.databaseId,
      appwriteConfig.collections.analytics,
      [Query.greaterThanEqual('timestamp', weekAgo), Query.limit(1000)]
    ),
    db().listDocuments(
      appwriteConfig.databaseId,
      appwriteConfig.collections.analytics,
      [Query.limit(1)]
    ),
  ]);

  // Count unique users today
  const uniqueUsersToday = new Set(todayViews.documents.map(d => d.userId)).size;

  return {
    viewsToday: todayViews.total,
    viewsThisWeek: weekViews.total,
    totalViews: totalEvents.total,
    uniqueUsersToday,
  };
}
