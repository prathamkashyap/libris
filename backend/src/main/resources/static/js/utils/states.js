import { esc } from "/js/utils/esc.js";

const icons = {
  books: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22.5v-17Z"/><path d="M8 3v17"/>',
  periodicals: '<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3.5 20c0-3.6 2.5-6 5.5-6s5.5 2.4 5.5 6M16 7h5M18.5 4.5v5"/>',
  circulation: '<path d="M4 7h11a3 3 0 0 1 3 3v9H7a3 3 0 0 1-3-3V7Z"/><path d="m14 4 3-3 3 3M17 1v7"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
};

export function emptyState({ icon = "books", title, body, actionLabel = "", action = "", secondaryLabel = "", secondaryHref = "" }) {
  const primary = actionLabel ? `<button class="btn-primary" type="button" data-empty-action="${action}">${actionLabel}</button>` : "";
  const secondary = secondaryLabel && secondaryHref ? `<a class="btn-ghost" href="${secondaryHref}">${secondaryLabel}</a>` : "";
  return `<div class="empty-state empty-state-rich"><span class="empty-state-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${icons[icon] || icons.books}</svg></span><div><h2>${title}</h2><p>${body}</p></div>${primary || secondary ? `<div class="empty-state-actions">${primary}${secondary}</div>` : ""}</div>`;
}

export function searchEmptyState(query, subject) {
  return emptyState({
    icon: "search",
    title: `No ${esc(subject)} found`,
    body: `Nothing matched “${esc(query)}”. Check the spelling or clear the search to see all ${esc(subject)}.`,
    actionLabel: "Clear search",
    action: "clear-search",
  });
}

export function skeletonRows(count = 5) {
  return `<div class="skeleton-list" aria-hidden="true">${Array.from({ length: count }, () => '<div class="skeleton-row"><span class="skeleton-block skeleton-avatar"></span><span class="skeleton-lines"><i></i><i></i></span><span class="skeleton-block skeleton-pill"></span></div>').join("")}</div><span class="sr-only">Loading…</span>`;
}

export function setSurfaceState(element, state) {
  const surface = element?.closest(".table-card, .collection-panel, .data-surface, .card");
  if (!surface) return;
  surface.dataset.state = state;
}