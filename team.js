(function () {
  "use strict";
  const { supabase, escapeHtml: esc, isConfigured, showMessage } = window.CCMC;
  const grid = document.getElementById("teamGrid");
  const modal = document.getElementById("memberModal");
  const modalContent = document.getElementById("memberModalContent");
  let members = [];
  let activeCategory = location.hash === "#advisory" ? "advisor" : location.hash === "#former" ? "former" : location.hash === "#members" ? "member" : "executive";

  async function loadMembers() {
    let seed = [];
    let backendLoaded = false;
    if (isConfigured && supabase) {
      try {
        const { data, error } = await supabase.from("members").select("*").eq("is_published", true).order("sort_order", { ascending: true });
        if (!error && Array.isArray(data)) {
          members = data;
          backendLoaded = true;
        }
        if (error) console.warn("Team data could not be loaded from Supabase", error.message);
      } catch (error) { console.warn("Team query failed", error); }
    }
    if (!backendLoaded) {
      try {
        const response = await fetch("members-seed.json", { cache: "no-store" });
        if (response.ok) seed = await response.json();
      } catch (error) { console.warn("Could not load local team seed data", error); }
      members = seed;
    }
    if (!isConfigured) {
      showMessage("#teamStatus", "Showing the existing team list. Connect Supabase to manage profiles and publish additional details from the admin dashboard.", "info");
    } else if (!members.length) {
      showMessage("#teamStatus", "No published team profiles have been added yet.", "info");
    }
  }

  function detailList(value) {
    if (Array.isArray(value)) return value.filter(Boolean);
    if (typeof value === "string") return value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
    return [];
  }

  function renderCard(member) {
    const image = member.image_url || "images/logo.png";
    const role = member.position || (member.category === "advisor" ? "Advisor" : "Executive Member");
    return `<button class="team-member-card profile-card-button" type="button" data-member-id="${esc(member.id || member.full_name)}" aria-label="View profile of ${esc(member.full_name)}">
      <img src="${esc(image)}" alt="${esc(member.full_name)}" loading="lazy" onerror="this.src='images/logo.png'">
      <h3>${esc(member.full_name)}</h3><div class="role">${esc(role)}</div>
      ${member.session ? `<div class="session">${esc(member.session)}</div>` : ""}
      <span class="view-profile-link">View profile <i class="fas fa-arrow-right"></i></span>
    </button>`;
  }

  function render() {
    const filtered = members.filter((member) => member.category === activeCategory);
    if (activeCategory === "former" && !filtered.length) {
      grid.innerHTML = `<div class="empty-team-state"><i class="fas fa-users"></i><h2>Former members</h2><p>Former committee profiles will be added here when available.</p></div>`;
      return;
    }
    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-team-state"><h2>No profiles to display</h2><p>There are currently no published profiles in this category.</p></div>`;
      return;
    }
    grid.innerHTML = filtered.map(renderCard).join("");
  }

  function openMember(member) {
    const details = member.personal_details && typeof member.personal_details === "object" ? member.personal_details : {};
    const education = detailList(member.education);
    const whatsappDigits = String(member.whatsapp || "").replace(/[^0-9]/g, "");
    const detailRows = Object.entries(details).filter(([key, value]) => String(value ?? "").trim()).map(([key, value]) =>
      `<div class="profile-detail-row"><span>${esc(key.replace(/[_-]/g, " "))}</span><strong>${esc(value)}</strong></div>`
    ).join("");
    const educationMarkup = education.length ? `<ul>${education.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>` : `<p class="profile-muted">Education details have not been published yet.</p>`;
    const contactMarkup = whatsappDigits ? `<a class="btn profile-whatsapp" target="_blank" rel="noopener" href="https://wa.me/${esc(whatsappDigits)}"><i class="fab fa-whatsapp"></i> WhatsApp</a>` : "";
    modalContent.innerHTML = `<div class="profile-modal-header">
      <img src="${esc(member.image_url || "images/logo.png")}" alt="${esc(member.full_name)}" onerror="this.src='images/logo.png'">
      <div><span class="profile-category">${member.category === "advisor" ? "Advisory Panel" : member.category === "former" ? "Former Committee" : member.category === "member" ? "Club Members" : "Executive Committee"}</span>
      <h2 id="modalName">${esc(member.full_name)}</h2><p>${esc(member.position || "")}</p>${member.session ? `<small>${esc(member.session)}</small>` : ""}</div>
    </div>
    ${member.short_bio ? `<section class="profile-detail-section"><h3>About</h3><p>${esc(member.short_bio)}</p></section>` : ""}
    <section class="profile-detail-section"><h3>Education</h3>${educationMarkup}</section>
    ${detailRows ? `<section class="profile-detail-section"><h3>Personal & Professional Details</h3><div class="profile-detail-list">${detailRows}</div></section>` : ""}
    ${member.club_view ? `<section class="profile-detail-section club-view-quote"><h3>My views about CCMC</h3><blockquote>${esc(member.club_view)}</blockquote></section>` : ""}
    ${member.email || whatsappDigits ? `<section class="profile-detail-section"><h3>Contact</h3><div class="profile-contact-links">${member.email ? `<a href="mailto:${esc(member.email)}"><i class="far fa-envelope"></i> ${esc(member.email)}</a>` : ""}${contactMarkup}</div></section>` : ""}
    ${!member.short_bio && !education.length && !detailRows && !member.club_view && !member.email && !whatsappDigits ? `<p class="profile-muted profile-empty-note">Additional biography, education, contact and club-view details have not been added by the club yet.</p>` : ""}`;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
  }

  function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  }

  document.querySelectorAll(".team-tab-btn").forEach((button) => button.addEventListener("click", () => {
    document.querySelectorAll(".team-tab-btn").forEach((item) => { item.classList.remove("active"); item.setAttribute("aria-selected", "false"); });
    button.classList.add("active"); button.setAttribute("aria-selected", "true");
    activeCategory = button.dataset.category;
    render();
  }));

  grid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-member-id]");
    if (!button) return;
    const member = members.find((item) => String(item.id || item.full_name) === button.dataset.memberId);
    if (member) openMember(member);
  });
  modal.addEventListener("click", (event) => { if (event.target.closest("[data-close-modal]")) closeModal(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && modal.classList.contains("open")) closeModal(); });

  const initialTab = document.querySelector(`.team-tab-btn[data-category="${activeCategory}"]`);
  if (initialTab) { document.querySelectorAll(".team-tab-btn").forEach((button) => { button.classList.toggle("active", button === initialTab); button.setAttribute("aria-selected", button === initialTab ? "true" : "false"); }); }

  loadMembers().then(render).catch((error) => {
    console.error(error);
    grid.innerHTML = `<div class="empty-team-state"><p>We could not load the team directory. Please try refreshing the page.</p></div>`;
  });
})();
