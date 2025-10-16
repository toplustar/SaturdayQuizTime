import { Mask, MaskInput, type MaskaDetail, type MaskOptions } from "maska";
import { ref, type Directive } from "vue";

// eslint-disable-next-line @typescript-eslint/naming-convention
export const vMask: Directive<
  HTMLInputElement,
  MaskOptions & { value?: MaskaDetail }
> = (el, binding) => {
  const { value, ...options } = binding.value;
  const mask = new Mask(options);
  new MaskInput(el, options);

  const update = (v: string) => {
    if (!value) {
      return;
    }
    value.completed = mask.completed(v);
    value.masked = mask.masked(v);
    value.unmasked = mask.unmasked(v);
  };

  if (options.eager) {
    update(el.value);
  }

  el.addEventListener("input", () => {
    update(el.value);
  });
};

export const use_mask_value = ({
  completed = false,
  masked = "",
  unmasked = "",
}: Partial<MaskaDetail> = {}) => {
  return ref<MaskaDetail>({ completed, masked, unmasked });
};
