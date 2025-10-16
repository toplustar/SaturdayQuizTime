import type { Coordinates } from "../types";

// https://github.com/Turfjs/turf/blob/master/packages/turf-helpers/index.ts
function degrees_to_radians(degrees: number): number {
  const radians = degrees % 360;
  return (radians * Math.PI) / 180;
}

const EARTH_RADIUS = 6371008.8;

// https://github.com/Turfjs/turf/blob/master/packages/turf-helpers/index.ts
function radians_to_length(radians: number): number {
  const factor = EARTH_RADIUS / 1000;
  return radians * factor;
}

// https://github.com/Turfjs/turf/blob/master/packages/turf-distance/index.ts
export const compute_distance = (
  from: Coordinates,
  to: Coordinates
): number => {
  const d_lat = degrees_to_radians(to[1] - from[1]);
  const d_lon = degrees_to_radians(to[0] - from[0]);
  const lat1 = degrees_to_radians(from[1]);
  const lat2 = degrees_to_radians(to[1]);

  const a =
    Math.pow(Math.sin(d_lat / 2), 2) +
    Math.pow(Math.sin(d_lon / 2), 2) * Math.cos(lat1) * Math.cos(lat2);

  return radians_to_length(2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};
