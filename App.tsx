
import React, { useState, useEffect, useCallback } from 'react';
import GameView from './components/GameView';
import { GameState } from './types';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('neon_breakout_highscore');
    return saved ? parseInt(saved) : 0;
  });

  const updateHighScore = useCallback((newScore: number) => {
    if (newScore > highScore) {
      setHighScore(newScore);
      localStorage.setItem('neon_breakout_highscore', newScore.toString());
    }
  }, [highScore]);

  return (
    <div className="relative w-screen h-screen bg-slate-950 flex flex-col items-center justify-center overflow-hidden">
      {/* Title Background Layer (Fixed) */}
      <div className="absolute top-8 text-center select-none pointer-events-none z-0">
        <h1 className="text-6xl font-black text-slate-800/20 tracking-tighter italic">NEON BREAKOUT</h1>
      </div>

      {/* Main Game Component */}
      <GameView 
        gameState={gameState} 
        setGameState={setGameState} 
        score={score}
        setScore={setScore}
        highScore={highScore}
        updateHighScore={updateHighScore}
      />

      {/* Footer Info */}
      <div className="absolute bottom-4 text-slate-500 text-xs font-medium uppercase tracking-widest">
        Elite Build v1.0 • Built with Canvas & React
      </div>
    </div>
  );
};

export default App;
