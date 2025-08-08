'use client';

import type { Player } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface PlayerCardProps {
    player: Player;
    score: number;
    isCurrentPlayer: boolean;
}

function PlayerCard({ player, score, isCurrentPlayer }: PlayerCardProps) {
    return (
        <div className={`p-4 rounded-lg transition-all duration-300 ${isCurrentPlayer ? 'bg-primary/20 ring-2 ring-primary' : 'bg-card'}`}>
            <div className="flex items-center justify-between">
                <div className='flex items-center gap-3'>
                    <div className="h-3 w-3 rounded-full" style={{ backgroundColor: player.color }} />
                    <span className="font-medium text-card-foreground">{player.name}</span>
                </div>
                <span className="font-bold text-lg text-primary">{score}</span>
            </div>
        </div>
    );
}


interface ScoreboardProps {
    players: Player[];
    scores: Record<Player['id'], number>;
    currentPlayerId: Player['id'];
}

export function Scoreboard({ players, scores, currentPlayerId }: ScoreboardProps) {
    return (
        <Card className="w-full">
            <CardHeader>
                <CardTitle>Scoreboard</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
                {players.map((player) => (
                    <PlayerCard
                        key={player.id}
                        player={player}
                        score={scores[player.id] || 0}
                        isCurrentPlayer={player.id === currentPlayerId}
                    />
                ))}
            </CardContent>
        </Card>
    );
}
