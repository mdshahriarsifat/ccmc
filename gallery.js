(function () {
  "use strict";

  const { supabase, isConfigured, escapeHtml: esc, formatDate, showMessage } = window.CCMC;
  const grid = document.getElementById("publicGallery");
  const albumModal = document.getElementById("albumModal");
  const albumPhotoGrid = document.getElementById("albumPhotoGrid");
  const lightbox = document.getElementById("galleryLightbox");
  const lightboxImage = document.getElementById("lightboxImage");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxCounter = document.getElementById("lightboxCounter");
  const touchLayout = window.matchMedia("(hover: none), (pointer: coarse)").matches;

  let albums = [];
  let activeAlbum = null;
  let activePhotoIndex = 0;

  function groupByEvent(items) {
    const groups = new Map();
    (items || []).forEach((item) => {
      const titleKey = String(item.title || "Untitled event").trim().toLocaleLowerCase();
      const dateKey = String(item.event_date || "").slice(0, 10);
      const key = `${titleKey}::${dateKey}`;
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          title: item.title || "Untitled event",
          description: item.description || "",
          event_date: item.event_date || null,
          created_at: item.created_at || null,
          items: []
        });
      }
      const album = groups.get(key);
      if (!album.description && item.description) album.description = item.description;
      if (!album.created_at || (item.created_at && item.created_at > album.created_at)) album.created_at = item.created_at;
      album.items.push(item);
    });

    return Array.from(groups.values())
      .map((album) => ({
        ...album,
        items: album.items.sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))
      }))
      .sort((a, b) => new Date(b.created_at || b.event_date || 0) - new Date(a.created_at || a.event_date || 0));
  }

  function renderAlbums() {
    if (!albums.length) {
      grid.innerHTML = `<div class="empty-gallery-state"><i class="fas fa-camera"></i><h2>No event albums yet</h2><p>New club moments will be shared here.</p></div>`;
      return;
    }

    grid.innerHTML = albums.map((album, index) => {
      const previewItems = album.items.slice(0, 3);
      const date = formatDate(album.event_date || album.created_at);
      const stack = previewItems.map((item, stackIndex) => `
        <span class="album-stack-photo album-stack-photo-${stackIndex + 1}">
          <img src="${esc(item.image_url)}" alt="" loading="lazy">
        </span>`).join("");
      return `
        <button class="event-album" type="button" data-event-index="${index}" aria-expanded="false" aria-label="${esc(album.title)}, ${album.items.length} photos. Tap to preview, then tap again to open.">
          <span class="album-stack">${stack}</span>
          <span class="event-album-overlay"><strong>${esc(album.title)}</strong><small>${esc(date)} · ${album.items.length} ${album.items.length === 1 ? "photo" : "photos"}</small></span>
          <span class="event-album-count"><i class="fas fa-images"></i> ${album.items.length}</span>
        </button>`;
    }).join("");
  }

  async function loadGallery() {
    if (!isConfigured || !supabase) {
      grid.innerHTML = `<div class="empty-gallery-state"><i class="fas fa-camera"></i><h2>Gallery updates are coming soon</h2><p>CCMC publishers can add event albums and photographs from the management portal.</p></div>`;
      showMessage("#galleryStatus", "The live gallery will appear here after the Supabase backend is configured.", "info");
      return;
    }

    const { data, error } = await supabase
      .from("gallery_items")
      .select("id,title,description,image_url,event_date,created_at")
      .order("created_at", { ascending: false });

    if (error) {
      grid.innerHTML = `<div class="empty-gallery-state"><p>Gallery is temporarily unavailable.</p></div>`;
      showMessage("#galleryStatus", error.message, "warning");
      return;
    }

    albums = groupByEvent(data || []);
    renderAlbums();
  }

  function openAlbum(index) {
    activeAlbum = albums[index];
    if (!activeAlbum) return;

    document.getElementById("albumModalTitle").textContent = activeAlbum.title;
    document.getElementById("albumModalMeta").textContent = `${formatDate(activeAlbum.event_date || activeAlbum.created_at)} · ${activeAlbum.items.length} ${activeAlbum.items.length === 1 ? "photo" : "photos"}`;
    document.getElementById("albumModalDescription").textContent = activeAlbum.description || "";
    albumPhotoGrid.innerHTML = activeAlbum.items.map((item, photoIndex) => `
      <button class="album-photo" type="button" data-photo-index="${photoIndex}" aria-label="Open photo ${photoIndex + 1}">
        <img src="${esc(item.image_url)}" alt="${esc(item.title || activeAlbum.title)}" loading="lazy">
      </button>`).join("");

    albumModal.classList.add("open");
    albumModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    const closeButton = albumModal.querySelector("[data-close-album]");
    if (closeButton) closeButton.focus({ preventScroll: true });
  }

  function closeAlbum() {
    closeLightbox();
    albumModal.classList.remove("open");
    albumModal.setAttribute("aria-hidden", "true");
    activeAlbum = null;
    document.body.classList.remove("modal-open");
  }

  function renderLightboxPhoto() {
    if (!activeAlbum) return;
    const item = activeAlbum.items[activePhotoIndex];
    if (!item) return;
    lightboxImage.src = item.image_url;
    lightboxImage.alt = `${activeAlbum.title} — photo ${activePhotoIndex + 1}`;
    lightboxCaption.innerHTML = `<strong>${esc(activeAlbum.title)}</strong>${item.description ? `<p>${esc(item.description)}</p>` : ""}<small>${esc(formatDate(item.event_date || item.created_at || activeAlbum.event_date || activeAlbum.created_at))}</small>`;
    lightboxCounter.textContent = `${activePhotoIndex + 1} / ${activeAlbum.items.length}`;
  }

  function openLightbox(index) {
    if (!activeAlbum || !activeAlbum.items.length) return;
    activePhotoIndex = index;
    renderLightboxPhoto();
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    const closeButton = lightbox.querySelector("[data-close-lightbox]");
    if (closeButton) closeButton.focus({ preventScroll: true });
  }

  function closeLightbox() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
  }

  function moveLightbox(direction) {
    if (!activeAlbum || !activeAlbum.items.length) return;
    activePhotoIndex = (activePhotoIndex + direction + activeAlbum.items.length) % activeAlbum.items.length;
    renderLightboxPhoto();
  }

  grid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-event-index]");
    if (!button) return;

    const index = Number(button.dataset.eventIndex);
    if (touchLayout && !button.classList.contains("is-fanned")) {
      grid.querySelectorAll(".event-album.is-fanned").forEach((card) => {
        card.classList.remove("is-fanned");
        card.setAttribute("aria-expanded", "false");
      });
      button.classList.add("is-fanned");
      button.setAttribute("aria-expanded", "true");
      return;
    }
    openAlbum(index);
  });

  albumPhotoGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-photo-index]");
    if (!button) return;
    openLightbox(Number(button.dataset.photoIndex));
  });

  albumModal.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-album]")) closeAlbum();
  });

  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox || event.target.closest("[data-close-lightbox]")) closeLightbox();
    if (event.target.closest("[data-lightbox-prev]")) moveLightbox(-1);
    if (event.target.closest("[data-lightbox-next]")) moveLightbox(1);
  });

  document.addEventListener("keydown", (event) => {
    if (lightbox.classList.contains("open")) {
      if (event.key === "Escape") closeLightbox();
      if (event.key === "ArrowLeft") moveLightbox(-1);
      if (event.key === "ArrowRight") moveLightbox(1);
      return;
    }
    if (albumModal.classList.contains("open") && event.key === "Escape") closeAlbum();
  });

  loadGallery();
})();
