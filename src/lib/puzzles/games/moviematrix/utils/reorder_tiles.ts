import {
  apply_transform,
  remove_transform,
  sleep,
} from "~/lib/puzzles/components/dnd.vue";
import { get_reorder_mappings } from ".";
import { DURATION } from "../constants";
import type { Coords, Grid, GridSettings } from "../types";

export const reorder_tiles = async ({
  tiles,
  grid,
  grid_settings,
}: {
  tiles: Array<{ coords: Coords; el: HTMLElement }>;
  grid: Grid;
  grid_settings: GridSettings;
}) => {
  await sleep(DURATION);

  const mappings = get_reorder_mappings(grid, grid_settings).map((e) => ({
    from: e.from.coords,
    to: e.to,
  }));

  const filtered = tiles.filter((e) => {
    const { y, x } = e.coords;
    return !!mappings.find(
      (e) =>
        (e.from.y === y && e.from.x === x) || (e.to.y === y && e.to.x === x)
    );
  });

  const elements = mappings.map(({ from, to }) => {
    const from_el = filtered.find(
      (e) => e.coords.y === from.y && e.coords.x === from.x
    )!.el;
    const to_el = filtered.find(
      (e) => e.coords.y === to.y && e.coords.x === to.x
    )!.el;

    return {
      from: from_el,
      to: to_el,
    };
  });

  const rects = new Map<HTMLElement, DOMRect>();

  for (const { from, to } of elements) {
    if (!rects.has(from)) {
      rects.set(from, from.getBoundingClientRect());
    }
    if (!rects.has(to)) {
      rects.set(to, to.getBoundingClientRect());
    }
  }

  for (const { from, to } of elements) {
    const from_rect = rects.get(from)!;
    const to_rect = rects.get(to)!;

    apply_transform(from, {
      translate_x: `${to_rect.left - from_rect.left}px`,
      translate_y: `${to_rect.top - from_rect.top}px`,
      duration: `${DURATION}ms`,
    });
  }
  await sleep(DURATION);
  for (const { from, to } of elements) {
    remove_transform(to);
    remove_transform(from);
  }
};
