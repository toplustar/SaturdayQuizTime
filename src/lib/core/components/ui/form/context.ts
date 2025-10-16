import type { ComputedRef, InjectionKey } from "vue";

export interface FormContext {
  id: string;
  touched: ComputedRef<boolean | undefined>;
  error: ComputedRef<string | undefined>;
}

export const form_context_key = Symbol("form") as InjectionKey<FormContext>;
