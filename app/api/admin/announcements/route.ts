import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { createAnnouncement, getAnnouncements, updateAnnouncement, deleteAnnouncement } from '@/lib/admin-db';

export async function GET(request: NextRequest) {
  const { user, error } = await requireAdmin(request);
  if (error) return error;

  try {
    const result = await getAnnouncements();
    return NextResponse.json({ data: result.documents, total: result.total });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch announcements';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { user, error } = await requireAdmin(request);
  if (error) return error;

  try {
    const body = await request.json();
    const announcement = await createAnnouncement({
      title: body.title,
      body: body.body,
      type: body.type || 'info',
      active: body.active ?? true,
      createdBy: user.$id,
    });
    return NextResponse.json({ data: announcement });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create announcement';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const { user, error } = await requireAdmin(request);
  if (error) return error;

  try {
    const body = await request.json();
    const { id, ...data } = body;
    if (!id) {
      return NextResponse.json({ error: 'Missing announcement id' }, { status: 400 });
    }
    const updated = await updateAnnouncement(id, data);
    return NextResponse.json({ data: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update announcement';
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
      return NextResponse.json({ error: 'Missing announcement id' }, { status: 400 });
    }
    await deleteAnnouncement(id);
    return NextResponse.json({ data: { success: true } });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to delete announcement';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
