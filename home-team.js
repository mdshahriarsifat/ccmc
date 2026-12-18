(function () {
  "use strict";
  const { supabase, isConfigured, escapeHtml: esc } = window.CCMC;
  const advisorHost = document.getElementById("homeAdvisors");
  const executiveHost = document.getElementById("execTrack");
  if (!advisorHost || !executiveHost) return;

  async function load() {
    let members = [];
    let backendLoaded = false;
    if (isConfigured && supabase) {
      try {
        const result = await supabase.from("members").select("category,full_name,position,session,image_url,sort_order").eq("is_published", true).order("sort_order", { ascending: true });
        if (!result.error && Array.isArray(result.data)) { members = result.data; backendLoaded = true; }
      } catch (error) { console.warn("Could not query team profiles", error); }
    }
    if (!backendLoaded) {
      try { const response = await fetch("members-seed.json", { cache: "no-store" }); if (response.ok) members = await response.json(); }
      catch (error) { console.warn("Could not load homepage team seed", error); }
    }
    const advisors = members.filter((item) => item.category === "advisor");
    const executives = members.filter((item) => item.category === "executive");
    advisorHost.innerHTML = advisors.map((member) => `<a class="advisory-card" href="team.html#advisory"><img src="${esc(member.image_url || "images/logo.png")}" alt="${esc(member.full_name)}" loading="lazy" onerror="this.src='images/logo.png'"><h3>${esc(member.full_name)}</h3><div class="role">${esc(member.position || "Advisor")}</div></a>`).join("") || `<p class="home-team-loading">Advisor profiles will appear here.</p>`;
    executiveHost.innerHTML = executives.map((member) => `<a class="exec-card" href="team.html#executive"><img src="${esc(member.image_url || "images/logo.png")}" alt="${esc(member.full_name)}" loading="lazy" onerror="this.src='images/logo.png'"><h4>${esc(member.full_name)}</h4><div class="role">${esc(member.position || "Executive Member")}</div><div class="batch">${esc(member.session || "")}</div></a>`).join("") || `<p class="home-team-loading">Executive profiles will appear here.</p>`;
    if (window.CCMCInitExecCarousel) window.CCMCInitExecCarousel();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load); else load();
})();
