import { Marked } from "marked";

const marked = new Marked({
  breaks: true,
});

export const md_to_html = (input: string): string => {
  const html = marked.parseInline(input, { async: false });
  return html;
};
