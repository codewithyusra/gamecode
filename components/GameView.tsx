
import React, { useRef, useEffect, useCallback, useState } from 'react';
import { GameState, Ball, Paddle, Brick, Particle, GameSettings } from '../types';
import * as Constants from '../constants';

interface GameViewProps {
  gameState: GameState;
  setGameState: (state: GameState) => void;
  score: number;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  highScore: number;
  updateHighScore: (score: number) => void;
}

const GameView: React.FC<GameViewProps> = ({ 
  gameState, 
  setGameState, 
  score, 
  setScore, 
  highScore, 
  updateHighScore 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Fix: Added initial value 0 to requestRef to satisfy useRef(initialValue) signature requirements
  const requestRef = useRef<number>(0);
  
  // Game State Refs (to avoid closures in the loop)
  const ballRef = useRef<Ball>({
    pos: { x: 0, y: 0 },
    vel: { x: 0, y: 0 },
    width: Constants.BALL_RADIUS * 2,
    height: Constants.BALL_RADIUS * 2,
    radius: Constants.BALL_RADIUS,
    speed: Constants.INITIAL_BALL_SPEED
  });
  
  const paddleRef = useRef<Paddle>({
    pos: { x: 0, y: 0 },
    width: Constants.PADDLE_WIDTH,
    height: Constants.PADDLE_HEIGHT,
    speed: 8
  });

  const bricksRef = useRef<Brick[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const levelRef = useRef(1);
  const livesRef = useRef(3);
  const scoreRef = useRef(0);
  
  // Controls
  const keys = useRef<{ [key: string]: boolean }>({});

  const initLevel = useCallback((level: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Reset Ball
    ballRef.current.speed = Constants.INITIAL_BALL_SPEED + (level - 1) * Constants.SPEED_INCREMENT;
    ballRef.current.pos = { x: canvas.width / 2, y: canvas.height - 100 };
    ballRef.current.vel = { x: (Math.random() - 0.5) * ballRef.current.speed, y: -ballRef.current.speed };

    // Reset Paddle
    paddleRef.current.pos = { x: (canvas.width - paddleRef.current.width) / 2, y: canvas.height - 40 };

    // Init Bricks
    const newBricks: Brick[] = [];
    const brickWidth = (canvas.width - Constants.BRICK_OFFSET_LEFT * 2 - (Constants.BRICK_COLS - 1) * Constants.BRICK_PADDING) / Constants.BRICK_COLS;
    const brickHeight = 24;

    for (let r = 0; r < Constants.BRICK_ROWS; r++) {
      for (let c = 0; c < Constants.BRICK_COLS; c++) {
        const brickX = c * (brickWidth + Constants.BRICK_PADDING) + Constants.BRICK_OFFSET_LEFT;
        const brickY = r * (brickHeight + Constants.BRICK_PADDING) + Constants.BRICK_OFFSET_TOP;
        newBricks.push({
          pos: { x: brickX, y: brickY },
          width: brickWidth,
          height: brickHeight,
          lives: 1, // Future proof: can have multi-life bricks
          maxLives: 1,
          color: Constants.THEME.bricks[r % Constants.THEME.bricks.length],
          active: true
        });
      }
    }
    bricksRef.current = newBricks;
  }, []);

  const resetGame = useCallback(() => {
    scoreRef.current = 0;
    setScore(0);
    levelRef.current = 1;
    livesRef.current = 3;
    initLevel(1);
    setGameState(GameState.PLAYING);
  }, [initLevel, setGameState, setScore]);

  const createExplosion = (x: number, y: number, color: string) => {
    for (let i = 0; i < 8; i++) {
      particlesRef.current.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        life: 1.0,
        color
      });
    }
  };

  const update = useCallback(() => {
    if (gameState !== GameState.PLAYING) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ball = ballRef.current;
    const paddle = paddleRef.current;
    const bricks = bricksRef.current;

    // Paddle Movement
    if (keys.current['ArrowLeft'] || keys.current['a']) {
      paddle.pos.x = Math.max(0, paddle.pos.x - paddle.speed);
    }
    if (keys.current['ArrowRight'] || keys.current['d']) {
      paddle.pos.x = Math.min(canvas.width - paddle.width, paddle.pos.x + paddle.speed);
    }

    // Ball Movement
    ball.pos.x += ball.vel.x;
    ball.pos.y += ball.vel.y;

    // Wall Collisions
    if (ball.pos.x + ball.radius > canvas.width || ball.pos.x - ball.radius < 0) {
      ball.vel.x = -ball.vel.x;
      createExplosion(ball.pos.x, ball.pos.y, Constants.THEME.accent);
    }
    if (ball.pos.y - ball.radius < 0) {
      ball.vel.y = -ball.vel.y;
      createExplosion(ball.pos.x, ball.pos.y, Constants.THEME.accent);
    }

    // Paddle Collision
    if (
      ball.pos.y + ball.radius > paddle.pos.y &&
      ball.pos.y - ball.radius < paddle.pos.y + paddle.height &&
      ball.pos.x > paddle.pos.x &&
      ball.pos.x < paddle.pos.x + paddle.width
    ) {
      // Calculate bounce angle based on where it hit the paddle
      const hitPos = (ball.pos.x - (paddle.pos.x + paddle.width / 2)) / (paddle.width / 2);
      const angle = hitPos * (Math.PI / 3); // Max 60 degree bounce
      ball.vel.x = Math.sin(angle) * ball.speed;
      ball.vel.y = -Math.cos(angle) * ball.speed;
      ball.pos.y = paddle.pos.y - ball.radius; // Snap to top
      createExplosion(ball.pos.x, ball.pos.y, Constants.THEME.paddle);
    }

    // Brick Collision
    let activeBricks = 0;
    for (const brick of bricks) {
      if (!brick.active) continue;
      activeBricks++;

      if (
        ball.pos.x + ball.radius > brick.pos.x &&
        ball.pos.x - ball.radius < brick.pos.x + brick.width &&
        ball.pos.y + ball.radius > brick.pos.y &&
        ball.pos.y - ball.radius < brick.pos.y + brick.height
      ) {
        // Simple bounding box collision
        brick.active = false;
        ball.vel.y = -ball.vel.y;
        scoreRef.current += 10;
        setScore(scoreRef.current);
        createExplosion(brick.pos.x + brick.width / 2, brick.pos.y + brick.height / 2, brick.color);
        break; // Only hit one brick per frame
      }
    }

    // Check Win
    if (activeBricks === 0) {
      levelRef.current += 1;
      initLevel(levelRef.current);
    }

    // Bottom Wall (Life Loss)
    if (ball.pos.y + ball.radius > canvas.height) {
      livesRef.current -= 1;
      if (livesRef.current <= 0) {
        setGameState(GameState.GAME_OVER);
        updateHighScore(scoreRef.current);
      } else {
        // Reset ball position
        ball.pos = { x: canvas.width / 2, y: canvas.height - 100 };
        ball.vel = { x: (Math.random() - 0.5) * ball.speed, y: -ball.speed };
      }
    }

    // Update Particles
    particlesRef.current = particlesRef.current.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.02;
      return p.life > 0;
    });

  }, [gameState, setGameState, setScore, updateHighScore, initLevel]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear Screen
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Bricks
    bricksRef.current.forEach(brick => {
      if (!brick.active) return;
      ctx.fillStyle = brick.color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = brick.color;
      ctx.fillRect(brick.pos.x, brick.pos.y, brick.width, brick.height);
      ctx.shadowBlur = 0;
      // Gloss effect
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(brick.pos.x, brick.pos.y, brick.width, brick.height / 2);
    });

    // Draw Paddle
    ctx.fillStyle = Constants.THEME.paddle;
    ctx.shadowBlur = 15;
    ctx.shadowColor = Constants.THEME.paddle;
    ctx.beginPath();
    ctx.roundRect(paddleRef.current.pos.x, paddleRef.current.pos.y, paddleRef.current.width, paddleRef.current.height, 8);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Draw Ball
    ctx.fillStyle = Constants.THEME.ball;
    ctx.shadowBlur = 20;
    ctx.shadowColor = Constants.THEME.ball;
    ctx.beginPath();
    ctx.arc(ballRef.current.pos.x, ballRef.current.pos.y, ballRef.current.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Draw Particles
    particlesRef.current.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life;
      ctx.fillRect(p.x, p.y, 3, 3);
    });
    ctx.globalAlpha = 1.0;

    // Draw HUD (On Canvas for efficiency)
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px Inter';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE: ${scoreRef.current}`, 20, 30);
    ctx.textAlign = 'center';
    ctx.fillText(`LEVEL: ${levelRef.current}`, canvas.width / 2, 30);
    ctx.textAlign = 'right';
    ctx.fillText(`LIVES: ${'❤'.repeat(livesRef.current)}`, canvas.width - 20, 30);

    if (gameState === GameState.PLAYING) {
      update();
    }

    requestRef.current = requestAnimationFrame(draw);
  }, [gameState, update]);

  // Handle Resize
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = Math.min(window.innerWidth - 40, 900);
      canvas.height = Math.min(window.innerHeight - 100, 700);
      initLevel(levelRef.current);
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => window.removeEventListener('resize', handleResize);
  }, [initLevel]);

  // Handle Input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keys.current[e.key] = true;
      if (e.key === 'Escape') {
        if (gameState === GameState.PLAYING) setGameState(GameState.PAUSED);
        else if (gameState === GameState.PAUSED) setGameState(GameState.PLAYING);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keys.current[e.key] = false;
    };
    const handleMouseMove = (e: MouseEvent) => {
      if (gameState !== GameState.PLAYING) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const root = document.documentElement;
      const mouseX = e.clientX - rect.left - root.scrollLeft;
      paddleRef.current.pos.x = Math.max(0, Math.min(canvas.width - paddleRef.current.width, mouseX - paddleRef.current.width / 2));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [gameState, setGameState]);

  // Animation Loop Start
  useEffect(() => {
    requestRef.current = requestAnimationFrame(draw);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [draw]);

  return (
    <div className="relative group rounded-xl overflow-hidden border-4 border-slate-800 shadow-2xl shadow-cyan-500/10 bg-slate-900/50 backdrop-blur-sm transition-all duration-700">
      <canvas ref={canvasRef} className="rounded-lg cursor-none" />

      {/* Menu Overlays */}
      {gameState === GameState.MENU && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="text-center p-8 border border-cyan-500/30 rounded-2xl bg-slate-900/40">
            <h2 className="text-5xl font-black text-white mb-2 tracking-tighter">NEON BREAKOUT</h2>
            <p className="text-cyan-400 font-mono mb-8 uppercase tracking-widest text-sm">Precision Engineering Edition</p>
            <div className="space-y-4">
              <button 
                onClick={resetGame}
                className="w-full py-4 px-12 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg shadow-lg shadow-cyan-500/30 transition-all hover:scale-105 active:scale-95"
              >
                START GAME
              </button>
              <div className="text-slate-400 text-xs mt-4">
                [A/D] or [ARROWS] to move<br/>
                [ESC] to pause
              </div>
            </div>
            {highScore > 0 && (
              <div className="mt-8 pt-6 border-t border-slate-800">
                <span className="text-slate-500 text-xs uppercase tracking-widest">Global High Score</span>
                <div className="text-2xl font-black text-white tabular-nums">{highScore}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {gameState === GameState.PAUSED && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/60 backdrop-blur-sm">
          <h2 className="text-6xl font-black text-white mb-8 tracking-tighter italic">PAUSED</h2>
          <button 
            onClick={() => setGameState(GameState.PLAYING)}
            className="py-4 px-12 bg-white text-slate-950 font-bold rounded-lg hover:bg-slate-200 transition-all"
          >
            RESUME
          </button>
        </div>
      )}

      {gameState === GameState.GAME_OVER && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-red-950/80 backdrop-blur-md">
          <div className="text-center scale-up-center">
            <h2 className="text-6xl font-black text-red-500 mb-2 tracking-tighter italic">SYSTEM FAILURE</h2>
            <div className="text-white text-2xl font-bold mb-8 uppercase">Score: {score}</div>
            <button 
              onClick={resetGame}
              className="py-4 px-12 bg-white text-slate-950 font-bold rounded-lg hover:bg-slate-200 transition-all"
            >
              REBOOT SYSTEM
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GameView;
