"use client";
import React, { useRef, useEffect } from 'react';

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Coin {
  x: number;
  y: number;
  r: number;
  collected: boolean;
}

interface Enemy {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  color: string;
  speed: number;
}

interface PowerUp {
  x: number;
  y: number;
  type: 'speed' | 'jump';
  collected: boolean;
}

class PlatformerGame {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  hero: {
    x: number;
    y: number;
    w: number;
    h: number;
    vx: number;
    vy: number;
    onGround: boolean;
    speed: number;
    jump: number;
    color: string;
    powerUpActive?: boolean;
  };
  keys: { [key: string]: boolean };
  platforms: Platform[];
  coins: Coin[];
  enemies: Enemy[];
  powerUps: PowerUp[];
  score: number;
  lives: number;
  level: number;
  gameOver: boolean;
  levelComplete: boolean;
  audioCtx?: AudioContext;
  musicId?: NodeJS.Timeout;
  musicPlaying: boolean;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false; // Pixel art crispness
    this.width = canvas.width;
    this.height = canvas.height;
    this.hero = { x: 50, y: 500, w: 16, h: 16, vx: 0, vy: 0, onGround: false, speed: 3, jump: -10, color: '#4a90e2' };
    this.keys = {};
    this.platforms = [];
    this.coins = [];
    this.enemies = [];
    this.powerUps = [];
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.gameOver = false;
    this.levelComplete = false;
    this.musicPlaying = false;
    this.setupLevels();
    this.bindEvents();
    this.initAudio();
    this.startMusic();
    this.loop();
  }

  setupLevels() {
    this.platforms = [{ x: 0, y: this.height - 20, w: this.width, h: 20 }]; // Ground
    this.coins = [];
    this.enemies = [];
    this.powerUps = [];

    if (this.level === 1) {
      // Easy: Basic platforms, 4 coins, 1 enemy
      this.platforms.push(
        { x: 100, y: 500, w: 100, h: 10 },
        { x: 250, y: 400, w: 100, h: 10 },
        { x: 400, y: 300, w: 100, h: 10 },
        { x: 600, y: 450, w: 100, h: 10 }
      );
      this.coins = [
        { x: 150, y: 470, r: 8, collected: false },
        { x: 300, y: 370, r: 8, collected: false },
        { x: 450, y: 270, r: 8, collected: false },
        { x: 650, y: 420, r: 8, collected: false }
      ];
      this.enemies = [
        { x: 200, y: this.height - 40, w: 16, h: 16, vx: 1, color: '#e74c3c', speed: 1 }
      ];
    } else if (this.level === 2) {
      // Medium: More gaps/obstacles, 5 coins, 2 enemies, 1 speed power-up
      this.platforms.push(
        { x: 80, y: 500, w: 80, h: 10 },
        { x: 200, y: 450, w: 80, h: 10 },
        { x: 320, y: 400, w: 80, h: 10 },
        { x: 450, y: 350, w: 80, h: 10 },
        { x: 580, y: 500, w: 80, h: 10 },
        { x: 700, y: 400, w: 80, h: 10 }
      );
      this.coins = [
        { x: 120, y: 470, r: 8, collected: false },
        { x: 240, y: 420, r: 8, collected: false },
        { x: 360, y: 370, r: 8, collected: false },
        { x: 490, y: 320, r: 8, collected: false },
        { x: 620, y: 470, r: 8, collected: false },
        { x: 740, y: 370, r: 8, collected: false }
      ];
      this.enemies = [
        { x: 150, y: this.height - 40, w: 16, h: 16, vx: 1.5, color: '#e74c3c', speed: 1.5 },
        { x: 500, y: 480, w: 16, h: 16, vx: -1.5, color: '#e74c3c', speed: 1.5 }
      ];
      this.powerUps = [
        { x: 500, y: 320, type: 'speed', collected: false }
      ];
    } else if (this.level === 3) {
      // Hard: Complex layout, 7 coins, 3 faster enemies, speed + jump power-ups
      this.platforms.push(
        { x: 50, y: 550, w: 60, h: 10 },
        { x: 150, y: 500, w: 60, h: 10 },
        { x: 250, y: 450, w: 60, h: 10 },
        { x: 350, y: 400, w: 60, h: 10 },
        { x: 450, y: 350, w: 60, h: 10 },
        { x: 550, y: 400, w: 60, h: 10 },
        { x: 650, y: 450, w: 60, h: 10 },
        { x: 120, y: 300, w: 100, h: 10 },
        { x: 400, y: 250, w: 100, h: 10 }
      );
      this.coins = [
        { x: 80, y: 520, r: 8, collected: false },
        { x: 180, y: 470, r: 8, collected: false },
        { x: 280, y: 420, r: 8, collected: false },
        { x: 380, y: 370, r: 8, collected: false },
        { x: 480, y: 320, r: 8, collected: false },
        { x: 580, y: 370, r: 8, collected: false },
        { x: 680, y: 420, r: 8, collected: false },
        { x: 170, y: 270, r: 8, collected: false },
        { x: 450, y: 220, r: 8, collected: false }
      ];
      this.enemies = [
        { x: 100, y: this.height - 40, w: 16, h: 16, vx: 2, color: '#e74c3c', speed: 2 },
        { x: 300, y: 430, w: 16, h: 16, vx: -2, color: '#e74c3c', speed: 2 },
        { x: 600, y: 430, w: 16, h: 16, vx: 2, color: '#e74c3c', speed: 2 }
      ];
      this.powerUps = [
        { x: 150, y: 270, type: 'speed', collected: false },
        { x: 450, y: 220, type: 'jump', collected: false }
      ];
    }
  }

  bindEvents() {
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      this.keys[e.key] = true;
      if (e.key === ' ' || e.key === 'Space') {
        e.preventDefault();
        this.jump();
      }
      if (e.key.toLowerCase() === 'r' && this.gameOver) {
        this.restart();
      }
    });
    window.addEventListener('keyup', (e: KeyboardEvent) => {
      this.keys[e.key] = false;
    });
  }

  initAudio() {
    this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }

  playTone(frequency: number, duration: number) {
    if (!this.audioCtx) return;
    const oscillator = this.audioCtx.createOscillator();
    const gainNode = this.audioCtx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(this.audioCtx.destination);
    oscillator.frequency.value = frequency;
    oscillator.type = 'square'; // Chiptune pixel art vibe
    gainNode.gain.setValueAtTime(0.2, this.audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + duration);
    oscillator.start(this.audioCtx.currentTime);
    oscillator.stop(this.audioCtx.currentTime + duration);
  }

  startMusic() {
    if (this.musicPlaying) return;
    this.musicPlaying = true;
    const notes = [262, 294, 330, 349, 392, 440, 494, 523]; // Simple C major scale loop
    let i = 0;
    this.musicId = setInterval(() => {
      if (!this.gameOver && !this.levelComplete) {
        this.playTone(notes[i % notes.length], 0.15);
      } else {
        this.stopMusic();
      }
      i++;
    }, 250);
  }

  stopMusic() {
    if (this.musicId) {
      clearInterval(this.musicId);
      this.musicPlaying = false;
    }
  }

  jump() {
    if (this.hero.onGround) {
      this.hero.vy = this.hero.jump;
      this.hero.onGround = false;
      this.playTone(440, 0.1); // Jump sound
    }
  }

  update() {
    if (this.gameOver || this.levelComplete) return;

    // Hero movement
    this.hero.vx = 0;
    if (this.keys['ArrowLeft'] || this.keys['a'] || this.keys['A']) this.hero.vx = -this.hero.speed;
    if (this.keys['ArrowRight'] || this.keys['d'] || this.keys['D']) this.hero.vx = this.hero.speed;
    this.hero.vy += 0.8; // Gravity
    this.hero.x += this.hero.vx;
    this.hero.y += this.hero.vy;

    // Platform collisions (pixel-perfect bounding box)
    this.hero.onGround = false;
    for (const plat of this.platforms) {
      if (
        this.hero.x < plat.x + plat.w &&
        this.hero.x + this.hero.w > plat.x &&
        this.hero.y < plat.y + plat.h &&
        this.hero.y + this.hero.h > plat.y
      ) {
        // Landing from above
        if (this.hero.vy > 0 && this.hero.y <= plat.y) {
          this.hero.y = plat.y - this.hero.h;
          this.hero.vy = 0;
          this.hero.onGround = true;
        }
        // Head bump from below
        else if (this.hero.vy < 0 && this.hero.y >= plat.y + plat.h) {
          this.hero.y = plat.y + plat.h;
          this.hero.vy = 0;
        }
        // Side collision
        else if (this.hero.vx > 0) {
          this.hero.x = plat.x - this.hero.w;
        } else if (this.hero.vx < 0) {
          this.hero.x = plat.x + plat.w;
        }
      }
    }

    // Boundaries
    if (this.hero.x < 0) this.hero.x = 0;
    if (this.hero.x > this.width - this.hero.w) this.hero.x = this.width - this.hero.w;
    if (this.hero.y > this.height) {
      this.lives--;
      this.playTone(200, 0.3); // Damage sound
      if (this.lives <= 0) {
        this.gameOver = true;
        this.stopMusic();
      } else {
        this.resetHero();
      }
    }

    // Coin collection
    for (let coin of this.coins) {
      if (!coin.collected) {
        const dist = Math.hypot(this.hero.x + this.hero.w / 2 - coin.x, this.hero.y + this.hero.h / 2 - coin.y);
        if (dist < 20) {
          coin.collected = true;
          this.score += 10;
          this.playTone(660, 0.15); // Coin sound
        }
      }
    }

    // Enemy updates and collisions
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      enemy.x += enemy.vx * enemy.speed / 2; // Normalized speed

      // Enemy wall bounce (simple pattern)
      if (enemy.x <= 0 || enemy.x >= this.width - enemy.w) {
        enemy.vx = -enemy.vx;
      }

      // Enemy-hero collision
      if (
        this.hero.x < enemy.x + enemy.w &&
        this.hero.x + this.hero.w > enemy.x &&
        this.hero.y < enemy.y + enemy.h &&
        this.hero.y + this.hero.h > enemy.y
      ) {
        // Jump on head to defeat
        if (this.hero.vy > 0 && this.hero.y <= enemy.y - 5) {
          this.hero.vy = -8;
          this.enemies.splice(i, 1);
          this.score += 50;
          this.playTone(880, 0.2); // Defeat sound
        } else {
          // Side/top hit: damage
          this.lives--;
          this.playTone(200, 0.3);
          if (this.lives <= 0) {
            this.gameOver = true;
            this.stopMusic();
          } else {
            this.resetHero();
          }
        }
      }
    }

    // Power-up collection
    for (const pu of this.powerUps) {
      if (!pu.collected) {
        const dist = Math.hypot(this.hero.x + this.hero.w / 2 - pu.x, this.hero.y + this.hero.h / 2 - pu.y);
        if (dist < 20) {
          pu.collected = true;
          this.score += 100;
          if (pu.type === 'speed') {
            this.hero.speed = 5;
            setTimeout(() => { this.hero.speed = 3; }, 5000);
          } else if (pu.type === 'jump') {
            this.hero.jump = -15;
            setTimeout(() => { this.hero.jump = -10; }, 5000);
          }
          this.playTone(1000, 0.3); // Power-up sound
        }
      }
    }

    // Level complete check: All coins + reach right side
    if (this.allCoinsCollected() && this.hero.x > this.width - 100) {
      this.levelComplete = true;
      this.stopMusic();
      setTimeout(() => {
        if (this.level < 3) {
          this.level++;
          this.setupLevels();
          this.resetHero();
          this.levelComplete = false;
          this.startMusic();
        } else {
          this.gameOver = true; // Win
          this.stopMusic();
        }
      }, 2000);
    }
  }

  draw() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Draw platforms (brown pixel blocks)
    this.ctx.fillStyle = '#8b4513';
    for (const plat of this.platforms) {
      this.ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
    }

    // Draw coins (gold circles with pixel shine)
    this.ctx.fillStyle = '#f1c40f';
    for (const coin of this.coins) {
      if (!coin.collected) {
        this.ctx.beginPath();
        this.ctx.arc(coin.x, coin.y, coin.r, 0, Math.PI * 2);
        this.ctx.fill();
        // Simple shine
        this.ctx.fillStyle = '#ffd700';
        this.ctx.beginPath();
        this.ctx.arc(coin.x - 3, coin.y - 3, 2, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = '#f1c40f';
      }
    }

    // Draw enemies (red pixel squares with simple animation via position)
    for (const enemy of this.enemies) {
      this.ctx.fillStyle = enemy.color;
      this.ctx.fillRect(enemy.x, enemy.y, enemy.w, enemy.h);
      // Simple "eye" pixels
      this.ctx.fillStyle = '#fff';
      this.ctx.fillRect(enemy.x + 2, enemy.y + 2, 2, 2);
      this.ctx.fillRect(enemy.x + 12, enemy.y + 2, 2, 2);
    }

    // Draw power-ups (purple for speed, cyan for jump)
    for (const pu of this.powerUps) {
      if (!pu.collected) {
        this.ctx.fillStyle = pu.type === 'speed' ? '#9b59b6' : '#3498db';
        this.ctx.beginPath();
        this.ctx.arc(pu.x, pu.y, 10, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }

    // Draw hero (blue pixel square with simple "run" animation: color shift if moving)
    const animColor = this.hero.vx !== 0 && this.hero.onGround ? '#5dade2' : this.hero.color;
    this.ctx.fillStyle = animColor;
    this.ctx.fillRect(this.hero.x, this.hero.y, this.hero.w, this.hero.h);
    // Simple "face" pixels
    this.ctx.fillStyle = '#fff';
    this.ctx.fillRect(this.hero.x + 4, this.hero.y + 4, 2, 2);
    this.ctx.fillRect(this.hero.x + 10, this.hero.y + 4, 2, 2);

    // UI
    this.ctx.fillStyle = '#000';
    this.ctx.font = 'bold 20px Arial';
    this.ctx.fillText(`Score: ${this.score}`, 10, 30);
    this.ctx.fillText(`Lives: ${this.lives}`, 10, 60);
    this.ctx.fillText(`Level: ${this.level}`, 10, 90);

    if (this.levelComplete) {
      this.ctx.fillStyle = '#27ae60';
      this.ctx.font = 'bold 24px Arial';
      this.ctx.fillText('Level Complete!', 300, this.height / 2);
    }

    if (this.gameOver) {
      this.ctx.fillStyle = this.level === 3 ? '#27ae60' : '#e74c3c';
      this.ctx.font = 'bold 28px Arial';
      this.ctx.fillText(this.level === 3 ? 'You Win!' : 'Game Over!', 250, this.height / 2);
      this.ctx.fillStyle = '#000';
      this.ctx.font = '18px Arial';
      this.ctx.fillText('Press R to Restart', 280, this.height / 2 + 30);
    }
  }

  loop() {
    this.update();
    this.draw();
    requestAnimationFrame(() => this.loop());
  }

  allCoinsCollected(): boolean {
    return this.coins.every(coin => coin.collected);
  }

  resetHero() {
    this.hero.x = 50;
    this.hero.y = 500;
    this.hero.vx = 0;
    this.hero.vy = 0;
    this.hero.onGround = false;
    this.hero.speed = 3;
    this.hero.jump = -10;
  }

  restart() {
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.gameOver = false;
    this.levelComplete = false;
    this.setupLevels();
    this.resetHero();
    this.startMusic();
  }
}

const Game: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      new PlatformerGame(canvas);
    }
  }, []);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-900">
      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        className="border-2 border-white bg-black"
      />
    </div>
  );
};

export default Game;