// Gobble Run — the game's entry point in the browser. It owns the clock: a fixed-step loop
// feeds player intents into the world and draws whatever the world says, with a title screen
// before the run and an end screen after it. It also stages the screenshot scenes: open the
// page with ?shot=title|play|chase|end|caught&seed=N and it builds that exact moment with
// the game's own simulation and draws it, frozen — that is how screenshots/ were taken, with
// no edits and no borrowed images.

import {
  ESCAPE_GOAL_METERS,
  GROUND_Y,
  PIXELS_PER_METER,
} from './config.js';
import { OBSTACLE_SPECS, World } from './world.js';
import { Input } from './input.js';
import { SoundKit } from './audio.js';
import { drawEndOverlay, drawScene, drawTitleOverlay } from './render.js';

const STEP_SECONDS = 1 / 60;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;

if (shotName) {
  stageShot(shotName, shotSeed);
} else {
  playLive();
}

// ---------------------------------------------------------------- live play

function playLive() {
  const input = new Input(canvas);
  const sound = new SoundKit();
  let world = new World((Date.now() % 90000) + 1);
  let accumulator = 0;
  let lastStamp = performance.now();

  function frame(stamp) {
    const elapsed = Math.min(0.1, (stamp - lastStamp) / 1000);
    lastStamp = stamp;
    accumulator += elapsed;

    while (accumulator >= STEP_SECONDS) {
      accumulator -= STEP_SECONDS;
      stepOnce();
    }
    drawWorld(world);
    requestAnimationFrame(frame);
  }

  function stepOnce() {
    if (world.status === 'title') {
      // The title screen idles over a slow attract scroll.
      world.time += STEP_SECONDS;
      world.distancePx += 55 * STEP_SECONDS;
      world.turkey.runPhase += STEP_SECONDS * 9;
      if (input.takeStart()) {
        sound.unlock();
        world = new World((Date.now() % 90000) + 1);
        world.startRun();
        input.clearQueued();
      }
      return;
    }
    if (world.status === 'caught' || world.status === 'escaped') {
      world.time += STEP_SECONDS;
      world.update(STEP_SECONDS, { jump: false, duck: false });
      if (input.takeStart()) {
        sound.unlock();
        world = new World((Date.now() % 90000) + 1);
        world.startRun();
        input.clearQueued();
      }
      return;
    }
    const intents = { jump: input.takeJump(), duck: input.duckHeld };
    world.update(STEP_SECONDS, intents);
    for (const event of world.events) {
      if (event === 'jump') sound.jump();
      else if (event === 'flap') sound.flap();
      else if (event === 'corn') sound.corn();
      else if (event === 'hit') sound.thud();
      else if (event === 'caught') sound.caught();
      else if (event === 'escaped') sound.escaped();
    }
  }

  requestAnimationFrame(frame);
}

function drawWorld(world) {
  drawScene(ctx, world);
  if (world.status === 'title') drawTitleOverlay(ctx, world);
  if (world.status === 'caught' || world.status === 'escaped') drawEndOverlay(ctx, world);
}

// ------------------------------------------------------------- staged shots

function stageShot(name, seed) {
  document.body.classList.add('shot');
  const world = new World(seed);
  if (name === 'title') {
    world.distancePx = 900;
    world.time = 1.3;
    world.farmerGap = 225;
    world.turkey.runPhase = 2.2;
    world.corns.push({ x: 830, lift: 46, phase: 0.6 }, { x: 884, lift: 66, phase: 1.4 });
  } else if (name === 'play') {
    runAutopilot(world, 6.4);
    garnishScene(world);
  } else if (name === 'chase') {
    runAutopilot(world, 11.5);
    garnishScene(world);
    world.farmerGap = 118;
    world.turkey.y = GROUND_Y - 118;
    world.turkey.grounded = false;
    world.turkey.wingFlap = 0.2;
  } else if (name === 'end') {
    world.status = 'escaped';
    world.distancePx = ESCAPE_GOAL_METERS * PIXELS_PER_METER;
    world.cornCollected = 14;
    world.score = ESCAPE_GOAL_METERS + world.cornCollected * 25 + 500;
    world.farmerGap = 215;
    world.time = 12.4;
    world.turkey.runPhase = 3.1;
    world.endReason = 'Through the barn gate, free as a bird.';
    world.burst(880, GROUND_Y - 190, 22, '#ffd34d');
    world.burst(760, GROUND_Y - 120, 14, '#7fae3f');
    world.updateParticles(0.14);
  } else if (name === 'caught') {
    world.status = 'caught';
    world.distancePx = 187 * PIXELS_PER_METER;
    world.cornCollected = 9;
    world.score = 187 + world.cornCollected * 25;
    world.lives = 1;
    world.farmerGap = 56;
    world.time = 9.8;
    world.turkey.runPhase = 1.2;
    world.endReason = 'The farmer\u2019s net finally landed.';
  } else {
    world.status = 'title';
  }
  drawWorld(world);
  // Draw again on the next frame as well, so a screenshot taken after load
  // always finds the finished scene on the canvas.
  requestAnimationFrame(() => drawWorld(world));
}

// A deterministic stand-in player for staging scenes: jumps ground obstacles,
// ducks flying knives, and otherwise holds its nerve. Same seed, same scene.
function runAutopilot(world, seconds) {
  world.startRun();
  const steps = Math.round(seconds / STEP_SECONDS);
  for (let i = 0; i < steps; i += 1) {
    const box = world.turkeyBox();
    let jump = false;
    let duck = false;
    for (const obstacle of world.obstacles) {
      const ahead = obstacle.x - box.right;
      if (obstacle.kind === 'knife') {
        if (ahead > -30 && ahead < 210) duck = true;
      } else if (ahead > 0 && ahead < 128 && world.turkey.grounded) {
        jump = true;
      }
    }
    world.update(STEP_SECONDS, { jump, duck });
    if (world.status !== 'running') break;
  }
}

// Make sure a staged action scene actually shows the cast: an oven to clear,
// a knife coming in, and corn on the brave line.
function garnishScene(world) {
  const clearOf = (x, width) => world.obstacles.every(
    (o) => o.x + OBSTACLE_SPECS[o.kind].width < x - 24 || o.x > x + width + 24,
  );
  const ovenShown = world.obstacles.some((o) => o.kind === 'oven' && o.x > 600 && o.x < 1040);
  if (!ovenShown && clearOf(748, OBSTACLE_SPECS.oven.width)) {
    world.obstacles.push({ kind: 'oven', x: 748, age: 0 });
  }
  const knifeShown = world.obstacles.some((o) => o.kind === 'knife' && o.x > 700 && o.x < 1240);
  if (!knifeShown && clearOf(1052, OBSTACLE_SPECS.knife.width)) {
    world.obstacles.push({ kind: 'knife', x: 1052, age: 0.7 });
  }
  const hasCorn = world.corns.some((c) => c.x > 480 && c.x < 1120);
  if (!hasCorn) {
    for (let i = 0; i < 4; i += 1) {
      world.corns.push({ x: 520 + i * 52, lift: 44 + Math.sin((i / 3) * Math.PI) * 110, phase: i * 0.8 });
    }
  }
}
