export const scroll_to_clue = ({
  behavior,
  parent,
  children,
  focus,
}: {
  behavior: ScrollBehavior;
  parent: HTMLElement | null;
  children: Array<HTMLElement>;
  focus: boolean;
}) => {
  if (!parent) {
    return;
  }
  const child = children.find(
    (e) => e.dataset.status === "current" || e.dataset.status === "related"
  );
  if (!child) {
    return;
  }
  if (focus) {
    child.focus();
  }
  // Calculate the parent's scrollable area vertical center
  const parent_center_y = parent.clientHeight / 2;

  // Calculate the child's vertical center relative to the parent
  const child_center_y = child.offsetTop + child.clientHeight / 2;

  // We can't use child.scrollIntoView because only one can run at once,
  // and we need to scroll both clues lists
  parent.scrollTo({
    top: child_center_y - parent_center_y,
    behavior,
  });
};
