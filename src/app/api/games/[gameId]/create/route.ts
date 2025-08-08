import { kv } from '@vercel/kv';
import { NextResponse } from 'next/server';
import type { Game } from '@/lib/types';

export async function POST(
  req: Request,
  { params }: { params: { gameId: string } }
) {
  const body = (await req.json()) as Game;
  const key = `game:${params.gameId}`;
  await kv.set(key, body);
  return NextResponse.json({ ok: true });
}


