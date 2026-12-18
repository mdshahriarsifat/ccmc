(function () {
  "use strict";
  const C = window.CCMC;
  const db = C.supabase;
  const form = document.getElementById("newPasswordForm");
  const status = document.getElementById("recoveryStatus");
  const message = document.getElementById("resetMessage");
  const button = document.getElementById("savePasswordButton");
  let recoverySessionReady = false;
  const landingHash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const landingQuery = new URLSearchParams(window.location.search);
  const isRecoveryReturn = landingHash.get("type") === "recovery" || landingQuery.get("type") === "recovery";

  function ready() {
    recoverySessionReady = true;
    status.textContent = "Your recovery link is valid. Choose a new password below.";
    form.hidden = false;
  }

  if (!db) {
    status.textContent = "The CCMC website is not connected to Supabase. Please contact the website administrator.";
    return;
  }

  // Supabase JS reads the one-time recovery token from the URL because
  // detectSessionInUrl is enabled in app-core.js.
  db.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY" && session) ready();
  });

  db.auth.getSession().then(({ data, error }) => {
    if (error) throw error;
    if (data.session && isRecoveryReturn) ready();
    else if (!recoverySessionReady) status.textContent = "This recovery link is invalid, expired, or has already been used. Request a fresh link from the CCMC login page.";
  }).catch((error) => {
    status.textContent = error.message || "Could not verify the recovery link. Request a fresh link.";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    C.clearMessage(message);
    if (!recoverySessionReady) {
      C.showMessage(message, "Your recovery link is not valid. Request a new one.", "error");
      return;
    }
    const password = document.getElementById("newPassword").value;
    const confirmation = document.getElementById("confirmPassword").value;
    if (password.length < 10) {
      C.showMessage(message, "Use a password with at least 10 characters.", "error");
      return;
    }
    if (password !== confirmation) {
      C.showMessage(message, "The two passwords do not match.", "error");
      return;
    }
    button.disabled = true;
    button.textContent = "Saving…";
    try {
      const { error } = await db.auth.updateUser({ password });
      if (error) throw error;
      await db.auth.signOut();
      C.showMessage(message, "Password updated successfully. You can now sign in with your new password.", "success");
      form.reset();
      status.textContent = "Password successfully changed.";
      window.setTimeout(() => { window.location.href = new URL("admin.html", window.location.href).href; }, 1800);
    } catch (error) {
      C.showMessage(message, error.message || "Could not update the password. Request a new recovery link.", "error");
    } finally {
      button.disabled = false;
      button.innerHTML = '<i class="fas fa-lock"></i> Save new password';
    }
  });
})();
