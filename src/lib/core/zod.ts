/* eslint-disable @typescript-eslint/no-explicit-any */
import { z } from "astro/zod";

/**
 * Zod's `record` when used with an `enum` key type unfortunately makes every key & value optional,
 * with no ability to override that or e.g. set `default` values:
 * https://github.com/colinhacks/zod/issues/2623
 *
 * So this helper generates an `object` schema instead, with every key required by default and
 * mapped to the given value schema. You can then call `partial()` to behave like Zod's `record`,
 * but you can also set `default()` on the value schema to have a default value per omitted key.
 * This also achieves an exhaustive key check similar to TypeScript's `Record` type.
 */
export function zod_record_with_enum<
  EnumSchema extends z.ZodEnum<any>,
  EnumType extends z.infer<EnumSchema>,
  ValueSchema extends z.ZodTypeAny,
>(enumSchema: EnumSchema, valueSchema: ValueSchema) {
  return z.object(
    zod_shape_with_keys_and_value<EnumType, ValueSchema>(
      enumSchema.options,
      valueSchema
    )
  );
}

function zod_shape_with_keys_and_value<
  KeyType extends string | number | symbol,
  ValueSchema extends z.ZodTypeAny,
>(keys: Array<KeyType>, valueSchema: ValueSchema) {
  return Object.fromEntries(
    keys.map((key) => [key, valueSchema])
    // HACK: This explicit cast is needed bc `Object.fromEntries()` loses precise typing of keys
    // (even with `as [keyof PropsType, ValueType][]` on the `Object.keys(...).map(...)` above).
    // Wish Zod had a helper for mapped types similar to TypeScript.
  ) as Record<KeyType, ValueSchema>;
}
