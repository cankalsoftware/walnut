/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as careBroadcasts from "../careBroadcasts.js";
import type * as lib_auth from "../lib/auth.js";
import type * as logs from "../logs.js";
import type * as marketplace from "../marketplace.js";
import type * as orchardFields from "../orchardFields.js";
import type * as passwordReset from "../passwordReset.js";
import type * as shop from "../shop.js";
import type * as sync from "../sync.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  careBroadcasts: typeof careBroadcasts;
  "lib/auth": typeof lib_auth;
  logs: typeof logs;
  marketplace: typeof marketplace;
  orchardFields: typeof orchardFields;
  passwordReset: typeof passwordReset;
  shop: typeof shop;
  sync: typeof sync;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
