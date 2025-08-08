import { kv } from '@vercel/kv';
import { NextResponse } from 'next/server';
import type { Game } from '@/lib/types';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ gameId: string }> }
) {
  const partial = (await req.json()) as Partial<Game>;
  const { gameId } = await params;
  const key = `game:${gameId}`;
  const existing = (await kv.get<Game>(key)) as Game | null;
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const merged = { ...existing, ...partial } as Game;
  await kv.set(key, merged);
  return NextResponse.json(merged);
}


