import { getState } from "@it-astro:state";

export const get_safe_state = <T>(key: string) => {
  const data = getState(key);
  if (!data) {
    throw new Error(`${JSON.stringify(key)} data must be set`);
  }
  return data as T;
};
