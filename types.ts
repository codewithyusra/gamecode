
export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
  LEVEL_COMPLETE = 'LEVEL_COMPLETE'
}

export interface Point {
  x: number;
  y: number;
}

export interface Entity {
  pos: Point;
  width: number;
  height: number;
}

export interface Ball extends Entity {
  radius: number;
  vel: Point;
  speed: number;
}

export interface Paddle extends Entity {
  speed: number;
}

export interface Brick extends Entity {
  lives: number;
  maxLives: number;
  color: string;
  active: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export interface GameSettings {
  level: number;
  score: number;
  lives: number;
  highScore: number;
}
