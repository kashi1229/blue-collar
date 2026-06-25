/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/api-auth';
import { getStripe, isStripeConfigured } from '@/lib/stripe';
import { getAdminDatabases, isServerAppwriteConfigured } from '@/lib/server-appwrite';
import { appwriteConfig } from '@/lib/appwrite-config';

export async function POST(request: NextRequest) {
  try {
    const { user: authUser, error } = await verifyAuth(request);
    if (error || !authUser) return error!;

    if (!isStripeConfigured()) {
      return NextResponse.json({ error: 'Stripe not configured' }, { status: 503 });
    }

    if (!isServerAppwriteConfigured()) {
      return NextResponse.json({ error: 'Server Appwrite not configured' }, { status: 503 });
    }

    const body = await request.json();
    const { stripeCustomerId, billingEmail, billingAddress, taxId } = body;

    const stripe = getStripe();
    const db = getAdminDatabases();
    const usersCollection = appwriteConfig.collections.users;

    if (stripeCustomerId) {
      const updateData: Record<string, any> = {};
      if (billingEmail !== undefined) updateData.email = billingEmail;
      if (billingAddress !== undefined && billingAddress) {
        try {
          updateData.address = JSON.parse(billingAddress);
        } catch {
          updateData.address = { city: billingAddress };
        }
      }
      if (taxId !== undefined) {
        updateData.tax_id_data = taxId ? [{ type: taxId.startsWith('EU') ? 'eu_vat' : 'us_ein', value: taxId }] : [];
      }

      if (Object.keys(updateData).length > 0) {
        await stripe.customers.update(stripeCustomerId, updateData);
      }
    }

    await db.updateDocument(appwriteConfig.databaseId, usersCollection, authUser.$id, {
      ...(billingEmail !== undefined && { billingEmail }),
      ...(billingAddress !== undefined && { billingAddress }),
      ...(taxId !== undefined && { taxId }),
    });

    return NextResponse.json({
      data: { message: 'Billing info updated' },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update billing info';
    console.error('Update billing info error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
