import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { getAdminContent, updateAdminContent } from '@/lib/admin-db';

export async function GET(request: NextRequest) {
  const { user, error } = await requireAdmin(request);
  if (error) return error;

  try {
    const content = await getAdminContent();
    return NextResponse.json({ data: content });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch content';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const { user, error } = await requireAdmin(request);
  if (error) return error;

  try {
    const body = await request.json();
    const updated = await updateAdminContent(body);
    return NextResponse.json({ data: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update content';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
