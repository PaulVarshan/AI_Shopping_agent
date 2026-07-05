import { NextResponse } from 'next/server';
import { createClient } from '../../../../lib/supabase/server';
import { prisma } from '../../../../lib/prisma/client';

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const profile = await prisma.profile.findUnique({
      where: { id: user.id },
      select: {
        cart: true,
        favorites: true,
      }
    });

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    return NextResponse.json({
      cart: profile.cart || { items: [], subtotal: 0 },
      favorites: profile.favorites || [],
    });
  } catch (error) {
    console.error('Error fetching profile state:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { cart, favorites } = body;

    const updateData: any = {};
    if (cart !== undefined) updateData.cart = cart;
    if (favorites !== undefined) updateData.favorites = favorites;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ success: true, message: 'No data to update' });
    }

    const updatedProfile = await prisma.profile.update({
      where: { id: user.id },
      data: updateData,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating profile state:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
