
'use client';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import type { GameSettings, LineId, Player, GameState, Game } from '@/lib/types';
import { GameSetup } from '@/components/game/GameSetup';
import { GameBoard } from '@/components/game/GameBoard';
import { Scoreboard } from '@/components/game/Scoreboard';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { ArrowLeft, Copy, Trophy, Home } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { getGame as apiGetGame, createGame as apiCreateGame, mergeGame as apiMergeGame, joinGame as apiJoinGame } from '@/lib/api';
import { Loader2 } from 'lucide-react';

export default function GamePage() {
    const router = useRouter();
    const params = useParams();
    const gameId = params.gameId as string;
    const isOnline = gameId !== 'local';
    const { toast } = useToast();

    const [game, setGame] = useState<Game | null>(null);
    const [localPlayerId, setLocalPlayerId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [gameNotFound, setGameNotFound] = useState(false);
    const [inviteLink, setInviteLink] = useState('');
    const [lastSeenTs, setLastSeenTs] = useState<number>(0);

    // Derived state and memoized values
    const settings = game?.settings;
    const gameState = game?.gameState;
    const scores = game?.scores ?? {};
    const currentPlayerIndex = game?.currentPlayerIndex ?? 0;
    const currentPlayer = useMemo(() => settings?.players[currentPlayerIndex], [settings, currentPlayerIndex]);
    const isMyTurn = isOnline ? currentPlayer?.id === localPlayerId : true;
    const isCreatorPlayer = useMemo(() => settings?.players[0]?.id === localPlayerId, [settings, localPlayerId]);

    const winners = useMemo(() => {
        if (gameState !== 'finished' || !settings) return [];
        let maxScore = -1;
        for (const playerId in scores) {
            if (scores[playerId] > maxScore) maxScore = scores[playerId];
        }
        if (maxScore <= 0) return [];
        return settings.players.filter(p => scores[p.id] === maxScore);
    }, [gameState, scores, settings]);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            setInviteLink(window.location.href);
            const storedPlayerId = sessionStorage.getItem(`dotx-player-${gameId}`);
            if (storedPlayerId) {
                setLocalPlayerId(storedPlayerId);
            }
        }
    }, [gameId]);

    // Session cleanup on unmount
    useEffect(() => {
        const handleBeforeUnload = () => {
            // Don't clear session storage on page refresh, only on navigation away
        };

        const handlePopState = () => {
            // Only clear session if navigating away from this game
            if (!window.location.pathname.includes(`/game/${gameId}`)) {
                sessionStorage.removeItem(`dotx-player-${gameId}`);
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        window.addEventListener('popstate', handlePopState);

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
            window.removeEventListener('popstate', handlePopState);
        };
    }, [gameId]);
    
    useEffect(() => {
        let intervalId: ReturnType<typeof setInterval> | null = null;
        const startPolling = async () => {
            if (!isOnline) {
                setIsLoading(false);
                return;
            }
            const tick = async () => {
                try {
                    const data = await apiGetGame(gameId);
                    setIsLoading(false);
                    if (!data) {
                        setGame(null);
                        setGameNotFound(true);
                        return;
                    }
                    setGameNotFound(false);
                    setGame(data);
                    if (data.lastUpdated && data.lastUpdated !== lastSeenTs) {
                        setLastSeenTs(data.lastUpdated);
                    }

                    const storedPlayerId = sessionStorage.getItem(`dotx-player-${gameId}`);
                    if (storedPlayerId && data.settings.players.some(p => p.id === storedPlayerId)) {
                        setLocalPlayerId(storedPlayerId);
                        return;
                    }
                    if (storedPlayerId && !data.settings.players.some(p => p.id === storedPlayerId)) {
                        sessionStorage.removeItem(`dotx-player-${gameId}`);
                        setLocalPlayerId(null);
                    }
                    if (data.gameState === 'setup' && data.settings.players.some(p => !p.id) && !storedPlayerId) {
                        // benign fire-and-forget; race handled server-side
                        void joinGame();
                    }
                } catch (err) {
                    console.error(err);
                    setIsLoading(false);
                    setGameNotFound(true);
                }
            };
            // Run immediately, then poll
            await tick();
            intervalId = setInterval(tick, 1500);
        };
        startPolling();
        return () => {
            if (intervalId) clearInterval(intervalId);
        };
    }, [isOnline, gameId, lastSeenTs]);


    const joinGame = useCallback(async () => {
        try {
            const storedPlayerId = sessionStorage.getItem(`dotx-player-${gameId}`);
            if (storedPlayerId) return;
            const result = await apiJoinGame(gameId);
            if (result && result.newPlayerId) {
                sessionStorage.setItem(`dotx-player-${gameId}`, result.newPlayerId);
                setLocalPlayerId(result.newPlayerId);
                toast({ title: "You've joined the game!" });
            }
        } catch (error) {
            console.error("Failed to join game:", error);
            toast({ title: "Error", description: "Could not join the game.", variant: "destructive" });
        }
    }, [gameId, toast]);
    
    const updateGame = useCallback(async (data: Partial<Game>) => {
        if (!isOnline) return;
        try {
            await apiMergeGame(gameId, data);
        } catch (e) {
            console.error(e);
        }
    }, [isOnline, gameId]);
    
    const handleGameStart = async (newSettings: GameSettings) => {
        setIsLoading(true);
        if (isOnline && gameId) {
            const creatorId = `p${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
            const initialPlayers = newSettings.players.map((p, i) => ({
                ...p, 
                id: i === 0 ? creatorId : '',
                name: p.name || `Player ${i + 1}`,
                isOnline: i === 0
            }));

            // Only create scores for players that have IDs (the creator)
            const scores = Object.fromEntries(
                initialPlayers
                    .filter(p => p.id)
                    .map(p => [p.id, 0])
            );
            
            const initialGame: Game = {
                settings: {...newSettings, players: initialPlayers as Player[]},
                lines: {},
                squares: {},
                scores,
                currentPlayerIndex: 0,
                gameState: 'setup',
                lastUpdated: Date.now()
            };
            
            try {
                await apiCreateGame(gameId, initialGame);
                sessionStorage.setItem(`dotx-player-${gameId}`, creatorId);
                setLocalPlayerId(creatorId);
                // Optimistically set state so UI doesn't flash "not found" until next poll
                setGame(initialGame);
                setGameNotFound(false);
                toast({ title: "Room created!", description: "Share the room code with your friends." });
            } catch (error) {
                console.error("Failed to create game:", error);
                toast({ title: "Error", description: "Could not create the online game.", variant: "destructive" });
            } finally {
                setIsLoading(false);
            }

        } else { // Local game
             const localPlayers = newSettings.players.map((p, i) => ({...p, id: `p${i}`, name: p.name || `Player ${i + 1}`, isOnline: false}));
             const scores = Object.fromEntries(localPlayers.map(p => [p.id, 0]));

             const initialGame: Game = {
                settings: {...newSettings, players: localPlayers},
                lines: {},
                squares: {},
                scores: scores,
                currentPlayerIndex: 0,
                gameState: 'playing',
                lastUpdated: Date.now()
             };
             setGame(initialGame);
             setIsLoading(false);
        }
    };

    const handleLineClick = useCallback((lineId: LineId) => {
        if (!game || !settings || !currentPlayer || !isMyTurn) return;

        let newLines: Record<LineId, string> = { ...(game.lines || {}), [lineId]: currentPlayer.id };
        
        const { gridSize, players } = settings;
        let newSquaresCount = 0;
        let newSquares: Record<`sq-${number}-${number}`, string> = { ...(game.squares || {}) };

        const [type, rStr, cStr] = lineId.split('-');
        const r = parseInt(rStr);
        const c = parseInt(cStr);

        if (type === 'h') {
            if (r > 0 && newLines[`h-${r - 1}-${c}` as LineId] && newLines[`v-${r - 1}-${c}` as LineId] && newLines[`v-${r - 1}-${c + 1}` as LineId]) {
                newSquaresCount++; newSquares[`sq-${r - 1}-${c}` as `sq-${number}-${number}`] = currentPlayer.id;
            }
            if (r < gridSize && newLines[`h-${r + 1}-${c}` as LineId] && newLines[`v-${r}-${c}` as LineId] && newLines[`v-${r}-${c + 1}` as LineId]) {
                newSquaresCount++; newSquares[`sq-${r}-${c}` as `sq-${number}-${number}`] = currentPlayer.id;
            }
        } else { // type === 'v'
             if (c > 0 && newLines[`v-${r}-${c - 1}` as LineId] && newLines[`h-${r}-${c - 1}` as LineId] && newLines[`h-${r + 1}-${c - 1}` as LineId]) {
                newSquaresCount++; newSquares[`sq-${r}-${c - 1}` as `sq-${number}-${number}`] = currentPlayer.id;
            }
            if (c < gridSize && newLines[`v-${r}-${c + 1}` as LineId] && newLines[`h-${r}-${c}` as LineId] && newLines[`h-${r + 1}-${c}` as LineId]) {
                newSquaresCount++; newSquares[`sq-${r}-${c}` as `sq-${number}-${number}`] = currentPlayer.id;
            }
        }
        
        let newCurrentPlayerIndex = game.currentPlayerIndex;
        let newScores = { ...game.scores };

        if (newSquaresCount > 0) {
            newScores = {...newScores, [currentPlayer.id]: (newScores[currentPlayer.id] || 0) + newSquaresCount};
        } else {
            newCurrentPlayerIndex = (game.currentPlayerIndex + 1) % players.length;
        }
        
        const totalPossibleSquares = gridSize * gridSize;
        const isFinished = Object.keys(newSquares).length === totalPossibleSquares;

        const updatedGameData: Partial<Game> = {
            lines: newLines,
            squares: newSquares,
            scores: newScores,
            currentPlayerIndex: newCurrentPlayerIndex,
            lastUpdated: Date.now(),
            gameState: isFinished ? 'finished' : game.gameState,
        };
        
        if (isOnline) {
            updateGame(updatedGameData);
        } else {
            setGame(prev => ({...prev!, ...updatedGameData} as Game));
        }

    }, [game, settings, currentPlayer, isMyTurn, isOnline, updateGame]);
    
    const startGameFromSetup = () => {
        if (!isOnline || !game || !isCreatorPlayer) return;

        const allPlayersJoined = game.settings.players.every(p => p.id);
        if (allPlayersJoined) {
            // Create scores for all players who have joined
            const scores = Object.fromEntries(
                game.settings.players
                    .filter(p => p.id)
                    .map(p => [p.id, 0])
            );
            updateGame({ 
                gameState: 'playing', 
                scores, 
                currentPlayerIndex: 0, 
                lastUpdated: Date.now() 
            });
            toast({ title: "Game started!", description: "Let the duel begin!" });
        } else {
            toast({
                title: "Waiting for players",
                description: "Cannot start the game until all players have joined.",
                variant: "destructive"
            })
        }
    };

    const resetGame = () => {
        if (isOnline && game) {
             const scores = Object.fromEntries(game.settings.players.map(p => [p.id, 0]));
             updateGame({
                 lines: {},
                 squares: {},
                 scores: scores,
                 currentPlayerIndex: 0,
                 gameState: 'playing',
                 lastUpdated: Date.now()
             });
        } else if (game?.settings) {
            const localPlayers = game.settings.players.map((p, i) => ({...p, id: `p${i}`}));
            const newScores = Object.fromEntries(localPlayers.map(p => [p.id, 0]));
            setGame(prev => ({
                ...prev!,
                lines: {},
                squares: {},
                scores: newScores,
                currentPlayerIndex: 0,
                gameState: 'playing',
                lastUpdated: Date.now()
            } as Game));
        }
    }

    const copyInviteLink = () => {
        if(inviteLink) {
            navigator.clipboard.writeText(inviteLink);
            toast({ title: "Copied to clipboard!", description: "Invite link is ready to be shared." });
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">Loading Game...</p>
            </div>
        );
    }
    
    if (!game) {
        return (
             <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
                <Button variant="ghost" className="absolute top-4 left-4" onClick={() => router.push('/')}><ArrowLeft className="mr-2" /> Back to Home</Button>
                {gameNotFound && isOnline && <p className="mb-4 text-destructive">Game not found. You can create a new one from the lobby.</p>}
                <GameSetup onGameStart={handleGameStart} isOnline={isOnline} />
            </div>
        )
    }

    if (gameState === 'setup') {
        return (
            <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 space-y-8">
                <Button variant="ghost" className="absolute top-4 left-4" onClick={() => router.push('/')}><ArrowLeft className="mr-2" /> Back to Home</Button>
                 <Card className="w-full max-w-md">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Online Room</CardTitle>
                        <Button variant="outline" size="sm" onClick={copyInviteLink}><Copy className="mr-2 h-4 w-4" /> Copy Link</Button>
                    </CardHeader>
                    <CardContent>
                       <p className="text-sm text-muted-foreground">Share this room code with your friends to join:</p>
                       <p className="text-2xl font-bold tracking-widest text-primary">{gameId}</p>
                    </CardContent>
                </Card>
                
                <Card className="w-full max-w-md text-center">
                    <CardHeader><CardTitle>Waiting for players...</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                         <div className='flex justify-center'>
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                        <p className="text-muted-foreground">The game will begin once all players have joined.</p>
                        <div className="flex flex-wrap justify-center gap-2">
                            {settings?.players.map((p, i) => (
                                <div key={i} className={`flex items-center gap-2 p-2 rounded-md ${p.id ? 'bg-green-500/20 text-green-300' : 'bg-muted/50'}`}>
                                   <span className="h-2 w-2 rounded-full" style={{backgroundColor: p.color}}></span>
                                   <span>{p.name} {p.id ? `(Online)` : '(Waiting)'}</span>
                                </div>
                            ))}
                        </div>
                        { isCreatorPlayer && 
                            <Button onClick={startGameFromSetup} disabled={!settings?.players.every(p => p.id)}>Start Game</Button>
                        }
                    </CardContent>
                </Card>
            </div>
        );
    }
    
    if (!settings) {
         return (
             <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">Initializing Game...</p>
            </div>
         )
    }
    
    return (
        <main className="min-h-screen p-4 md:p-8 flex flex-col lg:flex-row gap-8 items-start justify-center">
            <div className="w-full lg:w-80 lg:flex-shrink-0 flex flex-col gap-4">
                 <div className="flex items-center gap-4">
                    <Button variant="outline" onClick={() => router.push('/')}><Home className="h-4 w-4" /></Button>
                    <h1 className="text-3xl font-bold text-primary font-headline">dotx</h1>
                 </div>
                 {currentPlayer && <Scoreboard players={settings.players} scores={scores} currentPlayerId={currentPlayer.id} />}
                 {isOnline && (
                    <Card>
                        <CardHeader className='p-4'><CardTitle className='text-base'>Invite Link</CardTitle></CardHeader>
                        <CardContent className='p-4 pt-0'>
                            <div className='flex gap-2'>
                                <Input value={inviteLink} readOnly className="font-mono" />
                                <Button variant="secondary" onClick={copyInviteLink}><Copy size={16} /></Button>
                            </div>
                        </CardContent>
                    </Card>
                 )}
            </div>
            <div className="flex-grow flex items-center justify-center w-full">
                 <GameBoard
                    gridSize={settings.gridSize}
                    players={settings.players}
                    lines={new Map(Object.entries(game.lines || {}) as [LineId, string][])}
                    squares={new Map(Object.entries(game.squares || {}) as [`sq-${number}-${number}`, string][])}
                    currentPlayer={currentPlayer!}
                    onLineClick={handleLineClick}
                    disabled={!isMyTurn}
                />
            </div>
            <Dialog open={gameState === 'finished'}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-2xl"><Trophy className="text-amber-400" /> Game Over!</DialogTitle>
                        <DialogDescription>
                            {winners.length > 1 ? "It's a tie!" : winners.length === 1 ? `${winners[0].name} wins!` : "No one scored!"}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                       <h3 className="font-semibold mb-2">Final Scores:</h3>
                       {currentPlayer && <Scoreboard players={settings.players} scores={scores} currentPlayerId={""} />}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => router.push('/')}>Back to Lobby</Button>
                        <Button onClick={resetGame}>Play Again</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </main>
    );
}
