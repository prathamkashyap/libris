import { analyticsApi } from "/js/api/analytics-api.js";
import { borrowApi } from "/js/api/borrow-api.js";
import { authApi } from "/js/api/auth-api.js";
import { studentDashboardApi } from "/js/api/student-dashboard-api.js";
import { setCurrentUser } from "/js/api/http.js";
import { esc } from "/js/utils/esc.js";
import { emptyState, skeletonRows } from "/js/utils/states.js";

function fmtNum(n) {
  if (n >= 1000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + "k";
  return String(n);
}

document.addEventListener("DOMContentLoaded", async () => {
  let user;
  try {
    await authApi.csrf();
    user = await authApi.me();
    setCurrentUser(user);
    const name = user.name || user.username || "there";
    const greeting = document.getElementById("dashboardGreeting");
    if (greeting) {
      const hour = new Date().getHours();
      const time = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
      greeting.textContent = `${time}, ${esc(name)}.`;
    }
  } catch {}

  const role = (user?.role || "").toUpperCase();
  if (role === "STUDENT") {
    loadStudentDashboard();
  } else {
    loadAdminDashboard();
  }
});

async function loadStudentDashboard() {
  try {
    const data = await studentDashboardApi.getDashboard();

    const el = id => document.getElementById(id);

    const borrowedEl = el("statBorrowed");
    if (borrowedEl) borrowedEl.textContent = String(data.currentBorrows?.length || 0);

    const sub = document.getElementById("dashboardSub");
    if (sub) {
      const count = data.currentBorrows?.length || 0;
      sub.textContent = count === 0
        ? "You have no active borrows."
        : `You have ${count} active borrow${count === 1 ? "" : "s"}.`;
    }

    const recentList = document.getElementById("recentBorrowsList");
    if (recentList && data.currentBorrows?.length > 0) {
      recentList.innerHTML = data.currentBorrows.slice(0, 5).map(r => {
        return `<div class="activity-row"><span class="dot dot-out"></span><div><b>${esc(r.itemTitle)}</b> — borrowed ${r.borrowDate}<small>${esc(r.status)}</small></div></div>`;
      }).join("");
    } else if (recentList) {
      recentList.innerHTML = emptyState({ icon: "circulation", title: "No active borrows", body: "Items you borrow will appear here with their due dates." });
    }

    // Hide admin-only dashboard sections
    ["statBooks", "statStudents", "statAvailable", "statOverdue", "statOverdueDelta", "overdueList"].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        const card = el.closest(".stat-card") || el.closest(".card");
        if (card) card.style.display = "none";
      }
    });
  } catch (err) {
    console.error("Student dashboard load error:", err);
    const sub = document.getElementById("dashboardSub");
    if (sub) sub.textContent = "Could not load dashboard data.";
  }
}

async function loadAdminDashboard() {
  try {
    const [stats, overdueData, recordsData] = await Promise.all([
      analyticsApi.dashboard(),
      analyticsApi.overdue(),
      borrowApi.list(0, 10)
    ]);

    const el = id => document.getElementById(id);

    const booksEl = el("statBooks");
    const studentsEl = el("statStudents");
    const borrowedEl = el("statBorrowed");
    const availableEl = el("statAvailable");
    const overdueEl = el("statOverdue");

    if (booksEl) booksEl.textContent = fmtNum(stats.totalBooks);
    if (studentsEl) studentsEl.textContent = fmtNum(stats.totalStudents);
    if (borrowedEl) borrowedEl.textContent = fmtNum(stats.borrowedBooks);
    if (availableEl) availableEl.textContent = fmtNum(stats.availableBooks);
    if (overdueEl) {
      overdueEl.textContent = String(stats.overdueCount);
      const delta = el("statOverdueDelta");
      if (delta) delta.textContent = stats.overdueCount > 0 ? `${stats.overdueCount} need attention` : "All clear";
    }
    const booksDelta = el("statBooksDelta");
    const studentsDelta = el("statStudentsDelta");
    const borrowedDelta = el("statBorrowedDelta");
    const availableDelta = el("statAvailableDelta");
    if (booksDelta) booksDelta.textContent = stats.totalBooks === 0 ? "Catalog is empty" : "Cataloged titles";
    if (studentsDelta) studentsDelta.textContent = stats.totalStudents === 0 ? "No accounts yet" : "Active accounts";
    if (borrowedDelta) borrowedDelta.textContent = stats.borrowedBooks === 0 ? "No items issued" : "Currently issued";
    if (availableDelta) availableDelta.textContent = stats.totalBooks === 0 ? "Add catalog titles" : stats.availableBooks === 0 ? "None ready to issue" : "Ready to issue";

    const sub = document.getElementById("dashboardSub");
    if (sub) {
      sub.textContent = stats.totalBooks === 0
        ? "Your workspace is ready. Add the first catalog title to begin."
        : `${fmtNum(stats.borrowedBooks)} volumes checked out, ${fmtNum(stats.availableBooks)} available.`;
    }

    const records = recordsData.content || [];
    const recentList = document.getElementById("recentBorrowsList");
    if (recentList && records.length > 0) {
      recentList.innerHTML = records.slice(0, 5).map(r => {
        const isReturn = r.status === "RETURNED";
        const dotClass = isReturn ? "dot-in" : "dot-out";
        const action = isReturn ? "returned" : "borrowed";
        return `<div class="activity-row"><span class="dot ${dotClass}"></span><div><b>${esc(r.borrowerName)}</b> ${action} <i>${esc(r.itemTitle)}</i><small>${r.borrowDate}${r.returnDate ? " &mdash; " + r.returnDate : ""}</small></div></div>`;
      }).join("");
    } else if (recentList) {
      recentList.innerHTML = emptyState({ icon: "circulation", title: "No recent circulation", body: "New issues and returns will appear here as the library becomes active.", actionLabel: "Issue an item", action: "open-circulation" });
      recentList.querySelector('[data-empty-action="open-circulation"]')?.addEventListener("click", () => { window.location.href = "/borrow.html"; });
    }

    const overdueList = document.getElementById("overdueList");
    if (overdueList) {
      const items = overdueData.items || [];
      if (items.length > 0) {
        overdueList.innerHTML = items.slice(0, 5).map(r => {
          return `<div class="activity-row"><span class="dot dot-warn"></span><div><b>${esc(r.borrowerName)}</b> &mdash; <i>${esc(r.itemTitle)}</i>, ${r.daysOverdue} days late<small>Active borrow</small></div></div>`;
        }).join("");
      } else {
        overdueList.innerHTML = emptyState({ icon: "circulation", title: "All clear", body: "There are no overdue items requiring follow-up." });
      }
    }
  } catch (err) {
    console.error("Dashboard load error:", err);
    const sub = document.getElementById("dashboardSub");
    if (sub) sub.textContent = "Could not load dashboard data.";
    const recentList = document.getElementById("recentBorrowsList");
    if (recentList) recentList.innerHTML = '<div class="error-state"><h2>Dashboard unavailable</h2><p>Current activity could not be loaded. Refresh to try again.</p><button class="btn-ghost" type="button" data-retry>Retry</button></div>';
    recentList?.querySelector("[data-retry]")?.addEventListener("click", loadAdminDashboard);
  }
}
