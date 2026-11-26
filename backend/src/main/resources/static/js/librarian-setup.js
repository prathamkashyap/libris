/** Librarian invitation acceptance page. Reads token from URL hash and POSTs to /api/librarian-invitations/accept. */
import { requestJson } from "/js/api/http.js";

const form = document.getElementById("setupFormEl");
const alert = document.getElementById("setupAlert");
const submitBtn = document.getElementById("setupSubmit");
const passwordInput = document.getElementById("setupPassword");
const confirmInput = document.getElementById("setupConfirm");
const passwordError = document.getElementById("setupPasswordError");
const confirmError = document.getElementById("setupConfirmError");
const successPanel = document.getElementById("setupSuccess");
const invalidPanel = document.getElementById("setupInvalid");
const setupFormPanel = document.getElementById("setupForm");

function getToken() {
  const hash = window.location.hash.replace(/^#/, "");
  const params = new URLSearchParams(hash);
  return params.get("token") || "";
}

function showAlert(message, type = "error") {
  if (!alert) return;
  alert.className = `au-alert au-alert-${type}`;
  alert.textContent = message;
  alert.hidden = false;
}

function clearErrors() {
  if (passwordError) passwordError.textContent = "";
  if (confirmError) confirmError.textContent = "";
  if (alert) alert.hidden = true;
}

async function fetchCsrf() {
  try {
    await requestJson("/api/auth/csrf");
  } catch {
    // CSRF fetch failure is non-fatal; the cookie may already be set.
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  const token = getToken();
  if (!token) {
    if (setupFormPanel) setupFormPanel.hidden = true;
    if (invalidPanel) invalidPanel.hidden = false;
    return;
  }
  await fetchCsrf();

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearErrors();
      const password = passwordInput?.value || "";
      const confirm = confirmInput?.value || "";
      let valid = true;
      if (password.length < 8) {
        if (passwordError) passwordError.textContent = "Password must be at least 8 characters.";
        valid = false;
      }
      if (password !== confirm) {
        if (confirmError) confirmError.textContent = "Passwords do not match.";
        valid = false;
      }
      if (!valid) return;

      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Activating…"; }
      try {
        await requestJson("/api/librarian-invitations/accept", {
          method: "POST",
          body: JSON.stringify({ token, password }),
        });
        if (setupFormPanel) setupFormPanel.hidden = true;
        if (successPanel) successPanel.hidden = false;
      } catch (err) {
        const msg = err?.message || "Something went wrong. The link may have expired.";
        if (msg.toLowerCase().includes("invalid") || msg.toLowerCase().includes("expired")) {
          if (setupFormPanel) setupFormPanel.hidden = true;
          if (invalidPanel) invalidPanel.hidden = false;
        } else {
          showAlert(msg);
        }
      } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Activate account"; }
      }
    });
  }
});
