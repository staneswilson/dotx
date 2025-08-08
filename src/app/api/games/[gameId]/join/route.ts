import { kv } from '@vercel/kv';
import { NextResponse } from 'next/server';
import type { Game, Player } from '@/lib/types';

export async function POST(
  _req: Request,
  { params }: { params: { gameId: string } }
) {
  const key = `game:${params.gameId}`;
  const game = (await kv.get<Game>(key)) as Game | null;
  if (!game) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  if (game.gameState !== 'setup') {
    return NextResponse.json({ error: 'Not in setup' }, { status: 409 });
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


