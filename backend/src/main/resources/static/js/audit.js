import { authApi } from "/js/api/auth-api.js";
import { auditApi } from "/js/api/audit-api.js";
import { setCurrentUser } from "/js/api/http.js";
import { esc } from "/js/utils/esc.js";
import { emptyState, skeletonRows, setSurfaceState } from "/js/utils/states.js";
import { renderPagination, renderPageInfo } from "/js/utils/pagination.js";

const form = document.getElementById("auditFilters");
const content = document.getElementById("auditContent");
const footer = document.getElementById("auditFooter");
const pageInfo = document.getElementById("auditPageInfo");
const pager = document.getElementById("auditPager");
const statusText = document.getElementById("auditStatus");
const state = { page: 0, size: 20, totalPages: 0, filters: {} };

function showRestricted() {
  if (!content) return;
  setSurfaceState(content, "restricted");
  content.innerHTML = emptyState({
    icon: "lock",
    title: "Staff access required",
    body: "The audit log is available to administrators and librarians.",
    secondaryLabel: "Open dashboard",
    secondaryHref: "/index.html",
  });
  if (form) form.hidden = true;
  if (footer) footer.hidden = true;
  if (statusText) statusText.textContent = "Staff access required.";
}

function showLoading() {
  if (!content) return;
  setSurfaceState(content, "loading");
  content.innerHTML = skeletonRows(6);
  if (footer) footer.hidden = true;
  if (statusText) statusText.textContent = "Loading audit records.";
}

function showError(message) {
  if (!content) return;
  setSurfaceState(content, "error");
  content.innerHTML = `<div class="error-state"><h2>Audit log unavailable</h2><p>${esc(message)}</p><button class="btn-ghost" type="button" data-retry>Try again</button></div>`;
  content.querySelector("[data-retry]")?.addEventListener("click", loadAudit);
  if (footer) footer.hidden = true;
  if (statusText) statusText.textContent = "Audit records could not be loaded.";
}

function showEmpty() {
  if (!content) return;
  setSurfaceState(content, "empty");
  content.innerHTML = emptyState({
    icon: "chart",
    title: Object.values(state.filters).some(Boolean) ? "No matching audit entries" : "No audit entries yet",
    body: Object.values(state.filters).some(Boolean) ? "Try widening the date range or clearing one of the filters." : "Recorded account, catalogue, and circulation actions will appear here.",
  });
  if (footer) footer.hidden = true;
  if (statusText) statusText.textContent = "No audit entries found.";
}

function formatTimestamp(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? esc(value) : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function renderRows(data) {
  const rows = data.content || [];
  if (!rows.length) {
    showEmpty();
    return;
  }
  const body = rows.map(entry => `<tr>
    <td data-label="When">${formatTimestamp(entry.timestamp)}</td>
    <td data-label="Account"><strong>${esc(entry.actorUsername || "Unknown account")}</strong><small class="audit-secondary">${esc(entry.actorRole || "")}</small></td>
    <td data-label="Action"><span class="badge ${entry.action === "DELETE" || entry.action === "FAILED_LOGIN" ? "badge-warn" : "badge-muted"}">${esc(entry.action || "—")}</span></td>
    <td data-label="Record">${esc(entry.entityType || "—")}${entry.entityId !== null && entry.entityId !== undefined ? ` <span class="mono">#${esc(entry.entityId)}</span>` : ""}</td>
    <td data-label="Details">${esc(entry.description || "—")}</td>
  </tr>`).join("");
  content.innerHTML = `<table class="audit-table"><thead><tr><th scope="col">When</th><th scope="col">Account</th><th scope="col">Action</th><th scope="col">Record</th><th scope="col">Details</th></tr></thead><tbody>${body}</tbody></table>`;
  setSurfaceState(content, "ready");
  const number = Number(data.number || 0);
  const size = Number(data.size || state.size);
  const totalElements = Number(data.totalElements || 0);
  state.page = number;
  state.totalPages = Number(data.totalPages || 0);
  if (pageInfo) renderPageInfo(pageInfo, number, size, totalElements);
  if (pager) renderPagination(pager, number, state.totalPages, page => {
    state.page = page;
    loadAudit();
  });
  if (footer) footer.hidden = state.totalPages <= 1;
  if (statusText) statusText.textContent = `${totalElements} audit entries loaded.`;
}

async function loadAudit() {
  showLoading();
  try {
    const data = await auditApi.list({ ...state.filters, page: state.page, size: state.size });
    renderRows(data);
  } catch (error) {
    showError(error.message || "Could not load the audit log.");
  }
}

function dateToInstant(value, endOfDay = false) {
  if (!value) return "";
  return new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}`).toISOString();
}

document.addEventListener("DOMContentLoaded", async () => {
  try {
    await authApi.csrf();
    const user = await authApi.me();
    setCurrentUser(user);
    if (!["ADMIN", "LIBRARIAN"].includes((user?.role || "").toUpperCase())) {
      showRestricted();
      return;
    }
  } catch (error) {
    showError(error.message || "Sign in with a staff account to view audit records.");
    return;
  }

  form?.addEventListener("submit", event => {
    event.preventDefault();
    const values = new FormData(form);
    const from = String(values.get("from") || "");
    const to = String(values.get("to") || "");
    if (from && to && from > to) {
      const toInput = form.elements.namedItem("to");
      toInput?.setCustomValidity("Choose a date on or after the start date.");
      toInput?.reportValidity();
      return;
    }
    form.elements.namedItem("to")?.setCustomValidity("");
    state.filters = {
      action: values.get("action"),
      entityType: values.get("entityType"),
      actorUsername: String(values.get("actorUsername") || "").trim(),
      from: dateToInstant(from),
      to: dateToInstant(to, true),
    };
    state.page = 0;
    loadAudit();
  });
  form?.elements.namedItem("to")?.addEventListener("input", event => event.currentTarget.setCustomValidity(""));
  document.getElementById("clearAuditFilters")?.addEventListener("click", () => {
    form?.reset();
    state.filters = {};
    state.page = 0;
    loadAudit();
  });
  await loadAudit();
});