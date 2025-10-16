type Primitive = undefined | null | string | boolean | number;
export interface TransformToPrimitivesOptions {
  remove_stack?: boolean;
}

export function transform_to_primitives(
  value: unknown,
  { remove_stack = false }: TransformToPrimitivesOptions = {}
): Primitive | Array<Primitive> | Record<string, Primitive> {
  const options = { remove_stack };
  if (
    value === undefined ||
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean" ||
    typeof value === "number"
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return value.map((v) => transform_to_primitives(v, options)) as any;
  }
  if (
    typeof value === "object" &&
    value !== null &&
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    return transform_to_primitives(
      Object.fromEntries(
        Object.getOwnPropertyNames(value).map((key) => [
          key,
          (value as Record<string, unknown>)[key],
        ])
      ),
      options
    );
  }
  if (typeof value === "object") {
    const normalized: Record<string, unknown> = {};
    for (const key in value) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        normalized[key] = transform_to_primitives(
          (value as Record<string, unknown>)[key],
          options
        );
      }
    }
    if (options.remove_stack && "stack" in normalized) {
      delete normalized.stack;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return normalized as any;
  }
  // Fallback for any other types that are not expected
  return undefined;
}
