import { Client, Account } from 'appwrite';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Verify the request has a valid Appwrite session.
 * Returns the authenticated user or an error response.
 *
 * Works by reading the Appwrite session cookie from the request,
 * creating a temporary client, and calling account.get().
 */
export async function verifyAuth(request: NextRequest) {
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
  const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;

  if (!endpoint || !projectId) {
    return {
      user: null,
      error: NextResponse.json(
        { error: 'Appwrite is not configured' },
        { status: 500 }
      ),
    };
  }

  // Read session cookie from request (standard HTTP cookie)
  const cookieHeader = request.headers.get('cookie') || '';
  const sessionMatch = cookieHeader.match(
    new RegExp(`a_session_${projectId}=([^;]+)`)
  );

  // Also check the custom X-Appwrite-Session header (sent by authFetch)
  const headerSession = request.headers.get('x-appwrite-session');

  const sessionSecret = sessionMatch?.[1] || headerSession;

  if (!sessionSecret) {
    return {
      user: null,
      error: NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      ),
    };
  }

  try {
    const client = new Client()
      .setEndpoint(endpoint)
      .setProject(projectId)
      .setSession(sessionSecret);

    const account = new Account(client);
    const user = await account.get();

    return {
      user: {
        $id: user.$id,
        email: user.email,
        name: user.name,
      },
      error: null,
    };
  } catch (err) {
    console.error('[verifyAuth] account.get() failed:', err);
    return {
      user: null,
      error: NextResponse.json(
        { error: 'Invalid or expired session' },
        { status: 401 }
      ),
    };
  }
}

/**
 * Helper to get the user ID from the request, or throw 401.
 */
export async function requireUserId(request: NextRequest): Promise<string> {
  const { user, error } = await verifyAuth(request);
  if (error || !user) throw new Error('Unauthorized');
  return user.$id;
}
