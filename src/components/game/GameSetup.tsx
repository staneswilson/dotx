'use client';

import type { Player, GameSettings } from '@/lib/types';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Trash2, UserPlus, Shuffle } from 'lucide-react';
import { PLAYER_COLORS } from '@/lib/constants';

interface GameSetupProps {
  onGameStart: (settings: GameSettings) => void;
  isOnline: boolean;
}

export function GameSetup({ onGameStart, isOnline }: GameSetupProps) {
  const [gridSize, setGridSize] = useState(5);
  const [players, setPlayers] = useState<Omit<Player, 'id' | 'isOnline'>[]>([
    { name: 'Player 1', color: PLAYER_COLORS[0] },
    { name: 'Player 2', color: PLAYER_COLORS[1] },
  ]);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handlePlayerNameChange = (index: number, name: string) => {
    const newPlayers = [...players];
    newPlayers[index].name = name;
    setPlayers(newPlayers);
  };
  
  const addPlayer = () => {
    if (players.length < PLAYER_COLORS.length) {
      const newPlayer = {
        name: `Player ${players.length + 1}`,
        color: PLAYER_COLORS[players.length],
      };
      setPlayers([...players, newPlayer]);
    }
  };

  const removePlayer = (index: number) => {
    if (players.length > 2) {
      setPlayers(players.filter((_, i) => i !== index));
    }
  };

  const shuffleTurnOrder = () => {
    if(isClient) {
        setPlayers([...players].sort(() => Math.random() - 0.5));
    }
  };


  const handleStartGame = () => {
    onGameStart({
      gridSize,
      players: players,
    });
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Game Setup</CardTitle>
        <CardDescription>Configure your dotx match.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <Label htmlFor="gridSize">Grid Size: {gridSize}x{gridSize}</Label>
          <Slider
            id="gridSize"
            min={3}
            max={15}
            step={1}
            value={[gridSize]}
            onValueChange={(value) => setGridSize(value[0])}
          />
        </div>
        <div className="space-y-4">
            <div className='flex justify-between items-center'>
                <Label>Players</Label>
                {isClient && <Button variant="ghost" size="sm" onClick={shuffleTurnOrder}><Shuffle className='mr-2 h-4 w-4' /> Shuffle</Button>}
            </div>
          
          <div className="space-y-3">
            {players.map((player, index) => (
              <div key={index} className="flex items-center gap-2">
                <span className="h-8 w-8 rounded-full" style={{ backgroundColor: player.color }} />
                <Input
                  value={player.name}
                  onChange={(e) => handlePlayerNameChange(index, e.target.value)}
                  placeholder={`Player ${index + 1}`}
                />
                <Button variant="ghost" size="icon" onClick={() => removePlayer(index)} disabled={players.length <= 2}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
          <Button variant="outline" className="w-full" onClick={addPlayer} disabled={players.length >= PLAYER_COLORS.length}>
            <UserPlus className="mr-2 h-4 w-4" /> Add Player
          </Button>
        </div>
      </CardContent>
      <CardFooter>
        <Button className="w-full" size="lg" onClick={handleStartGame}>{isOnline ? 'Create Online Room' : 'Start Game'}</Button>
      </CardFooter>
    </Card>
  );
}
