import { NextRequest, NextResponse } from 'next/server';
import { getAdminContent } from '@/lib/admin-db';

/**
 * Public endpoint — no auth required.
 * Returns the active theme/content settings for the landing page.
 */
export async function GET(_request: NextRequest) {
  try {
    const content = await getAdminContent();
    return NextResponse.json({ data: content });
  } catch {
    return NextResponse.json({ data: null });
  }
}

export async function POST() {
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}
