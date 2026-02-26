/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Bomb, Flag, RotateCcw, Timer, Trophy, AlertTriangle, Cpu, Activity, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';

type CellValue = number | 'mine';
type CellState = {
  value: CellValue;
  isRevealed: boolean;
  isFlagged: boolean;
};

type Difficulty = 'easy' | 'medium' | 'hard';

const DIFFICULTIES: Record<Difficulty, { rows: number; cols: number; mines: number }> = {
  easy: { rows: 9, cols: 9, mines: 10 },
  medium: { rows: 16, cols: 16, mines: 40 },
  hard: { rows: 16, cols: 30, mines: 99 },
};

export default function App() {
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [board, setBoard] = useState<CellState[][]>([]);
  const [gameState, setGameState] = useState<'playing' | 'won' | 'lost' | 'idle'>('idle');
  const [minesLeft, setMinesLeft] = useState(DIFFICULTIES.easy.mines);
  const [time, setTime] = useState(0);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const initBoard = useCallback((diff: Difficulty) => {
    const { rows, cols, mines } = DIFFICULTIES[diff];
    const newBoard: CellState[][] = Array(rows).fill(null).map(() =>
      Array(cols).fill(null).map(() => ({
        value: 0,
        isRevealed: false,
        isFlagged: false,
      }))
    );

    let minesPlaced = 0;
    while (minesPlaced < mines) {
      const r = Math.floor(Math.random() * rows);
      const c = Math.floor(Math.random() * cols);
      if (newBoard[r][c].value !== 'mine') {
        newBoard[r][c].value = 'mine';
        minesPlaced++;
      }
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (newBoard[r][c].value === 'mine') continue;
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && newBoard[nr][nc].value === 'mine') {
              count++;
            }
          }
        }
        newBoard[r][c].value = count;
      }
    }

    setBoard(newBoard);
    setGameState('idle');
    setMinesLeft(mines);
    setTime(0);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);

  useEffect(() => {
    initBoard(difficulty);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [difficulty, initBoard]);

  const startTimer = () => {
    if (timerRef.current) return;
    timerRef.current = setInterval(() => {
      setTime((prev) => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const revealCell = (r: number, c: number) => {
    if (gameState === 'won' || gameState === 'lost' || board[r][c].isRevealed || board[r][c].isFlagged) return;

    if (gameState === 'idle') {
      setGameState('playing');
      startTimer();
    }

    const newBoard = [...board.map(row => [...row])];
    
    const reveal = (row: number, col: number) => {
      if (row < 0 || row >= newBoard.length || col < 0 || col >= newBoard[0].length || newBoard[row][col].isRevealed || newBoard[row][col].isFlagged) return;
      
      newBoard[row][col].isRevealed = true;
      
      if (newBoard[row][col].value === 0) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            reveal(row + dr, col + dc);
          }
        }
      }
    };

    if (newBoard[r][c].value === 'mine') {
      newBoard.forEach(row => row.forEach(cell => {
        if (cell.value === 'mine') cell.isRevealed = true;
      }));
      setBoard(newBoard);
      setGameState('lost');
      stopTimer();
      return;
    }

    reveal(r, c);
    setBoard(newBoard);

    const { rows, cols, mines } = DIFFICULTIES[difficulty];
    let revealedCount = 0;
    newBoard.forEach(row => row.forEach(cell => {
      if (cell.isRevealed) revealedCount++;
    }));

    if (revealedCount === rows * cols - mines) {
      setGameState('won');
      stopTimer();
      confetti({
        particleCount: 100,
        spread: 50,
        origin: { y: 0.6 },
        colors: ['#000000', '#666666', '#999999']
      });
    }
  };

  const toggleFlag = (e: React.MouseEvent, r: number, c: number) => {
    e.preventDefault();
    if (gameState === 'won' || gameState === 'lost' || board[r][c].isRevealed) return;

    const newBoard = [...board.map(row => [...row])];
    const isFlagged = !newBoard[r][c].isFlagged;
    newBoard[r][c].isFlagged = isFlagged;
    setBoard(newBoard);
    setMinesLeft(prev => isFlagged ? prev - 1 : prev + 1);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans p-6 md:p-12 flex flex-col items-center justify-center selection:bg-black selection:text-white">
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-20">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-gradient-to-br from-gray-200 to-transparent blur-3xl" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-gradient-to-tl from-gray-300 to-transparent blur-3xl" />
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative z-10 w-full max-w-5xl flex flex-col items-center"
      >
        {/* Integrated Tower Structure */}
        <div className="w-full frosted-glass tower-shadow rounded-[40px] overflow-hidden flex flex-col md:flex-row border border-white/40">
          
          {/* Sidebar / Info Panel */}
          <div className="w-full md:w-72 bg-white/40 border-b md:border-b-0 md:border-r border-black/5 p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center">
                  <Cpu size={20} className="text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-bold tracking-tight leading-none">AGENT</h1>
                  <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest mt-1">Architecture v2.5</p>
                </div>
              </div>

              <div className="space-y-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">Status</label>
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${gameState === 'playing' ? 'bg-black animate-pulse' : 'bg-gray-300'}`} />
                    <span className="text-sm font-medium uppercase tracking-wider">{gameState}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">Anomalies</label>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-mono font-light tracking-tighter">{String(Math.max(0, minesLeft)).padStart(2, '0')}</span>
                    <ShieldAlert size={14} className="text-gray-400" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">Uptime</label>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-mono font-light tracking-tighter">{String(time).padStart(3, '0')}</span>
                    <Activity size={14} className="text-gray-400" />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-12 space-y-4">
              <div className="flex flex-col gap-2">
                {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={`px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all text-left border ${
                      difficulty === d 
                      ? 'bg-black text-white border-black' 
                      : 'bg-transparent text-gray-500 hover:bg-black/5 border-transparent'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              
              <button 
                onClick={() => initBoard(difficulty)}
                className="w-full flex items-center justify-center gap-2 py-3 bg-white/80 hover:bg-white rounded-2xl text-[10px] font-bold uppercase tracking-widest border border-black/5 transition-all active:scale-95"
              >
                <RotateCcw size={14} />
                Reset System
              </button>
            </div>
          </div>

          {/* Main Board Area */}
          <div className="flex-1 p-8 md:p-12 flex items-center justify-center bg-white/20 min-h-[400px]">
            <div className="relative">
              <div 
                className="grid gap-1.5 p-2"
                style={{ 
                  gridTemplateColumns: `repeat(${DIFFICULTIES[difficulty].cols}, minmax(0, 1fr))`,
                }}
              >
                {board.map((row, r) => (
                  row.map((cell, c) => (
                    <motion.button
                      key={`${r}-${c}`}
                      initial={false}
                      whileHover={{ scale: cell.isRevealed ? 1 : 1.08 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => revealCell(r, c)}
                      onContextMenu={(e) => toggleFlag(e, r, c)}
                      className={`
                        w-7 h-7 md:w-9 md:h-9 rounded-md flex items-center justify-center transition-all duration-200
                        ${cell.isRevealed 
                          ? 'bg-black/[0.03] shadow-inner' 
                          : 'bg-white shadow-[0_4px_12px_-2px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_20px_-4px_rgba(0,0,0,0.12)] border border-white'
                        }
                      `}
                    >
                      {cell.isRevealed ? (
                        cell.value === 'mine' ? (
                          <Bomb size={14} className="text-black" />
                        ) : (
                          cell.value > 0 && (
                            <span className="text-xs font-mono font-bold text-black/60">{cell.value}</span>
                          )
                        )
                      ) : (
                        cell.isFlagged && <Flag size={12} className="text-black fill-black/10" />
                      )}
                    </motion.button>
                  ))
                ))}
              </div>

              {/* Status Overlays */}
              <AnimatePresence>
                {(gameState === 'won' || gameState === 'lost') && (
                  <motion.div 
                    initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
                    animate={{ opacity: 1, backdropFilter: 'blur(8px)' }}
                    exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
                    className="absolute inset-0 z-20 flex items-center justify-center bg-white/10 rounded-2xl"
                  >
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white p-10 rounded-[32px] shadow-2xl border border-black/5 flex flex-col items-center text-center max-w-xs"
                    >
                      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 ${gameState === 'won' ? 'bg-black text-white' : 'bg-gray-100 text-black'}`}>
                        {gameState === 'won' ? <Trophy size={32} /> : <AlertTriangle size={32} />}
                      </div>
                      <h2 className="text-xl font-bold tracking-tight mb-2 uppercase">
                        {gameState === 'won' ? 'System Optimized' : 'Critical Failure'}
                      </h2>
                      <p className="text-gray-400 text-[11px] font-medium uppercase tracking-widest mb-8">
                        {gameState === 'won' ? `Efficiency: ${time}s` : 'Memory Corruption Detected'}
                      </p>
                      <button 
                        onClick={() => initBoard(difficulty)}
                        className="w-full py-4 bg-black text-white rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-gray-900 transition-all active:scale-95"
                      >
                        Reboot Agent
                      </button>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Footer Micro-details */}
        <div className="mt-12 flex items-center gap-8 opacity-30">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold uppercase tracking-[0.3em]">Neural Link</span>
            <div className="w-12 h-[1px] bg-black" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold uppercase tracking-[0.3em]">Active Sync</span>
            <div className="w-12 h-[1px] bg-black" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold uppercase tracking-[0.3em]">Core v2.5</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
