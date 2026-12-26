(() => {
  // ===== KONFIGURASI (Isi Supabase URL & Anon Key kalau sudah siap online) =====
  const CONFIG = {
    supabaseUrl: "",      // contoh: "https://xxxx.supabase.co"
    supabaseAnonKey: "",  // anon public key Supabase
    rtName: "RT 04 / RW 02",
    location: "Kelurahan Sukamaju",
    secretaryWa: "6281234567890",
    treasurerWa: "6281234567891",
    paymentInfo: "Iuran bulanan Rp 25.000/KK. Tunai ke Bendahara atau transfer ke rekening kas RT, lalu konfirmasi lewat WA.",
  };

  // ===== DATA DUMMY (Dipakai selama Mode Demo) =====
  const SEED = {
    announcements: [
      { id: "ann-1", title: "Kerja Bakti Bersih Saluran Air", category: "Kegiatan", date: "2027-01-03", body: "Mulai pukul 07.00 WIB di depan pos ronda. Membawa cangkul atau sapu lidi masing-masing.", pinned: true },
      { id: "ann-2", title: "Batas Pengumpulan Iuran Januari 2027", category: "Iuran", date: "2027-01-10", body: "Mohon penyelesaian iuran kebersihan & keamanan paling lambat tanggal 10.", pinned: false },
      { id: "ann-3", title: "Perbaikan Lampu Jalan Gang 2", category: "Darurat", date: "2026-12-28", body: "Perbaikan kabel pukul 09.00–12.00 WIB. Mohon berhati-hati saat melintas.", pinned: false },
    ],
    cashLedger: [
      { id: "c-1", date: "2026-12-05", description: "Iuran warga bulan Desember (48 KK)", category: "Iuran Bulanan", type: "masuk", amount: 1200000 },
      { id: "c-2", date: "2026-12-08", description: "Honor petugas kebersihan", category: "Kebersihan", type: "keluar", amount: 450000 },
      { id: "c-3", date: "2026-12-12", description: "Lampu LED pos ronda & gang 1", category: "Operasional", type: "keluar", amount: 185000 },
      { id: "c-4", date: "2026-12-18", description: "Donasi rapat akhir tahun", category: "Donasi", type: "masuk", amount: 300000 },
    ],
    contacts: [
      { id: "cnt-1", group: "pengurus", role: "Ketua RT", name: "Bpk. Hendra Wijaya", phone: "6281234567890", displayPhone: "0812-3456-7890" },
      { id: "cnt-2", group: "pengurus", role: "Sekretaris", name: "Ibu Rina Kusuma", phone: "6281234567892", displayPhone: "0812-3456-7892" },
      { id: "cnt-3", group: "pengurus", role: "Bendahara", name: "Bpk. Agus Pratama", phone: "6281234567891", displayPhone: "0812-3456-7891" },
      { id: "cnt-4", group: "darurat", role: "Keamanan 24 Jam", name: "Pos Ronda RT 04", phone: "6281234567899", displayPhone: "0812-3456-7899" },
      { id: "cnt-5", group: "darurat", role: "Darurat Nasional", name: "Call Center Bebas Pulsa", phone: "", displayPhone: "112" },
      { id: "cnt-6", group: "darurat", role: "Polsek Setempat", name: "Layanan Kepolisian", phone: "", displayPhone: "110" },
    ],
    letterRequests: [
      { id: "l-1", name: "Dewi Lestari", house: "Blok A-12", phone: "085712345678", type: "Surat Keterangan Domisili", neededDate: "2026-12-29", notes: "Keperluan kerja", status: "Diproses" },
    ],
    reports: [
      { id: "r-1", name: "Anonim", category: "Fasilitas Umum", location: "Depan Blok C-03", description: "Lampu jalan berkedip.", status: "Menunggu" },
    ],
  };

  const STORAGE_KEY = "web_rt_demo_v1";
  const hasSupa = Boolean(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey && window.supabase?.createClient);
  const sb = hasSupa ? window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey) : null;

  const state = { announcements: [], cashLedger: [], contacts: [], letterRequests: [], reports: [], annFilter: "Semua", cashMonth: "ALL", cashType: "ALL", photoDataUrl: "", session: null };

  const $ = (id) => document.getElementById(id);
  const rp = (n) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(n) || 0);
  const fmtDate = (iso) => iso ? new Date(iso + (iso.length === 10 ? "T00:00:00" : "")).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "-";
  const esc = (s) => {
    const el = document.createElement("div");
    el.textContent = String(s ?? "");
    return el.innerHTML;
  };

  let toastTimer;
  const toast = (msg) => { $("toast").textContent = msg; $("toast").classList.remove("hidden"); clearTimeout(toastTimer); toastTimer = setTimeout(() => $("toast").classList.add("hidden"), 3000); };

  const saveLocal = () => { if (!hasSupa) localStorage.setItem(STORAGE_KEY, JSON.stringify({ announcements: state.announcements, cashLedger: state.cashLedger, contacts: state.contacts, letterRequests: state.letterRequests, reports: state.reports })); };
  const loadLocal = () => {
    const raw = localStorage.getItem(STORAGE_KEY);
    Object.assign(state, raw ? JSON.parse(raw) : structuredClone(SEED));
    if (!raw) saveLocal();
  };

  async function loadAll() {
    if (!sb) { loadLocal(); return renderAll(); }
    const [a, c, k] = await Promise.all([
      sb.from("announcements").select("*").order("pinned", { ascending: false }).order("date", { ascending: false }),
      sb.from("cash_ledger").select("*").order("date", { ascending: false }),
      sb.from("contacts").select("*").order("id", { ascending: true }),
    ]);
    if (a.error || c.error || k.error) { toast("Gagal memuat Supabase, pakai data lokal."); loadLocal(); return renderAll(); }
    state.announcements = a.data || []; state.cashLedger = c.data || []; state.contacts = k.data || [];
    if (state.session) {
      const [l, r] = await Promise.all([
        sb.from("letter_requests").select("*").order("created_at", { ascending: false }),
        sb.from("reports").select("*").order("created_at", { ascending: false }),
      ]);
      state.letterRequests = (l.data || []).map((x) => ({ ...x, neededDate: x.needed_date }));
      state.reports = r.data || [];
    }
    renderAll();
  }

  function switchView(v, tab) {
    document.querySelectorAll(".view").forEach((el) => el.classList.toggle("active", el.id === `view-${v}`));
    document.querySelectorAll("[data-view]").forEach((b) => b.classList.toggle("active", b.dataset.view === v));
    if (tab) switchService(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function switchService(t) {
    document.querySelectorAll("[data-service-tab]").forEach((b) => b.classList.toggle("active", b.dataset.serviceTab === t));
    document.querySelectorAll(".service-panel").forEach((p) => p.classList.toggle("active", p.id === `service-${t}`));
  }

  function renderAll() {
    $("headerRtName").textContent = CONFIG.rtName;
    $("headerLocation").textContent = CONFIG.location;
    $("paymentInfoText").textContent = CONFIG.paymentInfo;
    $("footerText").textContent = `© ${new Date().getFullYear()} Portal Digital ${CONFIG.rtName} · ${CONFIG.location}`;
    $("treasurerWaBtn").href = `https://wa.me/${CONFIG.treasurerWa}?text=${encodeURIComponent(`Halo Bendahara ${CONFIG.rtName}, saya ingin konfirmasi pembayaran iuran kas RT.`)}`;
    $("modeBadge").textContent = hasSupa ? "Supabase Live" : "Mode Demo";
    $("modeBadge").classList.toggle("live", hasSupa);

    const balance = state.cashLedger.reduce((s, i) => s + (i.type === "masuk" ? +i.amount : -i.amount), 0);
    $("heroBalance").textContent = rp(balance);

    const sortedAnn = [...state.announcements].sort((a, b) => (a.pinned !== b.pinned ? (a.pinned ? -1 : 1) : String(b.date).localeCompare(String(a.date))));
    const next = sortedAnn.find((a) => a.category === "Kegiatan") || sortedAnn[0];
    $("heroNextEvent").textContent = next ? `${next.title} (${fmtDate(next.date)})` : "Belum ada agenda";

    const annShown = state.annFilter === "Semua" ? sortedAnn : sortedAnn.filter((a) => a.category === state.annFilter);
    $("announcementList").innerHTML = annShown.length
      ? annShown.map((a) => `<article class="ann-card ${a.pinned ? "pinned" : ""}"><div class="ann-meta">${a.pinned ? `<span class="badge badge-pin">Pin</span>` : ""}<span class="badge badge-${esc(a.category.toLowerCase())}">${esc(a.category)}</span><span class="small muted">${fmtDate(a.date)}</span></div><h4 class="ann-title">${esc(a.title)}</h4><p class="ann-body">${esc(a.body)}</p></article>`).join("")
      : `<div class="card empty-state">Belum ada pengumuman di kategori ini.</div>`;

    const months = [...new Set(state.cashLedger.map((c) => c.date?.slice(0, 7)).filter(Boolean))].sort().reverse();
    $("cashMonthFilter").innerHTML = `<option value="ALL">Semua Bulan</option>` + months.map((m) => `<option value="${m}">${m}</option>`).join("");
    $("cashMonthFilter").value = months.includes(state.cashMonth) ? state.cashMonth : "ALL";
    state.cashMonth = $("cashMonthFilter").value;

    const filteredCash = state.cashLedger.filter((c) => (state.cashMonth === "ALL" || c.date?.startsWith(state.cashMonth)) && (state.cashType === "ALL" || c.type === state.cashType)).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const inc = filteredCash.filter((c) => c.type === "masuk").reduce((s, c) => s + +c.amount, 0);
    const exp = filteredCash.filter((c) => c.type === "keluar").reduce((s, c) => s + +c.amount, 0);
    $("kpiTotalBalance").textContent = rp(balance); $("kpiIncome").textContent = rp(inc); $("kpiExpense").textContent = rp(exp);
    $("cashCountLabel").textContent = `${filteredCash.length} transaksi`;
    $("cashTableBody").innerHTML = filteredCash.length
      ? filteredCash.map((c) => `<tr><td>${fmtDate(c.date)}</td><td>${esc(c.description)}</td><td><span class="badge ${c.type === "masuk" ? "badge-status-selesai" : "badge-darurat"}">${esc(c.category)}</span></td><td class="text-right ${c.type === "masuk" ? "text-emerald" : "text-rose"}"><strong>${c.type === "masuk" ? "+" : "-"} ${rp(c.amount)}</strong></td></tr>`).join("")
      : `<tr><td colspan="4" class="empty-state">Tidak ada transaksi.</td></tr>`;

    const renderGrp = (elId, grp) => {
      $(elId).innerHTML = state.contacts.filter((c) => c.group === grp).map((c) => {
        const btn = c.phone ? `<a class="btn btn-primary btn-xs" href="https://wa.me/${esc(c.phone)}" target="_blank" rel="noopener">Chat WA</a>` : `<a class="btn btn-outline btn-xs" href="tel:${esc(c.displayPhone.replace(/[^0-9+]/g, ""))}">Telepon</a>`;
        return `<div class="contact-card"><div><div class="contact-role">${esc(c.role)}</div><div class="contact-name">${esc(c.name)}</div><div class="contact-phone">${esc(c.displayPhone)}</div></div>${btn}</div>`;
      }).join("");
    };
    renderGrp("managementContacts", "pengurus"); renderGrp("emergencyContacts", "darurat");

    if (state.session) renderAdmin();
  }

  function renderAdmin() {
    $("adminAnnouncementList").innerHTML = state.announcements.map((a) => `<div class="admin-item"><div><strong>${esc(a.title)}</strong><div class="muted">${esc(a.category)} · ${fmtDate(a.date)}</div></div><button class="btn btn-danger-outline btn-xs" data-del-ann="${esc(a.id)}">Hapus</button></div>`).join("");
    $("adminCashList").innerHTML = state.cashLedger.map((c) => `<div class="admin-item"><div><strong>${esc(c.description)}</strong><div class="muted">${fmtDate(c.date)} · ${c.type === "masuk" ? "+" : "-"} ${rp(c.amount)}</div></div><button class="btn btn-danger-outline btn-xs" data-del-cash="${esc(c.id)}">Hapus</button></div>`).join("");
    $("adminLetterList").innerHTML = state.letterRequests.map((l) => `<div class="admin-item"><div><strong>${esc(l.name)} (${esc(l.house)})</strong><div class="muted">${esc(l.type)} · ${fmtDate(l.neededDate)}</div></div><select class="input input-sm" style="width:auto" data-st-ltr="${esc(l.id)}"><option ${l.status === "Menunggu" ? "selected" : ""}>Menunggu</option><option ${l.status === "Diproses" ? "selected" : ""}>Diproses</option><option ${l.status === "Selesai" ? "selected" : ""}>Selesai</option></select></div>`).join("");
    $("adminReportList").innerHTML = state.reports.map((r) => `<div class="admin-item"><div><strong>${esc(r.category)} — ${esc(r.location)}</strong><div class="muted">${esc(r.name)}: ${esc(r.description)}</div></div><select class="input input-sm" style="width:auto" data-st-rep="${esc(r.id)}"><option ${r.status === "Menunggu" ? "selected" : ""}>Menunggu</option><option ${r.status === "Diproses" ? "selected" : ""}>Diproses</option><option ${r.status === "Selesai" ? "selected" : ""}>Selesai</option></select></div>`).join("");
  }

  function compressImage(file, maxDim = 1024, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const r = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * r); height = Math.round(height * r);
          }
          const cv = document.createElement("canvas"); cv.width = width; cv.height = height;
          cv.getContext("2d").drawImage(img, 0, 0, width, height);
          resolve(cv.toDataURL("image/jpeg", quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // Event bindings
  document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => switchView(b.dataset.view)));
  document.querySelectorAll("[data-goto]").forEach((b) => b.addEventListener("click", () => switchView(b.dataset.goto, b.dataset.service)));
  document.querySelectorAll("[data-service-tab]").forEach((b) => b.addEventListener("click", () => switchService(b.dataset.serviceTab)));

  $("announcementFilters").addEventListener("click", (e) => {
    const b = e.target.closest("[data-category]"); if (!b) return;
    state.annFilter = b.dataset.category;
    document.querySelectorAll("#announcementFilters .chip").forEach((c) => c.classList.toggle("active", c === b));
    renderAll();
  });
  $("cashMonthFilter").addEventListener("change", (e) => { state.cashMonth = e.target.value; renderAll(); });
  $("cashTypeFilter").addEventListener("change", (e) => { state.cashType = e.target.value; renderAll(); });

  $("letterDate").value = $("annDate").value = $("cashDate").value = today();

  $("letterForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = { name: $("letterName").value.trim(), house: $("letterHouse").value.trim(), phone: $("letterPhone").value.trim(), type: $("letterType").value, neededDate: $("letterDate").value, notes: $("letterNotes").value.trim(), status: "Menunggu" };
    if (!d.name || !d.house || !d.phone || !d.type || !d.neededDate) return toast("Lengkapi kolom wajib (*).");
    if (sb) { const { error } = await sb.from("letter_requests").insert({ name: d.name, house: d.house, phone: d.phone, type: d.type, needed_date: d.neededDate, notes: d.notes, status: d.status }); if (error) return toast("Error: " + error.message); }
    else { state.letterRequests.unshift({ id: `l-${Date.now()}`, ...d }); saveLocal(); }
    const msg = [`Halo Pengurus ${CONFIG.rtName}, saya mengajukan *Surat Pengantar*.`, `Nama: ${d.name}`, `Blok/Rumah: ${d.house}`, `No. WA: ${d.phone}`, `Keperluan: ${d.type}`, `Tanggal: ${fmtDate(d.neededDate)}`, d.notes ? `Catatan: ${d.notes}` : ""].filter(Boolean).join("\n");
    window.open(`https://wa.me/${CONFIG.secretaryWa}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    e.target.reset(); $("letterDate").value = today(); if (state.session) renderAdmin();
    toast("Tersimpan! Membuka WhatsApp pengurus...");
  });

  $("reportPhoto").addEventListener("change", async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const out = await compressImage(f); state.photoDataUrl = out;
    $("photoPreviewImg").src = out;
    $("photoSizeInfo").textContent = `${Math.round(f.size / 1024)} KB → ~${Math.round((out.length * 3) / 4 / 1024)} KB`;
    $("photoPreviewWrap").classList.remove("hidden");
  });
  $("removePhotoBtn").addEventListener("click", () => { $("reportPhoto").value = ""; state.photoDataUrl = ""; $("photoPreviewWrap").classList.add("hidden"); });

  $("reportForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = { name: $("reportName").value.trim() || "Anonim", category: $("reportCategory").value, location: $("reportLocation").value.trim(), description: $("reportDesc").value.trim(), status: "Menunggu" };
    if (!d.category || !d.location || !d.description) return toast("Lengkapi kategori, lokasi, dan uraian.");
    if (sb) { const { error } = await sb.from("reports").insert({ ...d, photo_url: "" }); if (error) return toast("Error: " + error.message); }
    else { state.reports.unshift({ id: `r-${Date.now()}`, ...d, photoDataUrl: state.photoDataUrl }); saveLocal(); }
    e.target.reset(); state.photoDataUrl = ""; $("photoPreviewWrap").classList.add("hidden"); if (state.session) renderAdmin();
    toast("Laporan berhasil dikirim!");
  });

  // Admin modal
  $("openAdminBtn").addEventListener("click", () => $("adminModal").classList.remove("hidden"));
  $("closeAdminBtn").addEventListener("click", () => $("adminModal").classList.add("hidden"));
  $("adminLoginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("adminEmail").value.trim(), password = $("adminPassword").value;
    if (sb) { const { data, error } = await sb.auth.signInWithPassword({ email, password }); if (error) return toast("Login gagal: " + error.message); state.session = { email: data.user.email }; }
    else state.session = { email };
    $("adminLoginView").classList.add("hidden"); $("adminDashboardView").classList.remove("hidden");
    $("adminUserLabel").textContent = `Login: ${state.session.email}`;
    await loadAll(); toast("Berhasil masuk admin.");
  });
  $("adminLogoutBtn").addEventListener("click", async () => {
    if (sb) await sb.auth.signOut(); state.session = null;
    $("adminDashboardView").classList.add("hidden"); $("adminLoginView").classList.remove("hidden");
  });
  document.querySelectorAll("[data-admin-tab]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-admin-tab]").forEach((x) => x.classList.toggle("active", x === b));
    document.querySelectorAll(".admin-panel").forEach((p) => p.classList.toggle("active", p.id === `admin-tab-${b.dataset.adminTab}`));
  }));

  $("adminAnnouncementForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const p = { title: $("annTitle").value.trim(), category: $("annCategory").value, date: $("annDate").value, body: $("annBody").value.trim(), pinned: $("annPinned").checked };
    if (sb) { const { error } = await sb.from("announcements").insert(p); if (error) return toast(error.message); }
    else { state.announcements.unshift({ id: `a-${Date.now()}`, ...p }); saveLocal(); }
    e.target.reset(); $("annDate").value = today(); await loadAll(); toast("Pengumuman ditambahkan.");
  });
  $("adminCashForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const p = { type: $("cashType").value, date: $("cashDate").value, description: $("cashDesc").value.trim(), category: $("cashCategory").value.trim(), amount: +$("cashAmount").value };
    if (sb) { const { error } = await sb.from("cash_ledger").insert(p); if (error) return toast(error.message); }
    else { state.cashLedger.unshift({ id: `c-${Date.now()}`, ...p }); saveLocal(); }
    e.target.reset(); $("cashDate").value = today(); await loadAll(); toast("Transaksi disimpan.");
  });

  $("adminDashboardView").addEventListener("click", async (e) => {
    const da = e.target.closest("[data-del-ann]"), dc = e.target.closest("[data-del-cash]");
    if (da) { if (sb) await sb.from("announcements").delete().eq("id", da.dataset.delAnn); else { state.announcements = state.announcements.filter((x) => x.id !== da.dataset.delAnn); saveLocal(); } await loadAll(); toast("Pengumuman dihapus."); }
    if (dc) { if (sb) await sb.from("cash_ledger").delete().eq("id", dc.dataset.delCash); else { state.cashLedger = state.cashLedger.filter((x) => x.id !== dc.dataset.delCash); saveLocal(); } await loadAll(); toast("Transaksi dihapus."); }
  });
  $("adminDashboardView").addEventListener("change", async (e) => {
    const sl = e.target.closest("[data-st-ltr]"), sr = e.target.closest("[data-st-rep]");
    if (sl) { if (sb) await sb.from("letter_requests").update({ status: sl.value }).eq("id", sl.dataset.stLtr); else { const t = state.letterRequests.find((x) => x.id === sl.dataset.stLtr); if (t) t.status = sl.value; saveLocal(); } toast("Status surat diubah."); }
    if (sr) { if (sb) await sb.from("reports").update({ status: sr.value }).eq("id", sr.dataset.stRep); else { const t = state.reports.find((x) => x.id === sr.dataset.stRep); if (t) t.status = sr.value; saveLocal(); } toast("Status laporan diubah."); }
  });

  loadAll();
})();