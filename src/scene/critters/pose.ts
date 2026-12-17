/** What a critter body tells its model. Every model version takes the same pose. */
export interface CritterPose {
  t: number;
  /** Distance walked, drives the gait. */
  stride: number;
  /** Each 0..1 and eased by the body, so poses blend. */
  walk: number;
  graze: number;
  look: number;
  rest: number;
  /** Side-on models: -1 faces left, 1 faces right, eased between. */
  turn: number;
  /** Solid models: heading in radians. 0 faces right, positive turns toward the viewer. */
  yaw: number;
  christmas: boolean;
}
