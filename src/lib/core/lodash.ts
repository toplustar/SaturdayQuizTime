type Prettify<T> = {
  [K in keyof T]: T[K];
} & {};

export const pick = <
  TObj extends Record<string, unknown>,
  TKey extends keyof TObj,
>(
  obj: TObj,
  keys: Array<TKey>
) =>
  keys.reduce(
    (o, key) => ((o[key] = obj[key]), o),
    {} as Prettify<Pick<TObj, TKey>>
  );

const MAGIC_NUMBER = 4294967296;

// Simple seed-based random number generator (e.g., using a linear congruential generator)
const seeded_random = (seed: number): (() => number) => {
  return () => {
    // Linear Congruential Generator parameters
    seed = (seed * 1664525 + 1013904223) % MAGIC_NUMBER; // Values for 32-bit LCG
    return (seed >>> 0) / MAGIC_NUMBER; // Convert to a float in [0, 1)
  };
};

export const shuffle = <T>(
  array: Array<T>,
  seed: number = Math.floor(Math.random() * MAGIC_NUMBER)
): Array<T> => {
  if (array.length < 2) {
    return [];
  }

  const random = seeded_random(seed); // Get the seeded random generator
  const result = [...array]; // Create a copy of the array

  for (let i = result.length - 1; i > 0; i--) {
    let j;
    do {
      j = Math.floor(random() * (i + 1)); // Generate a random index
    } while (j === i); // Ensure the element doesn't stay in its original position

    [result[i], result[j]] = [result[j], result[i]]; // Swap elements
  }

  // Check the first element to ensure it's also not in its original position
  if (result[0] === array[0]) {
    [result[0], result[1]] = [result[1], result[0]]; // Swap the first two elements
  }

  return result;
};

export const chunk = <T>(array: Array<T>, itemsPerChunk: number) => {
  const result = [];
  for (let i = 0; i < array.length; i += itemsPerChunk) {
    result.push(array.slice(i, i + itemsPerChunk));
  }
  return result;
};

export const uniq_by = <T extends Record<string, unknown>>(
  arr: Array<T>,
  predicate: keyof T
) => {
  if (!Array.isArray(arr)) {
    return [];
  }

  const picked_objects = arr
    .filter((item) => item)
    .reduce((map, item) => {
      const key = item[predicate];

      if (!key) {
        return map;
      }

      return map.has(key) ? map : map.set(key, item);
    }, new Map<T[keyof T], T>())
    .values();

  return [...picked_objects];
};

export const range = (start: number, stop: number) =>
  Array.from({ length: stop - start }, (_, i) => start + i);

export const is_equal = (a: Array<unknown>, b: Array<unknown>) =>
  JSON.stringify(a) === JSON.stringify(b);

export const string_to_seed = (str: string): number => {
  let hash = 2166136261; // FNV-1a 32-bit offset basis
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash +=
      (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24); // FNV-1a hash algorithm
  }
  return hash >>> 0; // Convert to unsigned 32-bit integer
};
