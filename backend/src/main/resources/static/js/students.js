import { studentsApi } from "/js/api/students-api.js";
import { authApi } from "/js/api/auth-api.js";
import { getCurrentUser, setCurrentUser } from "/js/api/http.js";
import { esc } from "/js/utils/esc.js";
import { toast } from "/js/utils/toast.js";
import { confirmDialog } from "/js/utils/confirm.js";
import { renderPagination, renderPageInfo } from "/js/utils/pagination.js";
import { openModal } from "/components/modal.js";
import { avatarMarkup } from "/js/utils/avatar.js";
import { emptyState, searchEmptyState, skeletonRows, setSurfaceState } from "/js/utils/states.js";
let state = { page: 0, size: 12, search: "", totalPages: 0, totalElements: 0, students: [], loading: false };

const gridEl = document.querySelector(".people-grid");
const searchInput = document.querySelector(".search input");
const pageInfoEl = document.createElement("div");
const pagerEl = document.createElement("div");
const tableFoot = document.createElement("div");

function canManage() {
  return ["ADMIN", "LIBRARIAN"].includes((getCurrentUser()?.role || "").toUpperCase());
}

function showStaffOnly() {
  document.querySelector(".toolbar")?.setAttribute("hidden", "");
  if (gridEl) gridEl.innerHTML = `<tr><td colspan="5">${emptyState({ icon: "lock", title: "Staff access required", body: "Student account management is available to library staff.", secondaryLabel: "Open dashboard", secondaryHref: "/index.html" })}</td></tr>`;
}

function setupFooter() {
  const parent = gridEl?.parentNode;
  if (!parent || parent.contains(tableFoot)) return;
  tableFoot.className = "table-foot";
  pageInfoEl.className = "muted";
  tableFoot.appendChild(pageInfoEl);
  tableFoot.appendChild(pagerEl);
  parent.appendChild(tableFoot);
}

function showLoading() {
  if (!gridEl) return;
  setSurfaceState(gridEl, "loading");
  gridEl.innerHTML = `<tr><td colspan="5" class="table-state">${skeletonRows(6)}</td></tr>`;
}

function showEmpty() {
  if (!gridEl) return;
  const markup = state.search
    ? searchEmptyState(state.search, "students")
    : emptyState({ icon: "people", title: "No students yet", body: "Student accounts will appear here once they are registered.", actionLabel: canManage() ? "Add student" : "", action: "add-student" });
  setSurfaceState(gridEl, "empty");
  gridEl.innerHTML = `<tr><td colspan="5">${markup}</td></tr>`;
  gridEl.querySelector('[data-empty-action="add-student"]')?.addEventListener("click", () => openStudentModal(null));
  gridEl.querySelector('[data-empty-action="clear-search"]')?.addEventListener("click", clearSearch);
}

function showError(msg) {
  if (!gridEl) return;
  setSurfaceState(gridEl, "error");
  gridEl.innerHTML = `<tr><td colspan="5"><div class="error-state"><h2>Students unavailable</h2><p>${esc(msg)}</p><button class="btn-ghost sm" type="button" data-retry>Try again</button></div></td></tr>`;
  gridEl.querySelector("[data-retry]")?.addEventListener("click", loadStudents);
}

async function loadStudents() {
  if (state.loading) return;
  state.loading = true;
  showLoading();
  try {
    const data = await studentsApi.list(state.page, state.size, state.search);
    state.students = data.content || [];
    state.totalPages = data.totalPages || 0;
    state.totalElements = data.totalElements || 0;
    setSurfaceState(gridEl, state.students.length ? "ready" : "empty");
    if (state.students.length === 0) { showEmpty(); }
    else { renderGrid(); }
    if (pageInfoEl) renderPageInfo(pageInfoEl, data.number, data.size, data.totalElements);
    if (pagerEl) renderPagination(pagerEl, data.number, data.totalPages, p => { state.page = p; loadStudents(); });
  } catch (err) {
    showError(err.message || "Failed to load students.");
  } finally {
    state.loading = false;
  }
}

function clearSearch() {
  state.search = "";
  state.page = 0;
  if (searchInput) { searchInput.value = ""; searchInput.focus(); }
  loadStudents();
}

function renderGrid() {
  if (!gridEl) return;
  gridEl.innerHTML = state.students.map(s => `
    <tr class="student-row" data-id="${s.id}" tabindex="0">
      <td data-label="Student"><div class="entity-cell">${avatarMarkup(s.name, "entity-avatar")}<span><a href="student-profile.html?id=${s.id}"><b>${esc(s.name)}</b></a><small>${esc(s.email || "No email on file")}</small></span></div></td>
      <td data-label="Username" class="mono">${esc(s.username || "—")}</td>
      <td data-label="Phone">${esc(s.phone || "—")}</td>
      <td data-label="Role"><span class="badge badge-muted">${esc(s.role || "Student")}</span></td>
      <td class="row-actions">${canManage() ? `<button class="btn-ghost sm edit-student" data-id="${s.id}" type="button">Edit</button><button class="btn-ghost sm delete-student" data-id="${s.id}" type="button">Delete</button>` : ""}</td>
    </tr>
  `).join("");

  gridEl.querySelectorAll(".student-row").forEach(card => card.addEventListener("click", e => {
    if (e.target.closest("button, a")) return;
    const id = card.dataset.id;
    if (id) window.location.href = `student-profile.html?id=${id}`;
  }));
  gridEl.querySelectorAll(".student-row").forEach(card => card.addEventListener("keydown", event => {
    if ((event.key === "Enter" || event.key === " ") && !event.target.closest("button")) {
      event.preventDefault();
      card.click();
    }
  }));
  gridEl.querySelectorAll(".edit-student").forEach(btn => btn.addEventListener("click", () => {
    const s = state.students.find(x => x.id === parseInt(btn.dataset.id));
    if (s) openStudentModal(s);
  }));
  gridEl.querySelectorAll(".delete-student").forEach(btn => btn.addEventListener("click", () => {
    deleteStudent(parseInt(btn.dataset.id));
  }));
}

function openStudentModal(student) {
  openModal('student', async (data) => {
    if (student) {
      await studentsApi.update(student.id, data);
      toast("Student updated.", "success");
    } else {
      await studentsApi.create(data);
      toast("Student added.", "success");
    }
    loadStudents();
  }, student);
}

async function deleteStudent(id) {
  const s = state.students.find(x => x.id === id);
  const ok = await confirmDialog(`Delete <strong>${esc(s ? s.name : "this student")}</strong>? This cannot be undone.`, "Delete");
  if (!ok) return;
  try { await studentsApi.delete(id); toast("Student deleted.", "success"); if (state.students.length === 1 && state.page > 0) state.page--; loadStudents(); }
  catch (err) { toast(err.message || "Failed to delete.", "error"); }
}

const addBtn = document.getElementById("addStudentBtn");

async function initAuth() {
  try { await authApi.csrf(); const u = await authApi.me(); setCurrentUser(u); } catch {}
}

let searchTimer;
document.addEventListener("DOMContentLoaded", async () => {
  await initAuth();
  if (!canManage()) {
    showStaffOnly();
    return;
  }
  if (addBtn) addBtn.hidden = false;
  setupFooter();
  if (searchInput) searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { state.search = searchInput.value.trim(); state.page = 0; loadStudents(); }, 300);
  });
  if (addBtn) addBtn.addEventListener("click", () => openStudentModal(null));
  loadStudents();
});
