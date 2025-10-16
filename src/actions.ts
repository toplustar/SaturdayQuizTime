import { create_premium_checkout } from "~/lib/account/actions/create_premium_checkout";
import { update_notify } from "~/lib/account/actions/update_notify";
import { update_pinned_game } from "~/lib/account/actions/update_pinned_game";
import { update_team_name } from "~/lib/account/actions/update_team_name";
import { send_otp } from "~/lib/auth/actions/send_otp";
import { verify_otp } from "~/lib/auth/actions/verify_otp";
import { create_checkout as create_gift_checkout } from "~/lib/gift/actions/create_checkout";
import { redeem_subscription } from "~/lib/gift/actions/redeem_subscription";
import { retrieve_checkout_session } from "~/lib/gift/actions/retrieve_checkout_session";
import { create_user_relationship } from "~/lib/leaderboards/actions/create_user_relationship";
import { delete_user_relationship } from "~/lib/leaderboards/actions/delete_user_relationship";
import { puzzles } from "~/lib/puzzles/actions";
import { submit_score } from "~/lib/quiz/actions/submit_score";
import { update_answer } from "~/lib/quiz/actions/update_answer";
import { cart_add } from "~/lib/shop/actions/cart_add";
import { cart_fetch } from "~/lib/shop/actions/cart_fetch";
import { cart_remove } from "~/lib/shop/actions/cart_remove";
import { cart_update } from "~/lib/shop/actions/cart_update";
import { create_checkout as create_shop_checkout } from "~/lib/shop/actions/create_checkout";
import { set_fp_id } from "~/lib/tracking/actions/set_fp_id";

export const server = {
  account: {
    create_premium_checkout,
    update_pinned_game,
    update_notify,
    update_team_name,
  },
  auth: {
    send_otp,
    verify_otp,
    set_fp_id,
  },
  leaderboards: {
    create_user_relationship,
    delete_user_relationship,
  },
  quiz: {
    submit_score,
    update_answer,
  },
  shop: {
    create_checkout: create_shop_checkout,
    cart_add,
    cart_fetch,
    cart_update,
    cart_remove,
  },
  gift: {
    create_checkout: create_gift_checkout,
    redeem_subscription,
    retrieve_checkout_session,
  },
  puzzles,
};
