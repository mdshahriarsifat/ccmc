(function () {
  "use strict";
  const { supabase, isConfigured, escapeHtml: esc, formatDate, showMessage } = window.CCMC;
  const grid = document.getElementById("publicGallery");
  const lightbox = document.getElementById("galleryLightbox");
  async function loadGallery() {
    if (!isConfigured || !supabase) {
      grid.innerHTML = `<div class="empty-gallery-state"><i class="fas fa-camera"></i><h2>Gallery updates are coming soon</h2><p>CCMC publishers can add event photographs and captions from the management portal.</p></div>`;
      showMessage("#galleryStatus", "The live gallery will appear here after the Supabase backend is configured.", "info");
      return;
    }
    const { data, error } = await supabase.from("gallery_items").select("id,title,description,image_url,event_date,created_at").order("created_at", { ascending: false });
    if (error) {
      grid.innerHTML = `<div class="empty-gallery-state"><p>Gallery is temporarily unavailable.</p></div>`;
      showMessage("#galleryStatus", error.message, "warning"); return;
    }
    if (!data || !data.length) {
      grid.innerHTML = `<div class="empty-gallery-state"><i class="fas fa-camera"></i><h2>No photographs yet</h2><p>New club moments will be shared here.</p></div>`; return;
    }
    grid.innerHTML = data.map((item, index) => `<button class="gallery-post" type="button" data-gallery-index="${index}"><img src="${esc(item.image_url)}" alt="${esc(item.title)}" loading="lazy"><span class="gallery-post-overlay"><strong>${esc(item.title)}</strong><small>${esc(formatDate(item.event_date || item.created_at))}</small></span></button>`).join("");
    grid._items = data;
  }
  grid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-gallery-index]"); if (!button || !grid._items) return;
    const item = grid._items[Number(button.dataset.galleryIndex)]; if (!item) return;
    document.getElementById("lightboxImage").src = item.image_url;
    document.getElementById("lightboxCaption").innerHTML = `<strong>${esc(item.title)}</strong>${item.description ? `<p>${esc(item.description)}</p>` : ""}<small>${esc(formatDate(item.event_date || item.created_at))}</small>`;
    lightbox.classList.add("open"); lightbox.setAttribute("aria-hidden", "false"); document.body.classList.add("modal-open");
  });
  function close() { lightbox.classList.remove("open"); lightbox.setAttribute("aria-hidden", "true"); document.body.classList.remove("modal-open"); }
  lightbox.addEventListener("click", (event) => { if (event.target === lightbox || event.target.closest("[data-close-lightbox]")) close(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") close(); });
  loadGallery();
})();
