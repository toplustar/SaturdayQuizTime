import type { PuzzleModuleMetadata } from "../modules/helpers";

export const format_share_text = (
  {
    edition,
    metadata: { title },
    hints = false,
    description,
  }: {
    edition: string;
    metadata: Pick<PuzzleModuleMetadata, "title">;
    hints?: boolean;
    description?: string;
  },
  ...items: Array<[emoji: string, value: string | number, label?: string]>
): string => {
  let text = `${title} #${edition}`;
  if (hints) {
    text += "*";
  }
  if (description) {
    text += ` ${description}`;
  }
  text += "\n";

  for (const [emoji, value, label] of items) {
    text += `\n${emoji} ${value}`;
    if (label) {
      text += ` ${label}`;
    }
  }

  return text;
};
