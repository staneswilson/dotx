import { kv } from '@vercel/kv';
import { NextResponse } from 'next/server';
import type { Game } from '@/lib/types';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ gameId: string }> }
) {
  const { gameId } = await params;
  const key = `game:${gameId}`;
  const game = await kv.get<Game>(key);
  if (!game) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(game);
}


