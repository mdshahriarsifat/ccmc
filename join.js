(function () {
  "use strict";
  const C = window.CCMC;
  const db = C.supabase;
  const $ = (id) => document.getElementById(id);
  const form = $("membershipForm");
  let selectedPhoto = null;
  let currentPdfUrl = null;

  function localISODate() {
    const date = new Date();
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  }
  function newFormNumber() {
    const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
    return `CCMC-${new Date().getFullYear()}-${suffix}`;
  }
  $("formNumber").value = newFormNumber();
  $("applicationDate").value = localISODate();
  $("signatureDate").value = localISODate();
  $("dateOfBirth").max = localISODate();
  if (!db) status("Preview mode: the PDF can be generated on this device, but applications will not reach CCMC until the Supabase backend is configured.", "warning");

  function status(message, type = "info") { C.showMessage($("joinStatus"), message, type); }
  function getData() {
    const fd = new FormData(form);
    return {
      form_number: fd.get("formNumber"), application_date: fd.get("applicationDate"), full_name: String(fd.get("fullName") || "").trim(),
      father_name: String(fd.get("fatherName") || "").trim(), mother_name: String(fd.get("motherName") || "").trim(),
      date_of_birth: fd.get("dateOfBirth"), gender: fd.get("gender"), religion: String(fd.get("religion") || "").trim(),
      blood_group: fd.get("bloodGroup"), email: String(fd.get("email") || "").trim(), mobile_whatsapp: String(fd.get("mobileWhatsapp") || "").trim(),
      institution: fd.get("institution"), department: String(fd.get("department") || "").trim(), academic_session: String(fd.get("academicSession") || "").trim(),
      class_name: String(fd.get("className") || "").trim(), class_roll: String(fd.get("classRoll") || "").trim(),
      registration_number: String(fd.get("registrationNumber") || "").trim(), skills: String(fd.get("skills") || "").trim(),
      motivation: String(fd.get("motivation") || "").trim(), applicant_signature: String(fd.get("applicantSignature") || "").trim(),
      signature_date: fd.get("signatureDate")
    };
  }

  async function cropPassportPhoto(file) {
    const imageUrl = URL.createObjectURL(file);
    try {
      const image = new Image();
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = imageUrl; });
      const width = 450, height = 550;
      const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
      const context = canvas.getContext("2d", { alpha: false });
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const cropWidth = width / scale, cropHeight = height / scale;
      const sx = (image.naturalWidth - cropWidth) / 2, sy = (image.naturalHeight - cropHeight) / 2;
      context.fillStyle = "#ffffff"; context.fillRect(0, 0, width, height);
      context.drawImage(image, sx, sy, cropWidth, cropHeight, 0, 0, width, height);
      return canvas.toDataURL("image/jpeg", 0.92);
    } finally { URL.revokeObjectURL(imageUrl); }
  }

  $("applicantPhoto").addEventListener("change", async (event) => {
    selectedPhoto = event.target.files[0] || null;
    if (!selectedPhoto) { $("photoPreview").hidden = true; $("photoPlaceholder").hidden = false; return; }
    if (!/^image\/(jpeg|png|webp)$/.test(selectedPhoto.type) || selectedPhoto.size > 2 * 1024 * 1024) {
      selectedPhoto = null; event.target.value = ""; $("photoPreview").hidden = true; $("photoPlaceholder").hidden = false; status("Please select a JPG, PNG or WebP passport photo no larger than 2 MB.", "error"); return;
    }
    const url = URL.createObjectURL(selectedPhoto);
    $("photoPreview").src = url; $("photoPreview").hidden = false; $("photoPlaceholder").hidden = true;
    if (db) C.clearMessage($("joinStatus"));
    else status("Preview mode: the PDF can be generated on this device, but applications will not reach CCMC until the Supabase backend is configured.", "warning");
  });

  function displayDate(value) {
    if (!value) return "-";
    const parts = String(value).split("-");
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : String(value);
  }
  function drawText(doc, text, x, y, width, fontSize = 9, color = [37, 57, 55]) {
    doc.setFont("helvetica", "normal"); doc.setFontSize(fontSize); doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(text || "-"), width);
    doc.text(lines, x, y);
    return lines.length * (fontSize * 0.42);
  }
  async function loadClubLogo() {
    const imageUrl = URL.createObjectURL(await (await fetch("images/logo.png")).blob());
    try {
      const image = new Image();
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = imageUrl; });
      const canvas = document.createElement("canvas"); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      canvas.getContext("2d").drawImage(image, 0, 0);
      return canvas.toDataURL("image/png");
    } catch (error) { return null; }
    finally { URL.revokeObjectURL(imageUrl); }
  }
  function drawHeader(doc, page, logoData) {
    doc.setFillColor(8, 76, 68); doc.rect(0, 0, 210, 7, "F");
    if (logoData) doc.addImage(logoData, "PNG", 16, page === 1 ? 9 : 12, page === 1 ? 20 : 15, page === 1 ? 22 : 16);
    doc.setTextColor(8, 76, 68); doc.setFont("helvetica", "bold"); doc.setFontSize(page === 1 ? 16 : 13);
    doc.text("CHITTAGONG COLLEGE", 105, 18, { align: "center" });
    doc.setFontSize(page === 1 ? 22 : 17); doc.text("Math Club", 105, 27, { align: "center" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(95, 112, 109); doc.text("Department of Mathematics", 105, 33, { align: "center" });
    doc.setFillColor(8, 76, 68); doc.rect(12, 39, 186, 11, "F"); doc.setFillColor(245, 111, 96); doc.rect(12, 39, 3, 11, "F");
    doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(10);
    doc.text(page === 1 ? "MEMBERSHIP APPLICATION" : "MEMBERSHIP APPLICATION - CONTINUED", 19, 46.2);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(177, 224, 216); doc.text("CCMC / MATHEMATICS", 190, 46.2, { align: "right" });
  }
  function drawSection(doc, num, title, y) {
    doc.setFillColor(245, 111, 96); doc.rect(13, y, 10, 8, "F");
    doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.text(num, 18, y + 5.5, { align: "center" });
    doc.setTextColor(8, 76, 68); doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.text(title, 27, y + 5.5);
    doc.setDrawColor(8, 115, 102); doc.setLineWidth(0.35); doc.line(27 + doc.getTextWidth(title) + 4, y + 7.2, 197, y + 7.2);
  }
  function drawField(doc, label, value, x, y, w, h, options = {}) {
    doc.setFillColor(235, 245, 243); doc.rect(x, y, w, h, "F"); doc.setFillColor(8, 115, 102); doc.rect(x, y, 1.2, h, "F");
    doc.setTextColor(8, 115, 102); doc.setFont("helvetica", "bold"); doc.setFontSize(6.4); doc.text(label.toUpperCase(), x + 3.2, y + 4.2);
    drawText(doc, value || "-", x + 3.2, y + 9.5, w - 6, options.fontSize || 8, [37, 57, 55]);
  }
  async function buildPdf(data, photoData) {
    if (!window.jspdf || !window.jspdf.jsPDF) throw new Error("PDF generator did not load. Refresh this page and try again.");
    const doc = new window.jspdf.jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const logoData = await loadClubLogo().catch(() => null);
    drawHeader(doc, 1, logoData);
    drawSection(doc, "01", "Personal Information", 56);
    drawField(doc, "Form number", data.form_number, 14, 68, 69, 13);
    drawField(doc, "Date", displayDate(data.application_date), 86, 68, 65, 13);
    doc.setDrawColor(245, 111, 96); doc.setLineWidth(0.4); doc.rect(158, 67, 40, 49);
    if (photoData) doc.addImage(photoData, "JPEG", 158.5, 67.5, 39, 48);
    else { doc.setTextColor(120, 150, 145); doc.setFontSize(7); doc.text("PASSPORT PHOTO", 178, 93, { align: "center" }); }
    drawField(doc, "Full name", data.full_name, 14, 84, 137, 15);
    drawField(doc, "Father's name", data.father_name, 14, 102, 67, 15);
    drawField(doc, "Mother's name", data.mother_name, 84, 102, 67, 15);
    drawField(doc, "Date of birth", displayDate(data.date_of_birth), 14, 120, 67, 15);
    drawField(doc, "Gender", data.gender, 84, 120, 67, 15);
    drawField(doc, "Religion", data.religion, 14, 138, 88, 15);
    drawField(doc, "Blood group", data.blood_group, 105, 138, 46, 15);
    drawField(doc, "Email address", data.email, 14, 156, 88, 15);
    drawField(doc, "Mobile number (WhatsApp)", data.mobile_whatsapp, 105, 156, 93, 15);

    drawSection(doc, "02", "Academic Information", 180);
    drawField(doc, "Institution", data.institution, 14, 192, 184, 15);
    drawField(doc, "Department", data.department, 14, 210, 92, 15);
    drawField(doc, "Academic session", data.academic_session, 109, 210, 89, 15);
    drawField(doc, "Class", data.class_name, 14, 228, 57, 15);
    drawField(doc, "Class roll", data.class_roll, 74, 228, 57, 15);
    drawField(doc, "Registration number (optional)", data.registration_number, 134, 228, 64, 15);
    doc.setTextColor(125, 145, 140); doc.setFont("helvetica", "italic"); doc.setFontSize(7); doc.text("Passport photograph is provided in the designated 45 x 55 mm area.", 14, 252);
    drawFooter(doc, 1);

    doc.addPage(); drawHeader(doc, 2, logoData);
    drawSection(doc, "03", "Skills", 58);
    drawField(doc, "Your skills", data.skills, 14, 70, 184, 44, { fontSize: 8 });
    drawSection(doc, "04", "Why do you want to join our club?", 125);
    drawField(doc, "Your answer", data.motivation, 14, 137, 184, 65, { fontSize: 8 });
    drawSection(doc, "05", "Declaration", 213);
    doc.setFillColor(235, 245, 243); doc.rect(14, 225, 184, 34, "F"); doc.setFillColor(245, 111, 96); doc.rect(14, 225, 1.2, 34, "F");
    const declaration = "I, the undersigned, hereby apply for membership of Chittagong College Math Club, Chittagong. I agree to abide by the constitution, rules, and discipline of the club and the Math Department. I understand that my membership may be cancelled for violation of club rules.";
    doc.setFont("helvetica", "normal"); doc.setTextColor(46, 67, 64); doc.setFontSize(8); doc.text(doc.splitTextToSize(declaration, 176), 18, 232);
    doc.setDrawColor(8, 115, 102); doc.line(14, 271, 112, 271); doc.line(126, 271, 198, 271);
    doc.setTextColor(8, 115, 102); doc.setFont("helvetica", "bold"); doc.setFontSize(6.8); doc.text("SIGNATURE OF APPLICANT", 14, 276); doc.text("DATE", 126, 276);
    drawText(doc, data.applicant_signature, 14, 267, 98, 7, [37, 57, 55]);
    drawText(doc, displayDate(data.signature_date), 126, 267, 70, 7, [37, 57, 55]);
    drawFooter(doc, 2);
    return doc.output("blob");
  }
  function drawFooter(doc, page) {
    doc.setDrawColor(245, 111, 96); doc.setLineWidth(0.6); doc.line(12, 285, 198, 285);
    doc.setFont("helvetica", "normal"); doc.setFontSize(6.5); doc.setTextColor(95, 112, 109);
    doc.text("Chittagong College Math Club  |  Department of Mathematics", 14, 290);
    doc.text(`Page ${page} of 2`, 197, 290, { align: "right" });
  }

  async function submitApplication(event) {
    event.preventDefault(); C.clearMessage($("joinStatus"));
    if (!form.reportValidity()) { status("Please complete all required fields before submitting.", "error"); return; }
    if (!selectedPhoto) { status("Please attach your passport-size photograph.", "error"); return; }
    if (!$("declarationAccepted").checked) { status("Please confirm the declaration before submitting.", "error"); return; }
    const data = getData();
    if (new Date(data.date_of_birth) > new Date(`${localISODate()}T23:59:59`)) { status("Date of birth cannot be in the future.", "error"); return; }
    const button = $("submitApplication"); button.disabled = true; button.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Preparing application…`;
    let photoPath = null, pdfPath = null;
    try {
      const photoData = await cropPassportPhoto(selectedPhoto);
      const pdfBlob = await buildPdf(data, photoData);
      if (db) {
        const ext = selectedPhoto.type === "image/png" ? "png" : selectedPhoto.type === "image/webp" ? "webp" : "jpg";
        photoPath = `applications/${crypto.randomUUID()}.${ext}`;
        const photoUpload = await db.storage.from("membership-photos").upload(photoPath, selectedPhoto, { contentType: selectedPhoto.type, cacheControl: "3600", upsert: false });
        if (photoUpload.error) throw photoUpload.error;
        pdfPath = `applications/${crypto.randomUUID()}.pdf`;
        const pdfUpload = await db.storage.from("membership-pdfs").upload(pdfPath, pdfBlob, { contentType: "application/pdf", cacheControl: "3600", upsert: false });
        if (pdfUpload.error) throw pdfUpload.error;
        const payload = { ...data, photo_path: photoPath, pdf_path: pdfPath, declaration_accepted: true, photo_original_name: selectedPhoto.name };
        const { error: insertError } = await db.from("membership_applications").insert(payload);
        if (insertError) throw insertError;
        openPdf(pdfBlob, data.form_number, "Your application was submitted successfully. Keep a copy of this PDF for your records.");
        status("Application submitted successfully. Your PDF is ready below.", "success");
        form.reset(); selectedPhoto = null; $("photoPreview").hidden = true; $("photoPlaceholder").hidden = false;
        $("formNumber").value = newFormNumber(); $("applicationDate").value = localISODate(); $("signatureDate").value = localISODate();
      } else {
        openPdf(pdfBlob, data.form_number, "Preview only: this website is not connected to its database yet. The PDF was generated on this device, but your application was NOT sent to CCMC.");
        status("PDF generated locally. Your application was not submitted because the website backend is not configured yet.", "warning");
      }
    } catch (error) {
      if (db && photoPath) await db.storage.from("membership-photos").remove([photoPath]).catch(() => {});
      if (db && pdfPath) await db.storage.from("membership-pdfs").remove([pdfPath]).catch(() => {});
      status(error.message || "We could not submit your application. Please try again.", "error");
    } finally { button.disabled = false; button.innerHTML = `<i class="fas fa-file-pdf"></i> Submit &amp; Generate PDF`; }
  }

  function openPdf(blob, formNumber, note) {
    if (currentPdfUrl) URL.revokeObjectURL(currentPdfUrl);
    currentPdfUrl = URL.createObjectURL(blob);
    $("pdfPreviewFrame").src = currentPdfUrl;
    $("downloadPdf").href = currentPdfUrl; $("downloadPdf").download = `${formNumber}-Membership-Application.pdf`;
    $("pdfModalNote").textContent = note;
    $("pdfModal").classList.add("open"); $("pdfModal").setAttribute("aria-hidden", "false"); document.body.classList.add("modal-open");
  }
  function closePdf() {
    $("pdfModal").classList.remove("open"); $("pdfModal").setAttribute("aria-hidden", "true"); document.body.classList.remove("modal-open");
  }
  $("pdfModal").addEventListener("click", (event) => { if (event.target.closest("[data-close-pdf]")) closePdf(); });
  $("closePdfButton").addEventListener("click", closePdf);
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closePdf(); });
  form.addEventListener("submit", submitApplication);
})();
