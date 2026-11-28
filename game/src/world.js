// Gobble Run — the simulation. A turkey auto-runs to the right (the world scrolls left past
// it), jumps and ducks on the player's word, grabs corn, and tries to keep the farmer's net
// off its tail until it reaches the barn gate. Everything here is plain state and fixed-step
// updates driven by a seeded random source: same seed, same inputs, same run.

import {
  CORN_GAP_REWARD,
  CORN_SCORE,
  ESCAPE_GOAL_METERS,
  ESCAPE_SCORE,
  FARMER_CATCH_GAP,
  FARMER_CLOSE_RATE,
  FARMER_HIT_GAIN,
  FARMER_START_GAP,
  FLAP_SPEED,
  GRAVITY,
  GROUND_Y,
  HIT_INVULNERABLE_SECONDS,
  JUMP_SPEED,
  MAX_SPEED,
  PIXELS_PER_METER,
  SPAWN_FIRST_DELAY,
  SPAWN_MAX_GAP,
  SPAWN_MIN_GAP,
  SPEED_RAMP,
  START_LIVES,
  START_SPEED,
  TURKEY_X,
  VIEW_WIDTH,
} from './config.js';
import { SeededRandom } from './random.js';

// Obstacle shapes, in stage pixels. `top` is how far the hurt box rises above the ground for
// the ground obstacles; the knife instead flies at KNIFE_HEIGHT and must be ducked.
export const OBSTACLE_SPECS = {
  oven: { width: 96, top: 98, label: 'oven' },
  bale: { width: 88, top: 60, label: 'hay bale' },
  fence: { width: 26, top: 80, label: 'fence' },
  knife: { width: 118, top: 30, label: 'carving knife' },
};
export const KNIFE_HEIGHT = 104; // its centre flies this far above the ground
const KNIFE_EXTRA_SPEED = 265;

export class World {
  constructor(seed = 1) {
    this.rng = new SeededRandom(seed);
    this.status = 'title'; // title | running | caught | escaped
    this.time = 0;
    this.distancePx = 0;
    this.speed = START_SPEED;
    this.score = 0;
    this.cornCollected = 0;
    this.lives = START_LIVES;
    this.farmerGap = FARMER_START_GAP;
    this.spawnTimer = SPAWN_FIRST_DELAY;
    this.obstacles = [];
    this.corns = [];
    this.particles = [];
    this.events = [];
    this.endReason = '';

    // The turkey: y is its feet, vy its vertical velocity, heights feed the hurt box.
    this.turkey = {
      y: GROUND_Y,
      vy: 0,
      grounded: true,
      jumpsUsed: 0,
      ducking: false,
      runPhase: 0,
      invulnerable: 0,
      wingFlap: 0,
    };
  }

  get meters() {
    return this.distancePx / PIXELS_PER_METER;
  }

  get escapeProgress() {
    return Math.min(1, this.meters / ESCAPE_GOAL_METERS);
  }

  startRun() {
    this.status = 'running';
    this.events.push('start');
  }

  // One fixed step. intents: { jump: boolean, duck: boolean } for this step only.
  update(dt, intents) {
    this.events.length = 0;
    if (this.status !== 'running') {
      this.updateParticles(dt);
      return;
    }
    const turkey = this.turkey;
    this.time += dt;
    this.speed = Math.min(MAX_SPEED, START_SPEED + this.time * SPEED_RAMP);
    this.distancePx += this.speed * dt;
    this.score = Math.floor(this.meters) + this.cornCollected * CORN_SCORE;

    // The farmer gains slowly on a clean run; corn and clean play hold him off.
    this.farmerGap = Math.max(0, this.farmerGap - FARMER_CLOSE_RATE * dt);
    if (this.farmerGap <= FARMER_CATCH_GAP) {
      this.finishCaught('The farmer\u2019s net finally landed.');
      return;
    }

    // Turkey verticals: jump, wing-flap double jump, duck to dive or crouch.
    turkey.ducking = intents.duck && turkey.grounded;
    if (intents.jump) {
      if (turkey.grounded) {
        turkey.vy = -JUMP_SPEED;
        turkey.grounded = false;
        turkey.jumpsUsed = 1;
        this.events.push('jump');
      } else if (turkey.jumpsUsed < 2) {
        turkey.vy = -FLAP_SPEED;
        turkey.jumpsUsed = 2;
        turkey.wingFlap = 0.28;
        this.burst(TURKEY_X - 20, turkey.y - 30, 5, '#f5e0b8');
        this.events.push('flap');
      }
    }
    if (!turkey.grounded) {
      const gravityScale = intents.duck ? 2.3 : 1;
      turkey.vy += GRAVITY * gravityScale * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= GROUND_Y) {
        turkey.y = GROUND_Y;
        turkey.vy = 0;
        turkey.grounded = true;
        turkey.jumpsUsed = 0;
      }
    }
    turkey.runPhase += dt * (6 + this.speed * 0.022);
    turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
    turkey.wingFlap = Math.max(0, turkey.wingFlap - dt);

    this.spawnThings(dt);
    this.moveThings(dt);
    this.checkCollisions();
    this.updateParticles(dt);

    if (this.status === 'running' && this.meters >= ESCAPE_GOAL_METERS) {
      this.status = 'escaped';
      this.score += ESCAPE_SCORE;
      this.endReason = 'Through the barn gate, free as a bird.';
      this.burst(TURKEY_X + 60, GROUND_Y - 120, 26, '#ffd34d');
      this.events.push('escaped');
    }
  }

  spawnThings(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    const spawnX = VIEW_WIDTH + 90;
    // A corn arc often leads into an obstacle, so the greedy line is the risky line.
    if (this.rng.chance(0.55)) this.spawnCornArc(spawnX + this.rng.range(30, 130));
    const roll = this.rng.next();
    const kind = roll < 0.3 ? 'oven' : roll < 0.55 ? 'bale' : roll < 0.76 ? 'fence' : 'knife';
    this.obstacles.push({ kind, x: spawnX + this.rng.range(150, 260), age: 0 });
    const pace = START_SPEED / this.speed;
    this.spawnTimer = this.rng.range(SPAWN_MIN_GAP, SPAWN_MAX_GAP) * (0.45 + 0.55 * pace);
  }

  spawnCornArc(x) {
    const count = this.rng.int(3, 5);
    const lifted = this.rng.chance(0.5);
    for (let i = 0; i < count; i += 1) {
      const arcLift = lifted ? Math.sin((i / (count - 1)) * Math.PI) * 120 : 0;
      this.corns.push({ x: x + i * 52, lift: 44 + arcLift, phase: this.rng.range(0, Math.PI * 2) });
    }
  }

  moveThings(dt) {
    const scroll = this.speed * dt;
    for (const obstacle of this.obstacles) {
      obstacle.age += dt;
      obstacle.x -= scroll + (obstacle.kind === 'knife' ? KNIFE_EXTRA_SPEED * dt : 0);
    }
    this.obstacles = this.obstacles.filter((o) => o.x > -180);
    for (const corn of this.corns) corn.x -= scroll;
    this.corns = this.corns.filter((c) => c.x > -60);
  }

  // The turkey's hurt box for this step: crouching is low, standing is tall, and its feet
  // leave the ground when it jumps.
  turkeyBox() {
    const turkey = this.turkey;
    const height = turkey.ducking ? 56 : 96;
    return {
      left: TURKEY_X - 36,
      right: TURKEY_X + 40,
      top: turkey.y - height,
      bottom: turkey.y - 4,
    };
  }

  checkCollisions() {
    const box = this.turkeyBox();
    const turkey = this.turkey;

    for (const obstacle of this.obstacles) {
      const spec = OBSTACLE_SPECS[obstacle.kind];
      let top;
      let bottom;
      if (obstacle.kind === 'knife') {
        const centre = GROUND_Y - KNIFE_HEIGHT + Math.sin(obstacle.age * 6.2) * 10;
        top = centre - 13;
        bottom = centre + 13;
      } else {
        top = GROUND_Y - spec.top;
        bottom = GROUND_Y;
      }
      const overlapsX = obstacle.x < box.right && obstacle.x + spec.width > box.left;
      const overlapsY = bottom > box.top && top < box.bottom;
      if (overlapsX && overlapsY && turkey.invulnerable <= 0) {
        this.registerHit(obstacle);
        return;
      }
    }

    this.corns = this.corns.filter((corn) => {
      const cornY = GROUND_Y - corn.lift + Math.sin(this.time * 3 + corn.phase) * 5;
      const nearX = Math.abs(corn.x - TURKEY_X) < 52;
      const nearY = cornY > box.top - 18 && cornY < box.bottom + 18;
      if (nearX && nearY) {
        this.cornCollected += 1;
        this.farmerGap = Math.min(FARMER_START_GAP + 130, this.farmerGap + CORN_GAP_REWARD);
        this.burst(corn.x, cornY, 6, '#ffd34d');
        this.events.push('corn');
        return false;
      }
      return true;
    });
  }

  registerHit(obstacle) {
    this.lives -= 1;
    this.turkey.invulnerable = HIT_INVULNERABLE_SECONDS;
    this.farmerGap = Math.max(0, this.farmerGap - FARMER_HIT_GAIN);
    this.obstacles = this.obstacles.filter((o) => o !== obstacle);
    this.burst(TURKEY_X, this.turkey.y - 50, 12, '#e4572e');
    this.events.push('hit');
    if (this.lives <= 0) {
      this.finishCaught('Three stumbles, and the net came down.');
    } else if (this.farmerGap <= FARMER_CATCH_GAP) {
      this.finishCaught('The stumble let the farmer catch up.');
    }
  }

  finishCaught(reason) {
    if (this.status !== 'running') return;
    this.status = 'caught';
    this.endReason = reason;
    this.events.push('caught');
  }

  burst(x, y, count, color) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        x,
        y,
        vx: this.rng.range(-130, 170),
        vy: this.rng.range(-190, -20),
        life: this.rng.range(0.35, 0.8),
        age: 0,
        size: this.rng.range(2.5, 5.5),
        color,
      });
    }
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 620 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
  }
}
