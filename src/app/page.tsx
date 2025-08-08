import { GameLobby } from '@/components/game/GameLobby';

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
      <GameLobby />
    </div>
  );
}
