'use client';

import type { Player, Lines, Squares, LineId } from '@/lib/types';
import { useState } from 'react';
import { cn } from '@/lib/utils';

type SquareId = `sq-${number}-${number}`;

interface GameBoardProps {
  gridSize: number;
  players: Player[];
  lines: Map<LineId, Player['id']>;
  squares: Map<SquareId, Player['id']>;
  currentPlayer: Player;
  onLineClick: (lineId: LineId) => void;
  disabled?: boolean;
}

const CELL_SIZE = 50;
const DOT_RADIUS = 5;

export function GameBoard({ gridSize, players, lines, squares, currentPlayer, onLineClick, disabled = false }: GameBoardProps) {
  const [hoveredLine, setHoveredLine] = useState<LineId | null>(null);

  const boardSize = gridSize * CELL_SIZE;
  const playerColorMap = new Map(players.map(p => [p.id, p.color]));

  const renderDots = () => {
    const dots = [];
    for (let r = 0; r <= gridSize; r++) {
      for (let c = 0; c <= gridSize; c++) {
        dots.push(
          <circle
            key={`dot-${r}-${c}`}
            cx={c * CELL_SIZE}
            cy={r * CELL_SIZE}
            r={DOT_RADIUS}
            className="fill-muted-foreground/50"
          />
        );
      }
    }
    return dots;
  };

  const renderLines = () => {
    const drawnLines = [];
    for (const [lineId, playerId] of lines.entries()) {
      const [type, rStr, cStr] = lineId.split('-');
      const r = parseInt(rStr);
      const c = parseInt(cStr);
      const color = playerColorMap.get(playerId) || '#000';
      drawnLines.push(
        <line
          key={lineId}
          x1={c * CELL_SIZE}
          y1={r * CELL_SIZE}
          x2={(type === 'h' ? (c + 1) : c) * CELL_SIZE}
          y2={(type === 'v' ? (r + 1) : r) * CELL_SIZE}
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          className="pointer-events-none"
        />
      );
    }
    return drawnLines;
  };

  const renderSquares = () => {
    const filledSquares = [];
    for (const [squareId, playerId] of squares.entries()) {
      const [, rStr, cStr] = squareId.split('-');
      const r = parseInt(rStr);
      const c = parseInt(cStr);
      const color = playerColorMap.get(playerId) || '#000';
      filledSquares.push(
        <rect
          key={squareId}
          x={c * CELL_SIZE + 2}
          y={r * CELL_SIZE + 2}
          width={CELL_SIZE - 4}
          height={CELL_SIZE - 4}
          fill={color}
          className="opacity-40 animate-in fade-in zoom-in-50 duration-500 pointer-events-none"
        />
      );
    }
    return filledSquares;
  };

  const renderHoverLine = () => {
    if (!hoveredLine || lines.has(hoveredLine) || disabled) return null;
    
    const [type, rStr, cStr] = hoveredLine.split('-');
    const r = parseInt(rStr);
    const c = parseInt(cStr);

    return (
        <line
            key="hover-line"
            x1={c * CELL_SIZE}
            y1={r * CELL_SIZE}
            x2={(type === 'h' ? (c + 1) : c) * CELL_SIZE}
            y2={(type === 'v' ? (r + 1) : r) * CELL_SIZE}
            stroke={currentPlayer.color}
            strokeWidth="4"
            strokeLinecap="round"
            className="opacity-50 pointer-events-none"
        />
    )
  }

  const renderClickableAreas = () => {
    if (disabled) return null;

    const areas = [];
    // Horizontal
    for (let r = 0; r <= gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        const lineId: LineId = `h-${r}-${c}`;
        if (lines.has(lineId)) continue;
        areas.push(
          <rect
            key={lineId}
            x={c * CELL_SIZE}
            y={r * CELL_SIZE - 5}
            width={CELL_SIZE}
            height={10}
            className="fill-transparent cursor-pointer"
            onClick={() => onLineClick(lineId)}
            onMouseEnter={() => setHoveredLine(lineId)}
            onMouseLeave={() => setHoveredLine(null)}
          />
        );
      }
    }
    // Vertical
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c <= gridSize; c++) {
        const lineId: LineId = `v-${r}-${c}`;
        if (lines.has(lineId)) continue;
        areas.push(
          <rect
            key={lineId}
            x={c * CELL_SIZE - 5}
            y={r * CELL_SIZE}
            width={10}
            height={CELL_SIZE}
            className="fill-transparent cursor-pointer"
            onClick={() => onLineClick(lineId)}
            onMouseEnter={() => setHoveredLine(lineId)}
            onMouseLeave={() => setHoveredLine(null)}
          />
        );
      }
    }
    return areas;
  };
  
  return (
    <div className={cn(
        "w-full h-full flex items-center justify-center p-4 bg-card rounded-xl shadow-lg aspect-square max-w-full lg:max-w-[calc(100vh-10rem)]",
        disabled && "cursor-not-allowed opacity-70"
    )}>
        <svg width="100%" height="100%" viewBox={`-10 -10 ${boardSize + 20} ${boardSize + 20}`}>
            {renderSquares()}
            {renderLines()}
            {renderHoverLine()}
            {renderDots()}
            {renderClickableAreas()}
        </svg>
    </div>
  );
}

    