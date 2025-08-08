import { kv } from '@vercel/kv';
import { NextResponse } from 'next/server';
import type { Game, Player } from '@/lib/types';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ gameId: string }> }
) {
  const { gameId } = await params;
  const key = `game:${gameId}`;
  const game = (await kv.get<Game>(key)) as Game | null;
  if (!game) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  // Allow joining if game not finished and there is a free slot
  if (game.gameState === 'finished') {
    return NextResponse.json({ error: 'Game finished' }, { status: 409 });
  }

  const idx = game.settings.players.findIndex(p => !p.id);
  if (idx === -1) {
    return NextResponse.json({ error: 'No available slots' }, { status: 409 });
  }

  const newPlayerId = `p${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const updatedPlayers: Player[] = game.settings.players.map((p, i) =>
    i === idx ? { ...p, id: newPlayerId, isOnline: true } as Player : (p as Player)
  );

  const updatedGame: Game = {
    ...game,
    settings: { ...game.settings, players: updatedPlayers },
    scores: { ...game.scores, [newPlayerId]: 0 },
    lastUpdated: Date.now(),
  };

  await kv.set(key, updatedGame);
  return NextResponse.json({ game: updatedGame, newPlayerId });
}


