import { authApi } from "/js/api/auth-api.js";
import { studentDashboardApi } from "/js/api/student-dashboard-api.js";
import { setCurrentUser } from "/js/api/http.js";
import { esc } from "/js/utils/esc.js";
import { emptyState, skeletonRows, setSurfaceState } from "/js/utils/states.js";
import { renderPagination, renderPageInfo } from "/js/utils/pagination.js";

const content = document.getElementById("loansContent");
const surface = document.getElementById("loansSurface");
const footer = document.getElementById("loansFooter");
const filters = document.querySelector(".loan-filters");
const pageInfo = document.getElementById("loansPageInfo");
const pager = document.getElementById("loansPager");
const statusText = document.getElementById("loansStatus");
const state = { status: "", page: 0, size: 10, totalPages: 0 };

function showRestricted() {
  if (!content) return;
  setSurfaceState(content, "restricted");
  content.innerHTML = emptyState({
    icon: "lock",
    title: "Student account required",
    body: "Personal loan history is available when you sign in with a student account.",
    secondaryLabel: "Open dashboard",
    secondaryHref: "/index.html",
  });
  if (footer) footer.hidden = true;
  if (statusText) statusText.textContent = "Student account required.";
  if (filters) filters.hidden = true;
}

function showLoading() {
  if (!content) return;
  setSurfaceState(content, "loading");
  content.innerHTML = skeletonRows(5);
  if (footer) footer.hidden = true;
  if (statusText) statusText.textContent = "Loading loan records.";
}

function showEmpty() {
  if (!content) return;
  setSurfaceState(content, "empty");
  const label = state.status === "BORROWED" ? "active loans" : state.status === "RETURNED" ? "returned loans" : "loan history";
  content.innerHTML = emptyState({
    icon: "circulation",
    title: state.status === "BORROWED" ? "No active loans" : state.status === "RETURNED" ? "No returned loans yet" : "No loan history yet",
    body: state.status === "BORROWED" ? "Items currently checked out to you will appear here." : state.status === "RETURNED" ? "Items you return will be listed here." : "Your current and returned loans will appear here.",
  });
  if (footer) footer.hidden = true;
  if (statusText) statusText.textContent = `No ${label} found.`;
}

function showError(message) {
  if (!content) return;
  setSurfaceState(content, "error");
  content.innerHTML = `<div class="error-state"><h2>Loan history unavailable</h2><p>${esc(message)}</p><button class="btn-ghost" type="button" data-retry>Try again</button></div>`;
  content.querySelector("[data-retry]")?.addEventListener("click", loadLoans);
  if (footer) footer.hidden = true;
  if (statusText) statusText.textContent = "Loan history could not be loaded.";
}

function renderLoans(data) {
  const loans = data.content || [];
  const headers = ["Item", "Type", "Borrowed", "Due", "Returned", "Status"];
  const rows = loans.map(loan => {
    const returned = loan.status === "RETURNED";
    const statusClass = returned ? "badge-return" : "badge-out";
    const values = [loan.itemTitle || "Untitled item", loan.itemType || "—", loan.borrowDate || "—", loan.dueDate || "—", loan.returnDate || "—"];
    return `<tr>${values.map((value, index) => `<td data-label="${headers[index]}">${index === 0 ? `<strong>${esc(value)}</strong>` : esc(value)}</td>`).join("")}<td data-label="Status"><span class="badge ${statusClass}">${returned ? "Returned" : "Active"}</span></td></tr>`;
  }).join("");
  content.innerHTML = loans.length
    ? `<table class="loan-table"><thead><tr>${headers.map(title => `<th scope="col">${title}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>`
    : "";
  setSurfaceState(content, loans.length ? "ready" : "empty");
  if (!loans.length) {
    showEmpty();
    return;
  }
  const number = Number(data.number || 0);
  const size = Number(data.size || state.size);
  const totalElements = Number(data.totalElements || 0);
  state.page = number;
  state.totalPages = Number(data.totalPages || 0);
  if (pageInfo) renderPageInfo(pageInfo, number, size, totalElements);
  if (pager) renderPagination(pager, number, state.totalPages, page => {
    state.page = page;
    loadLoans();
  });
  if (footer) footer.hidden = state.totalPages <= 1;
  if (statusText) statusText.textContent = `${totalElements} loan records loaded.`;
}

async function loadLoans() {
  showLoading();
  try {
    const data = await studentDashboardApi.getBorrowHistory(state.status, state.page, state.size);
    renderLoans(data);
  } catch (error) {
    showError(error.message || "Could not load your loan history.");
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  try {
    await authApi.csrf();
    const user = await authApi.me();
    setCurrentUser(user);
    if ((user?.role || "").toUpperCase() !== "STUDENT") {
      showRestricted();
      return;
    }
  } catch (error) {
    showError(error.message || "Sign in to view your loan history.");
    return;
  }

  document.querySelectorAll("[data-status]").forEach(button => button.addEventListener("click", () => {
    state.status = button.dataset.status || "";
    state.page = 0;
    document.querySelectorAll("[data-status]").forEach(item => {
      const active = item === button;
      item.classList.toggle("chip-active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    loadLoans();
  }));
  await loadLoans();
});