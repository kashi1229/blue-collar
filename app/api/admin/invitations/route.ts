import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { createInvitation, getInvitations, revokeInvitation, deleteInvitation } from '@/lib/admin-db';
import crypto from 'crypto';

export async function GET(request: NextRequest) {
  const { user, error } = await requireAdmin(request);
  if (error) return error;

  try {
    const result = await getInvitations();
    return NextResponse.json({ data: result.documents, total: result.total });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch invitations';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { user, error } = await requireAdmin(request);
  if (error) return error;

  try {
    const body = await request.json();
    const token = crypto.randomUUID();
    const invitation = await createInvitation({
      token,
      email: body.email || undefined,
      createdBy: user.$id,
      maxUses: body.maxUses || 1,
      expiresAt: body.expiresAt || undefined,
    });
    return NextResponse.json({ data: invitation });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create invitation';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const { user, error } = await requireAdmin(request);
  if (error) return error;

  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Missing invitation id' }, { status: 400 });
    }

    await deleteInvitation(id);
    return NextResponse.json({ data: { success: true } });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete invitation';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
