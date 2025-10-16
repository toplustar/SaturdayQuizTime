export interface Icon {
  light: string;
  dark?: string;
}

export const resolve_icon = (icon: Icon): string => {
  if (icon.dark) {
    return `<div class="contents dark:hidden">${icon.light}</div><div class="hidden dark:contents">${icon.dark}</div>`;
  }
  return icon.light;
};
