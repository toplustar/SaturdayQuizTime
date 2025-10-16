import type { Dependencies } from "~/lib/core/dependencies";

export const logout = ({ auth }: Pick<Dependencies, "auth">): void => {
  auth.reset_cookies();
};
