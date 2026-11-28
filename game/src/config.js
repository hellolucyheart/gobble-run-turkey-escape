// Gobble Run — tuning constants for the whole game. One place for the numbers so the world,
// the renderer and the HUD all agree on sizes, speeds and goals.

// The canvas is a fixed 1280x720 stage; CSS scales it to the window, never the other way round.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

// The dirt track the turkey runs on: its top edge, in stage pixels.
export const GROUND_Y = 606;

// Turkey physics (pixels, seconds).
export const GRAVITY = 2700;
export const JUMP_SPEED = 1090;
export const FLAP_SPEED = 900; // the second, wing-powered jump
export const TURKEY_X = 392; // the turkey's fixed screen x; the world scrolls past it
export const TURKEY_RADIUS = 44;

// The run itself: speed ramps from a trot to a sprint as the escape goes on.
export const START_SPEED = 430;
export const MAX_SPEED = 880;
export const SPEED_RAMP = 3.1; // extra px/s of speed per second survived
export const PIXELS_PER_METER = 46;
export const ESCAPE_GOAL_METERS = 420; // reach the barn gate at this distance to win

// The farmer: gap is measured in pixels between his net and the turkey's tail.
export const FARMER_START_GAP = 330;
export const FARMER_CATCH_GAP = 64; // at or below this, the net lands
export const FARMER_CLOSE_RATE = 5.2; // px/s he gains on a clean run
export const FARMER_HIT_GAIN = 120; // px he gains when the turkey stumbles
export const CORN_GAP_REWARD = 26; // px the turkey wins back per corn cob

export const START_LIVES = 3;
export const HIT_INVULNERABLE_SECONDS = 1.4;

// Spawning: seconds between obstacle groups, shrinking a little as speed rises.
export const SPAWN_FIRST_DELAY = 1.15;
export const SPAWN_MIN_GAP = 0.92;
export const SPAWN_MAX_GAP = 1.75;

// Score: one point per meter, a bonus per corn, a big one for escaping.
export const CORN_SCORE = 25;
export const ESCAPE_SCORE = 500;
