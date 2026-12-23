/** What the cat body tells its model. Every weight is 0..1 and eased, so poses blend. */
export interface CatPose {
  t: number;
  /** Distance walked, drives the gait. */
  stride: number;
  walk: number;
  /** Zoomies: a bounding gallop. Used on top of walk. */
  run: number;
  sit: number;
  groom: number;
  loaf: number;
  sleep: number;
  stretch: number;
  /** Crouched over the yarn ball, wiggling and swatting. */
  play: number;
  knead: number;
  look: number;
  purr: number;
  /** Heading in radians. 0 faces right, positive turns toward the viewer. */
  yaw: number;
  christmas: boolean;
}

export const CAT_REST: CatPose = { t: 1, stride: 0, walk: 0, run: 0, sit: 0, groom: 0, loaf: 0, sleep: 0, stretch: 0, play: 0, knead: 0, look: 0, purr: 0, yaw: 0.45, christmas: true };
