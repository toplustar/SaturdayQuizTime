import { getActionPath, type ActionClient } from "astro:actions";

export const call_action_as_beacon = <
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  TFn extends ActionClient<Promise<any>, "json", any> & string,
>(
  fn: TFn,
  input: Parameters<TFn>[0]
) => {
  if (import.meta.env.SSR) {
    throw new Error("Should only be used client side");
  }

  const pathname = getActionPath(fn);
  const body = JSON.stringify(input);

  if ("sendBeacon" in navigator) {
    navigator.sendBeacon(
      pathname,
      new Blob([body], {
        type: "application/json",
      })
    );
  } else {
    fetch(pathname, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body,
      keepalive: true,
    });
  }
};
