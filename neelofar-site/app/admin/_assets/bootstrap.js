window.CMS_MANUAL_INIT = true;

// Decap's proxy backend uses this UI marker to restore its editor view.
// The marker grants no access. Only the server can issue the session cookie.
localStorage.setItem("decap-cms-user", JSON.stringify({ backendName: "proxy" }));

document.querySelector('form[action="/api/admin-logout"]').addEventListener("submit", () => {
  localStorage.removeItem("decap-cms-user");
});

window.addEventListener("pageshow", (event) => {
  if (event.persisted) window.location.reload();
});
