import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { description } = await request.json();

    if (!description) {
      return NextResponse.json({ error: 'No description provided' }, { status: 400 });
    }

    await new Promise(r => setTimeout(r, 1000));

    return NextResponse.json({
      data: [
        { name: 'Square D QO230 30-Amp Breaker', partNumber: 'QO230', description: '30A double-pole breaker', supplier: 'Home Depot', price: 12.98, availability: 'in_stock' },
        { name: 'Southwire 14/2 NM-B 250ft', partNumber: '28828255', description: '14/2 with ground cable', supplier: 'Home Depot', price: 89.97, availability: 'in_stock' },
        { name: 'Leviton 20A GFCI Outlet', partNumber: 'GFNT20W', description: 'Self-testing GFCI', supplier: 'Home Depot', price: 18.47, availability: 'limited' },
      ],
    });
  } catch {
    return NextResponse.json({ error: 'Parts lookup failed' }, { status: 500 });
  }
}
