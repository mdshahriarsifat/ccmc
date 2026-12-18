(function () {
  "use strict";
  const C = window.CCMC;
  const form = document.getElementById("recoveryForm");
  const button = document.getElementById("recoveryButton");
  const message = document.getElementById("recoveryMessage");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    C.clearMessage(message);
    if (!C.supabase) {
      C.showMessage(message, "The CCMC website is not connected to Supabase yet. Please contact the website administrator.", "error");
      return;
    }
    button.disabled = true;
    button.textContent = "Sending…";
    try {
      const email = document.getElementById("recoveryEmail").value.trim();
      // Use the actual hosted site's path, not Supabase Dashboard's localhost default.
      const redirectTo = new URL("reset-password.html", window.location.href).href;
      const { error } = await C.supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw error;
      C.showMessage(message, "If an account exists for that email, a recovery link has been sent. Open the newest email on this device and use its link once.", "success");
      form.reset();
    } catch (error) {
      C.showMessage(message, error.message || "Could not send the recovery email. Please try again.", "error");
    } finally {
      button.disabled = false;
      button.innerHTML = '<i class="fas fa-paper-plane"></i> Send recovery email';
    }
  });
})();
