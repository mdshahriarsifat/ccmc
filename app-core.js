(function () {
  "use strict";

  const config = window.CCMC_CONFIG || {};
  const configured = Boolean(
    window.supabase &&
    /^https:\/\//.test(config.supabaseUrl || "") &&
    !String(config.supabaseUrl).includes("YOUR-PROJECT-REF") &&
    config.supabaseAnonKey &&
    !String(config.supabaseAnonKey).includes("YOUR_SUPABASE")
  );

  const client = configured
    ? window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      })
    : null;

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  }

  function showMessage(target, message, type = "info") {
    const element = typeof target === "string" ? document.querySelector(target) : target;
    if (!element) return;
    element.textContent = message;
    element.className = `ccmc-message ${type}`;
    element.hidden = false;
  }

  function clearMessage(target) {
    const element = typeof target === "string" ? document.querySelector(target) : target;
    if (!element) return;
    element.textContent = "";
    element.hidden = true;
  }

  function fileExtension(file) {
    const name = (file && file.name) || "upload";
    const ext = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
    return ["jpg", "jpeg", "png", "webp", "pdf"].includes(ext) ? ext : "jpg";
  }

  async function uploadPublicFile(file, folder) {
    if (!client) throw new Error("The website backend has not been configured yet.");
    const path = `${folder}/${crypto.randomUUID()}.${fileExtension(file)}`;
    const { error } = await client.storage.from("ccmc-public").upload(path, file, {
      cacheControl: "3600", upsert: false, contentType: file.type || undefined
    });
    if (error) throw error;
    const { data } = client.storage.from("ccmc-public").getPublicUrl(path);
    return { path, url: data.publicUrl };
  }

  window.CCMC = {
    supabase: client,
    isConfigured: configured,
    escapeHtml,
    formatDate,
    showMessage,
    clearMessage,
    uploadPublicFile
  };
})();
