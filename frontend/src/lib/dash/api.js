import { API_URL } from "../config";

export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

let refreshing = null;
async function refreshSession() {
  // one refresh at a time, shared by every request that hit a 401 together
  refreshing ||= fetch(`${API_URL}/auth/refresh`, { method: "POST", credentials: "include" })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => setTimeout(() => (refreshing = null), 0));
  return refreshing;
}

function goLogin() {
  if (typeof window !== "undefined" && !window.location.pathname.startsWith("/dashboard/login")) window.location.href = `${window.location.origin}/dashboard/login`;
}

async function parse(res) {
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) throw new ApiError(res.status, data?.message || `Request failed (${res.status})`, data?.errors);
  return data;
}

/**
 * api("/crops"), api("/crops", { method:"POST", body:{...} }), api("/media", { method:"POST", body: FormData })
 * Cookies are httpOnly; on 401 we silently refresh the session once and retry.
 */
export async function api(path, { method = "GET", body, auth = true, signal } = {}) {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const init = {
    method,
    credentials: "include",
    signal,
    headers: body !== undefined && !isForm ? { "content-type": "application/json" } : undefined,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  };
  let res = await fetch(`${API_URL}${path}`, init);
  if (res.status === 401 && auth && !path.startsWith("/auth/login") && !path.startsWith("/auth/refresh")) {
    if (await refreshSession()) res = await fetch(`${API_URL}${path}`, init);
    else if (!path.startsWith("/auth/me")) goLogin();
  }
  return parse(res);
}

/** Multipart upload with progress (fetch cannot report upload progress). */
export function uploadFiles(path, formData, onProgress, method = "POST", retried = false) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, `${API_URL}${path}`);
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = async () => {
      if (xhr.status === 401 && !retried && (await refreshSession())) return uploadFiles(path, formData, onProgress, method, true).then(resolve, reject);
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new ApiError(xhr.status, data?.message || "Upload failed", data?.errors));
    };
    xhr.onerror = () => reject(new ApiError(0, "Network error"));
    xhr.send(formData);
  });
}

export const qs = (obj) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(obj || {})) if (v !== undefined && v !== null && v !== "") p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
};
