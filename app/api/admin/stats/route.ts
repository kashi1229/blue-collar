import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { getPlatformStats, getRecentUsers } from '@/lib/admin-db';

export async function GET(request: NextRequest) {
  const { user, error } = await requireAdmin(request);
  if (error) return error;

  try {
    const [platformStats, recentUsers] = await Promise.all([
      getPlatformStats(),
      getRecentUsers(10),
    ]);
    return NextResponse.json({
      data: {
        ...platformStats,
        recentUsers: recentUsers.documents,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch stats';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
