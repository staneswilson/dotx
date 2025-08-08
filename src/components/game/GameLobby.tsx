'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Dices, Users, Link as LinkIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';


const generateRoomCode = () => {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};

export function GameLobby() {
  const router = useRouter();
  const { toast } = useToast();
  const [roomCode, setRoomCode] = useState('');

  const handleCreateRoom = () => {
    const newRoomCode = generateRoomCode();
    router.push(`/game/${newRoomCode}`);
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (roomCode.trim()) {
      router.push(`/game/${roomCode.trim().toUpperCase()}`);
    } else {
        toast({
            title: "Invalid Code",
            description: "Please enter a room code to join.",
            variant: "destructive"
        })
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <h1 className="text-5xl md:text-7xl font-bold text-primary font-headline">dotx</h1>
      <p className="text-lg text-muted-foreground max-w-md">Connect the dots, claim your squares. Challenge friends locally or create an online room to duel!</p>
      
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
        <Card className="w-full flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Users size={24} /> Local Multiplayer</CardTitle>
            <CardDescription>Play with friends on the same device.</CardDescription>
          </CardHeader>
          <CardContent className="flex-grow flex items-center">
            <Button size="lg" className="w-full" onClick={() => router.push('/game/local')}>
              Start Local Game
            </Button>
          </CardContent>
        </Card>

        <Card className="w-full flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><LinkIcon size={24}/> Online Multiplayer</CardTitle>
            <CardDescription>Create a private room or join a friend's.</CardDescription>
          </CardHeader>
          <CardContent className="flex-grow flex flex-col gap-4">
            <Button size="lg" variant="secondary" className="w-full" onClick={handleCreateRoom}>
              <Dices className="mr-2" /> Create Room
            </Button>
            <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase">
                <Separator className="flex-1" />
                <span className='md:flex-none'>Or</span>
                <Separator className="flex-1" />
            </div>
            <form onSubmit={handleJoinRoom} className="flex gap-2">
              <Input 
                placeholder="ENTER ROOM CODE" 
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value)}
                className="text-center tracking-widest font-bold"
                aria-label="Room Code"
              />
              <Button type="submit">Join</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
