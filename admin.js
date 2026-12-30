(function () {
  "use strict";
  const C = window.CCMC;
  const db = C.supabase;
  const $ = (id) => document.getElementById(id);
  let currentRole = null;
  let currentUser = null;
  let allMembers = [];

  const status = (id, message, type = "info") => C.showMessage($(id), message, type);
  const clear = (id) => C.clearMessage($(id));
  const esc = C.escapeHtml;

  function setLoggedIn(role, user) {
    currentRole = role;
    currentUser = user;
    $("loginPanel").hidden = true;
    $("dashboardPanel").hidden = false;
    $("welcomeRole").textContent = `Signed in as ${user.email} · ${role === "admin" ? "Administrator" : "Publisher"}`;
    document.querySelectorAll(".dashboard-tab").forEach((button) => {
      const allowed = button.dataset.role.split(",").includes(role);
      button.hidden = !allowed;
    });
    document.querySelectorAll(".dashboard-panel").forEach((panel) => { panel.hidden = true; });
    const firstPanel = role === "admin" ? "membersPanel" : "noticesPanel";
    $(firstPanel).hidden = false;
    document.querySelectorAll(".dashboard-tab").forEach((button) => button.classList.toggle("active", button.dataset.panel === firstPanel));
    if (role === "admin") { loadMembers(); loadApplications(); }
    loadNotices(); loadGallery();
  }

  async function signIn(email, password) {
    if (!db) throw new Error("Backend is not configured. Add your Supabase URL and public anon key to app-config.js, then run supabase/setup.sql.");
    const { data, error } = await db.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const { data: profile, error: profileError } = await db.from("profiles").select("role").eq("id", data.user.id).single();
    if (profileError || !profile || !["admin", "publisher"].includes(profile.role)) {
      await db.auth.signOut();
      throw new Error("This account has no CCMC dashboard role. Ask the project administrator to assign admin or publisher access.");
    }
    setLoggedIn(profile.role, data.user);
  }

  async function restoreSession() {
    if (!db) return;
    const { data } = await db.auth.getSession();
    if (!data.session) return;
    const { data: profile } = await db.from("profiles").select("role").eq("id", data.session.user.id).single();
    if (profile && ["admin", "publisher"].includes(profile.role)) setLoggedIn(profile.role, data.session.user);
    else await db.auth.signOut();
  }

  function switchPanel(panelId) {
    document.querySelectorAll(".dashboard-panel").forEach((panel) => { panel.hidden = panel.id !== panelId; });
    document.querySelectorAll(".dashboard-tab").forEach((button) => button.classList.toggle("active", button.dataset.panel === panelId));
  }

  async function loadMembers() {
    if (!db) return;
    const { data, error } = await db.from("members").select("*").order("category").order("sort_order");
    if (error) { $("adminMemberList").textContent = error.message; return; }
    allMembers = data || [];
    $("adminMemberList").innerHTML = allMembers.length ? allMembers.map((member) => `<div class="admin-record-row"><div><strong>${esc(member.full_name)}</strong><small>${esc(member.category)} · ${esc(member.position || "")}</small></div><div class="record-actions"><button class="small-action" type="button" data-edit-member="${esc(member.id)}">Edit</button><button class="small-action danger" type="button" data-delete-member="${esc(member.id)}" aria-label="Delete ${esc(member.full_name)}"><i class="fas fa-trash"></i></button></div></div>`).join("") : `<p class="profile-muted">No profiles in the database yet. Seed the current team from the setup SQL or add a profile here.</p>`;
  }

  function parseLines(text) { return String(text || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean); }
  function parsePersonalDetails(text) {
    const result = {};
    parseLines(text).forEach((line) => {
      const split = line.indexOf(":");
      if (split > 0) result[line.slice(0, split).trim()] = line.slice(split + 1).trim();
    });
    return result;
  }

  function resetMemberForm() {
    $("memberForm").reset(); $("memberId").value = ""; $("memberOrder").value = "100"; $("memberPublished").checked = true;
    $("memberFormHeading").textContent = "Add a team profile"; $("saveMemberButton").textContent = "Save profile"; $("memberImagePreview").hidden = true; $("memberImagePreview").removeAttribute("src"); clear("memberMessage");
  }

  async function saveMember(event) {
    event.preventDefault(); clear("memberMessage");
    const id = $("memberId").value || null;
    const payload = {
      category: $("memberCategory").value,
      full_name: $("memberName").value.trim(),
      position: $("memberPosition").value.trim(),
      session: $("memberSession").value.trim() || null,
      whatsapp: $("memberWhatsapp").value.trim() || null,
      email: $("memberEmail").value.trim() || null,
      short_bio: $("memberBio").value.trim() || null,
      education: parseLines($("memberEducation").value),
      personal_details: parsePersonalDetails($("memberPersonal").value),
      club_view: $("memberClubView").value.trim() || null,
      sort_order: Number($("memberOrder").value || 100),
      is_published: $("memberPublished").checked
    };
    const file = $("memberImage").files[0];
    if (file) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 3 * 1024 * 1024) { status("memberMessage", "Use a JPG, PNG or WebP image up to 3 MB.", "error"); return; }
    }
    $("saveMemberButton").disabled = true; $("saveMemberButton").textContent = "Saving…";
    try {
      if (file) {
        const uploaded = await C.uploadPublicFile(file, "members");
        payload.image_url = uploaded.url; payload.image_path = uploaded.path;
      }
      let result;
      if (id) result = await db.from("members").update(payload).eq("id", id);
      else result = await db.from("members").insert(payload);
      if (result.error) throw result.error;
      status("memberMessage", "Team profile saved.", "success"); resetMemberForm(); await loadMembers();
    } catch (error) { status("memberMessage", error.message || "Could not save profile.", "error"); }
    finally { $("saveMemberButton").disabled = false; $("saveMemberButton").textContent = $("memberId").value ? "Update profile" : "Save profile"; }
  }

  function editMember(id) {
    const member = allMembers.find((item) => item.id === id); if (!member) return;
    $("memberId").value = member.id; $("memberCategory").value = member.category; $("memberName").value = member.full_name || "";
    $("memberPosition").value = member.position || ""; $("memberSession").value = member.session || ""; $("memberWhatsapp").value = member.whatsapp || "";
    $("memberEmail").value = member.email || ""; $("memberBio").value = member.short_bio || ""; $("memberClubView").value = member.club_view || "";
    $("memberEducation").value = Array.isArray(member.education) ? member.education.join("\n") : (member.education || "");
    $("memberPersonal").value = Object.entries(member.personal_details || {}).map(([key, value]) => `${key}: ${value}`).join("\n");
    $("memberOrder").value = member.sort_order ?? 100; $("memberPublished").checked = member.is_published !== false;
    $("memberImagePreview").hidden = !member.image_url; if (member.image_url) $("memberImagePreview").src = member.image_url;
    $("memberFormHeading").textContent = `Edit: ${member.full_name}`; $("saveMemberButton").textContent = "Update profile";
    switchPanel("membersPanel"); window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteMember(id) {
    const member = allMembers.find((item) => item.id === id); if (!member || !confirm(`Delete ${member.full_name} from the team directory?`)) return;
    const { error } = await db.from("members").delete().eq("id", id);
    if (error) alert(error.message); else await loadMembers();
  }

  async function loadNotices() {
    if (!db) return;
    const { data, error } = await db.from("notices").select("id,title,description,file_name,published_at").order("published_at", { ascending: false }).limit(12);
    if (error) { $("adminNoticeList").textContent = error.message; return; }
    $("adminNoticeList").innerHTML = (data || []).length ? data.map((item) => `<div class="admin-record-row"><div><strong>${esc(item.title)}</strong><small>${esc(C.formatDate(item.published_at))}${item.file_name ? ` · ${esc(item.file_name)}` : ""}</small></div></div>`).join("") : `<p class="profile-muted">No notices published yet.</p>`;
  }

  async function postNotice(event) {
    event.preventDefault(); clear("noticeMessage");
    const file = $("noticeFile").files[0];
    if (file && (!/^application\/pdf$|^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 8 * 1024 * 1024)) { status("noticeMessage", "Attachment must be a PDF or JPG/PNG/WebP image up to 8 MB.", "error"); return; }
    const button = $("noticeForm").querySelector("button[type=submit]"); button.disabled = true;
    try {
      let attachment = {};
      if (file) attachment = await C.uploadPublicFile(file, "notices");
      const { error } = await db.from("notices").insert({ title: $("noticeTitle").value.trim(), description: $("noticeDescription").value.trim(), file_url: attachment.url || null, file_path: attachment.path || null, file_name: file ? file.name : null, created_by: currentUser.id });
      if (error) throw error;
      $("noticeForm").reset(); status("noticeMessage", "Notice published successfully.", "success"); await loadNotices();
    } catch (error) { status("noticeMessage", error.message || "Could not publish notice.", "error"); }
    finally { button.disabled = false; }
  }

  async function loadGallery() {
    if (!db) return;
    const { data, error } = await db.from("gallery_items").select("id,title,image_url,event_date,created_at").order("created_at", { ascending: false }).limit(12);
    if (error) { $("adminGalleryList").textContent = error.message; return; }
    $("adminGalleryList").innerHTML = (data || []).length ? data.map((item) => `<div class="admin-record-row admin-gallery-row"><img src="${esc(item.image_url)}" alt=""><div><strong>${esc(item.title)}</strong><small>${esc(C.formatDate(item.event_date || item.created_at))}</small></div></div>`).join("") : `<p class="profile-muted">No gallery posts published yet.</p>`;
  }

  async function postGallery(event) {
    event.preventDefault(); clear("galleryMessage");
    const file = $("galleryImage").files[0];
    if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 8 * 1024 * 1024) { status("galleryMessage", "Choose a JPG, PNG or WebP image up to 8 MB.", "error"); return; }
    const button = $("galleryForm").querySelector("button[type=submit]"); button.disabled = true;
    try {
      const uploaded = await C.uploadPublicFile(file, "gallery");
      const { error } = await db.from("gallery_items").insert({ title: $("galleryTitle").value.trim(), description: $("galleryDescription").value.trim() || null, image_url: uploaded.url, image_path: uploaded.path, event_date: $("galleryDate").value || null, created_by: currentUser.id });
      if (error) throw error;
      $("galleryForm").reset(); $("galleryImagePreview").hidden = true; status("galleryMessage", "Gallery post published.", "success"); await loadGallery();
    } catch (error) { status("galleryMessage", error.message || "Could not publish gallery post.", "error"); }
    finally { button.disabled = false; }
  }

  async function loadApplications() {
    if (!db || currentRole !== "admin") return;
    const container = $("applicationList"); container.innerHTML = "<p>Loading applications…</p>";
    const { data, error } = await db.from("membership_applications").select("*").order("created_at", { ascending: false }).limit(100);
    if (error) { container.textContent = error.message; return; }
    if (!data || !data.length) { container.innerHTML = `<p class="profile-muted">No membership applications have been submitted yet.</p>`; return; }
    const records = await Promise.all(data.map(async (app) => {
      let photoUrl = "", pdfUrl = "";
      if (app.photo_path) { const signed = await db.storage.from("membership-photos").createSignedUrl(app.photo_path, 3600); photoUrl = signed.data?.signedUrl || ""; }
      if (app.pdf_path) { const signed = await db.storage.from("membership-pdfs").createSignedUrl(app.pdf_path, 3600); pdfUrl = signed.data?.signedUrl || ""; }
      return { app, photoUrl, pdfUrl };
    }));
    container.innerHTML = records.map(({ app, photoUrl, pdfUrl }) => `<details class="application-record"><summary><span><strong>${esc(app.full_name)}</strong><small>${esc(app.form_number || "Application")} · ${esc(C.formatDate(app.created_at))}</small></span><i class="fas fa-chevron-down"></i></summary>
      <div class="application-record-body">${photoUrl ? `<img class="application-photo" src="${esc(photoUrl)}" alt="Passport photo of ${esc(app.full_name)}">` : ""}
      <div class="application-facts"><p><b>Father:</b> ${esc(app.father_name || "—")} <b>Mother:</b> ${esc(app.mother_name || "—")}</p><p><b>Date of birth:</b> ${esc(app.date_of_birth || "—")} <b>Gender:</b> ${esc(app.gender || "—")}</p><p><b>Religion:</b> ${esc(app.religion || "—")} <b>Blood group:</b> ${esc(app.blood_group || "—")}</p><p><b>Email:</b> ${esc(app.email || "—")} <b>WhatsApp:</b> ${esc(app.mobile_whatsapp || "—")}</p><p><b>Institution:</b> ${esc(app.institution || "—")} <b>Department:</b> ${esc(app.department || "—")}</p><p><b>Session:</b> ${esc(app.academic_session || "—")} <b>Class:</b> ${esc(app.class_name || "—")} <b>Class roll:</b> ${esc(app.class_roll || "—")}</p><p><b>Registration no.:</b> ${esc(app.registration_number || "—")}</p><p><b>Skills:</b> ${esc(app.skills || "—")}</p><p><b>Why CCMC:</b> ${esc(app.motivation || "—")}</p><p><b>Signature:</b> ${esc(app.applicant_signature || "—")} · ${esc(app.signature_date || "")}</p>
      ${pdfUrl ? `<a class="btn application-download" href="${esc(pdfUrl)}" target="_blank" rel="noopener"><i class="fas fa-file-pdf"></i> Open submitted PDF</a>` : ""}</div></div></details>`).join("");
  }

  $("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault(); C.clearMessage($("loginMessage"));
    try { await signIn($("loginEmail").value.trim(), $("loginPassword").value); }
    catch (error) { status("loginMessage", error.message || "Login failed.", "error"); }
  });
  $("logoutButton").addEventListener("click", async () => { if (db) await db.auth.signOut(); currentRole = null; $("dashboardPanel").hidden = true; $("loginPanel").hidden = false; });
  document.querySelectorAll(".dashboard-tab").forEach((button) => button.addEventListener("click", () => switchPanel(button.dataset.panel)));
  $("memberForm").addEventListener("submit", saveMember); $("resetMemberButton").addEventListener("click", resetMemberForm); $("refreshMembers").addEventListener("click", loadMembers);
  $("adminMemberList").addEventListener("click", (event) => { const edit = event.target.closest("[data-edit-member]"); const del = event.target.closest("[data-delete-member]"); if (edit) editMember(edit.dataset.editMember); if (del) deleteMember(del.dataset.deleteMember); });
  $("noticeForm").addEventListener("submit", postNotice); $("galleryForm").addEventListener("submit", postGallery); $("refreshApplications").addEventListener("click", loadApplications);
  $("memberImage").addEventListener("change", (event) => previewImage(event, "memberImagePreview")); $("galleryImage").addEventListener("change", (event) => previewImage(event, "galleryImagePreview"));

  function previewImage(event, imageId) {
    const file = event.target.files[0]; const image = $(imageId); if (!file) { image.hidden = true; return; }
    image.src = URL.createObjectURL(file); image.hidden = false;
  }

  if (!db) status("loginMessage", "Setup required: configure app-config.js and run the SQL file in supabase/setup.sql before creating admin accounts.", "warning");
  restoreSession().catch((error) => console.warn("Could not restore dashboard session", error));
})();
