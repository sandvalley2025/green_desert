import { api, qs } from "./api";

// Query keys are [resource, params]. Mutations invalidate [resource] so every list/detail refreshes,
// while untouched sections stay cached when you switch tabs.
export const listKey = (resource, params = {}) => [resource, "list", params];
export const itemKey = (resource, id) => [resource, "item", id];
export const fetchList = (resource, params = {}) => api(`/${resource}${qs(params)}`);

export const DEFAULT_PARAMS = { limit: 200 };

// What to warm up when the pointer reaches a sidebar link.
export const PREFETCH = {
  "/dashboard/crops": ["crops", { limit: 200 }],
  "/dashboard/varieties": ["varieties", { limit: 200 }],
  "/dashboard/partners": ["partners", { limit: 200 }],
  "/dashboard/branches": ["branches", { limit: 200 }],
  "/dashboard/articles": ["articles", { limit: 200 }],
  "/dashboard/messages": ["messages", { page: 1, limit: 20 }],
};
