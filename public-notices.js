(function () {
  "use strict";
  const list = document.getElementById("dynamicNotices");
  if (!list || !window.CCMC) return;
  const { supabase, isConfigured, escapeHtml: esc, formatDate, showMessage } = window.CCMC;
  async function load() {
    if (!isConfigured || !supabase) {
      list.innerHTML = `<li class="notice-item"><div><h4>Notices will appear here</h4><p>Connect the website backend, then a CCMC publisher can post notices from the management portal.</p></div></li>`;
      return;
    }
    const { data, error } = await supabase.from("notices").select("id,title,description,file_url,file_name,published_at").eq("is_published", true).order("published_at", { ascending: false }).limit(8);
    if (error) {
      list.innerHTML = `<li class="notice-item"><div><h4>Notice board temporarily unavailable</h4><p>Please check again later.</p></div></li>`;
      console.warn("Notice list error", error.message); return;
    }
    if (!data || !data.length) {
      list.innerHTML = `<li class="notice-item"><div><h4>No notices published yet</h4><p>New announcements from CCMC will be shared here.</p></div></li>`; return;
    }
    list.innerHTML = data.map((notice) => `<li class="notice-item"><div><h4>${esc(notice.title)}</h4><p>${esc(notice.description)}<br><small>${esc(formatDate(notice.published_at))}</small></p></div>${notice.file_url ? `<a class="notice-download" href="${esc(notice.file_url)}" target="_blank" rel="noopener">${esc(notice.file_name || "Open attachment")}</a>` : ""}</li>`).join("");
  }
  load();
})();
