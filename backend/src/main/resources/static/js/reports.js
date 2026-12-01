import "/js/page-auth.js";
import { reportApi } from "/js/api/report-api.js";

const reportUrls = {
  borrowing: () => reportApi.borrowingUrl(fromInput?.value || "", toInput?.value || ""),
  inventory: () => reportApi.inventoryUrl(),
  overdue: () => reportApi.overdueUrl(),
  students: () => reportApi.studentsUrl(),
};
const fromInput = document.getElementById("reportFrom");
const toInput = document.getElementById("reportTo");
const rangeError = document.getElementById("reportRangeError");
const reportStatus = document.getElementById("reportStatus");
const circulationLink = document.querySelector('[data-report="borrowing"]');

function updateCirculationLink() {
  const from = fromInput?.value || "";
  const to = toInput?.value || "";
  const partial = Boolean(from) !== Boolean(to);
  const reversed = Boolean(from && to && from > to);
  const invalid = partial || reversed;
  if (rangeError) {
    rangeError.hidden = !invalid;
    rangeError.textContent = partial
      ? "Choose both dates, or leave both blank to export all borrowing records."
      : "Choose an end date on or after the start date.";
  }
  fromInput?.setAttribute("aria-invalid", String(partial || reversed));
  toInput?.setAttribute("aria-invalid", String(partial || reversed));
  if (circulationLink) {
    circulationLink.href = reportApi.borrowingUrl(invalid ? "" : from, invalid ? "" : to);
    circulationLink.setAttribute("aria-disabled", String(invalid));
    circulationLink.tabIndex = invalid ? -1 : 0;
  }
  if (reportStatus) reportStatus.textContent = invalid
    ? "End date must be on or after the start date."
    : "Circulation report date range updated.";
}

document.querySelectorAll("[data-report][data-format='csv']").forEach(link => {
  const createUrl = reportUrls[link.dataset.report];
  if (!createUrl) return;
  if (link.dataset.report !== "borrowing") link.href = createUrl();
  link.addEventListener("click", event => {
    if (link.getAttribute("aria-disabled") === "true") {
      event.preventDefault();
      toInput?.focus();
    }
  });
});

fromInput?.addEventListener("input", updateCirculationLink);
toInput?.addEventListener("input", updateCirculationLink);
updateCirculationLink();
