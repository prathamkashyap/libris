import { requestJson } from "/js/api/http.js";

export const auditApi = {
  list(filters = {}) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
    }
    return requestJson(`/api/audit?${params.toString()}`);
  },
};