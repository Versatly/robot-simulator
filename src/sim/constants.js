export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

export const JOINT_LIMITS = [
  { min: -140, max: 140 },
  { min: -85, max: 115 },
  { min: -130, max: 130 },
];

export const AUTO_PHASES = [
  "move_above_pick",
  "descend_pick",
  "close_gripper",
  "lift_pick",
  "move_above_drop",
  "descend_drop",
  "open_gripper",
  "retreat",
];

export const LINK_1_LENGTH = 1.7;
export const LINK_2_LENGTH = 1.35;
export const BASE_HEIGHT = 0.72;
export const DEFAULT_ANGLE_DEGREES = [0, 24, -42];
