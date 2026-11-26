import { requestJson } from "/js/api/http.js";
export const librariansApi = {
    list: (page = 0, size = 10, query = "") => requestJson(`/api/librarians?page=${page}&size=${size}${query ? `&query=${encodeURIComponent(query)}` : ""}`),
    get: (id) => requestJson(`/api/librarians/${id}`),
    create: data => requestJson("/api/librarians", { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) => requestJson(`/api/librarians/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: (id) => requestJson(`/api/librarians/${id}`, { method: "DELETE" }),
    invite: data => requestJson("/api/librarian-invitations", { method: "POST", body: JSON.stringify(data) })
};
