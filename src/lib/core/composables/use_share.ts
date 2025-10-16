import {
  useClipboard,
  useShare,
  useTimeout,
  type MaybeRef,
} from "@vueuse/core";
import { computed, toRef } from "vue";

export const user_share = ({
  text: rawText,
  on_copy,
  on_share,
}: {
  text: MaybeRef<string>;
  on_copy?: () => void;
  on_share?: () => void;
}) => {
  const text = toRef(rawText);
  const { copy: _copy } = useClipboard();
  const { share: _share, isSupported } = useShare();

  const copy = async (text: string) => {
    await _copy(text);
    on_copy?.();
  };

  const share = async () => {
    if (isSupported.value) {
      await _share({ text: text.value });
    } else {
      await copy(text.value);
    }
    on_share?.();
  };

  return { share, copy: () => copy(text.value) };
};

const TWO_SECONDS_IN_MS = 2000;
export const use_share_copy = (
  rawText: MaybeRef<string>,
  timeout = TWO_SECONDS_IN_MS
) => {
  const text = toRef(rawText);

  const { ready, start } = useTimeout(timeout, {
    controls: true,
    immediate: false,
  });

  const { share, copy } = user_share({
    text,
    on_copy() {
      start();
    },
  });

  const copied = computed(() => !ready.value);

  return { copied, share, copy };
};
