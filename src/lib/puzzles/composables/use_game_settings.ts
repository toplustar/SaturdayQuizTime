/* eslint-disable @typescript-eslint/no-explicit-any */
import { useStorage } from "@vueuse/core";
import type { AnyPuzzleClientModule } from "../modules/helpers";

type NonEmptyArray<T> = [T, ...Array<T>];
type LastElement<T extends Array<unknown>> = [never, ...T][T["length"]];

export type Versioned<T extends number, U extends Record<string, any>> = {
  version: T;
} & U;

export interface GameSettings<
  T extends Versioned<number, Record<string, any>>,
> {
  get: () => T;
  update: (new_settings: Partial<T>) => void;
  $type: T;
  ui: Array<Section>;
}

type Field = {
  name: string;
  label: string;
} & (
  | { type: "boolean" }
  | { type: "enum"; options: Array<{ label: string; value: string }> }
);

interface Section {
  label: string;
  fields: Array<Field>;
}

export const use_game_settings = <
  TVersions extends NonEmptyArray<Versioned<number, Record<string, any>>>,
>({
  module,
  migrate,
  default_value,
  ui,
}: {
  module: AnyPuzzleClientModule;
  migrate: (
    settings: NoInfer<TVersions>[number]
  ) => LastElement<NoInfer<TVersions>>;
  default_value: LastElement<NoInfer<TVersions>>;
  ui: Array<Section>;
}): GameSettings<LastElement<TVersions>> => {
  const settings = useStorage(
    `${module.name}:settings`,
    default_value,
    window.localStorage,
    {
      writeDefaults: true,
      mergeDefaults: (v) => migrate(v),
    }
  );

  return {
    get: () => settings.value,
    update: (new_settings) => {
      settings.value = {
        ...settings.value,
        ...new_settings,
      };
    },
    $type: {} as any,
    ui,
  };
};
