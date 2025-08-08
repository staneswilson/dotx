import type { Game } from '@/lib/types';

const base = '/api/games';

export async function getGame(gameId: string): Promise<Game | null> {
  const res = await fetch(`${base}/${gameId}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Failed to fetch game');
  return res.json();
}

export async function createGame(gameId: string, game: Game): Promise<void> {
  const res = await fetch(`${base}/${gameId}/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(game),
  });
  if (!res.ok) throw new Error('Failed to create game');
}

export async function mergeGame(gameId: string, partial: Partial<Game>): Promise<Game> {
  const res = await fetch(`${base}/${gameId}/merge`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(partial),
  });
  if (!res.ok) throw new Error('Failed to update game');
  return res.json();
}

export async function joinGame(gameId: string): Promise<{ game: Game; newPlayerId: string } | null> {
  const res = await fetch(`${base}/${gameId}/join`, { method: 'POST' });
  if (res.status === 409) return null; // no slot / not in setup
  if (!res.ok) throw new Error('Failed to join game');
  return res.json();
}


