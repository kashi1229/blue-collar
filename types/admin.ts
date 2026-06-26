import { User } from '@/types';

// ── Admin Types ──────────────────────────────────────────

export type AdminUserRole = 'user' | 'super_admin';

export interface AdminUser extends User {
  role: AdminUserRole;
  $createdAt: string;
  $updatedAt: string;
}

export interface PlatformStats {
  totalUsers: number;
  totalPaidUsers: number;
  freeUsers: number;
  usersByPlan: Record<string, number>;
  usersByTrade: Record<string, number>;
  totalRevenue: number;
  monthlyRevenue: number;
  activeSubscriptions: number;
}

export interface RevenueStats {
  totalRevenue: number;
  monthlyRevenue: number;
  activeSubscriptions: number;
  averageRevenuePerUser: number;
}

export interface AdminAnnouncement {
  $id: string;
  title: string;
  body: string;
  type: 'info' | 'warning' | 'success';
  active: boolean;
  createdBy: string;
  $createdAt: string;
  $updatedAt: string;
}

export interface AdminInvitation {
  $id: string;
  email: string;
  code: string;
  trade: string;
  createdBy: string;
  used: boolean;
  usedAt?: string;
  expiresAt: string;
  $createdAt: string;
}

export interface AdminContent {
  $id: string;
  key: string;
  value: string;
  updatedAt: string;
  updatedBy: string;
}

export interface AdminAnalytics {
  $id: string;
  date: string;
  activeUsers: number;
  newSignups: number;
  jobsCreated: number;
  invoicesCreated: number;
  apiCalls: number;
  $createdAt: string;
}

// ── API Response Types ───────────────────────────────────

export interface AdminApiResponse<T> {
  data?: T;
  error?: string;
  total?: number;
}

export interface AdminListResponse<T> {
  data: T[];
  total: number;
}
