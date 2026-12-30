const PAGE_META = {
  dashboard: {
    title: 'Beranda',
    subtitle: 'Portal Informasi Warga RT 01 RW 06 Kelurahan Tunggorono',
  },
  warga: {
    title: 'Direktori Warga',
    subtitle: 'Daftar penduduk RT 01 RW 06 Kelurahan Tunggorono',
  },
  'daftar-warga': {
    title: 'Daftar Warga Baru',
    subtitle: 'Formulir pendaftaran warga baru RT 01 RW 06 Kelurahan Tunggorono',
  },
  keuangan: {
    title: 'Transparansi Kas RT',
    subtitle: 'Laporan pemasukan dan pengeluaran buku kas RT 01 RW 06',
  },
  surat: {
    title: 'Ajukan Surat Pengantar',
    subtitle: 'Pengajuan surat keterangan warga & cetak surat yang telah selesai',
  },
  pengumuman: {
    title: 'Pengumuman Resmi RT',
    subtitle: 'Informasi dan pemberitahuan terbaru untuk warga RT 01 RW 06',
  },
  event: {
    title: 'Acara Terdekat',
    subtitle: 'Jadwal kegiatan dan agenda warga dalam waktu dekat',
  },
  'arsip-acara': {
    title: 'Arsip Acara & Pengumuman',
    subtitle: 'Riwayat acara yang telah selesai dan pengumuman yang melewati 24 jam',
  },
  ronda: {
    title: 'Jadwal Ronda Malam',
    subtitle: 'Daftar petugas Siskamling Pos Kamling RT 01 RW 06',
  },
  laporan: {
    title: 'Aspirasi & Aduan Warga',
    subtitle: 'Kirim masukan dan pantau tindak lanjut laporan lingkungan',
  },
  pengurus: {
    title: 'Pengurus & Kontak Darurat',
    subtitle: 'Struktur organisasi RT 01 RW 06 dan nomor layanan penting',
  },
  inventaris: {
    title: 'Data Inventaris RT',
    subtitle: 'Daftar aset dan perlengkapan milik bersama warga RT 01 RW 06',
  },
  kematian: {
    title: 'Rukun Kematian',
    subtitle: 'Informasi warga yang meninggal dunia dan lokasi pemakaman',
  },
  faq: {
    title: 'Panduan & FAQ',
    subtitle: 'Jawaban cepat seputar layanan dan kegiatan RT 01 RW 06',
  },
  polling: {
    title: 'Polling Warga',
    subtitle: 'Voting terbuka untuk keputusan bersama warga RT 01 RW 06',
  },
};

let state = getEmptyState();
let currentPage = 'dashboard';

function navigateTo(page, updateHash = true) {
  const target = PAGE_META[page] ? page : 'dashboard';
  currentPage = target;
  if (updateHash && window.location.hash !== `#${target}`) {
    history.replaceState(null, '', `#${target}`);
  }
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.page === target);
  });
  document.querySelectorAll('.page-section').forEach((sec) => {
    sec.classList.toggle('active', sec.id === `page-${target}`);
  });
  const meta = PAGE_META[target] || PAGE_META.dashboard;
  document.getElementById('pageTitle').textContent = meta.title;
  document.getElementById('pageSubtitle').textContent = meta.subtitle;

  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('open');
  const mt = document.getElementById('menuToggle');
  const sc = document.getElementById('sidebarCloseBtn');
  if (mt) mt.classList.remove('is-open');
  if (sc) sc.classList.remove('is-open');
  renderAll();
  const activeSec = document.getElementById(`page-${target}`);
  if (activeSec && typeof initScrollReveal === 'function') {
    initScrollReveal(activeSec);
  }
}

function updateBadges() {
  const totalWarga = state.warga.length || Number(state.statistikWarga?.total_warga || 0);
  document.getElementById('badgeWarga').textContent = totalWarga;
  const mySurat = getMySuratHistory();
  const pendingSurat = mySurat.filter((s) => s.status !== 'Selesai').length;
  document.getElementById('badgeSurat').textContent = pendingSurat;
  const openLaporan = state.laporan.filter((l) => l.status !== 'Selesai').length;
  document.getElementById('badgeLaporan').textContent = openLaporan;
  const activePengumuman = (state.pengumuman || []).filter((p) => !isPengumumanArchived(p));
  const badgePengumuman = document.getElementById('badgePengumuman');
  if (badgePengumuman) {
    badgePengumuman.textContent = activePengumuman.length;
    badgePengumuman.style.display = activePengumuman.length > 0 ? 'inline-flex' : 'none';
  }
  const activeEvents = (state.events || []).filter((ev) => !isEventArchived(ev));
  const badgeEvent = document.getElementById('badgeEvent');
  if (badgeEvent) {
    badgeEvent.textContent = activeEvents.length;
    badgeEvent.style.display = activeEvents.length > 0 ? 'inline-flex' : 'none';
  }
  const eventLiveDot = document.getElementById('navEventLiveDot');
  if (eventLiveDot) {
    const hasOngoingEvent = activeEvents.some((ev) => isEventOngoing(ev));
    eventLiveDot.style.display = hasOngoingEvent ? 'inline-flex' : 'none';
  }
}

function getGreetingText(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 4 && hour <= 10) return 'Selamat pagi';
  if (hour >= 11 && hour <= 14) return 'Selamat siang';
  if (hour >= 15 && hour <= 17) return 'Selamat sore';
  return 'Selamat malam';
}

function formatHariTanggalIndo(date = new Date()) {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function renderGreeting() {
  const el = document.getElementById('greetingBanner');
  if (!el) return;
  const now = new Date();
  el.innerHTML = `
    <div class="greeting-title">${getGreetingText(now)}, Warga RT 01</div>
    <div class="greeting-sub">${formatHariTanggalIndo(now)}</div>
  `;
}

function renderDashboard() {
  renderGreeting();
  const kkList = getUniqueKKList(state);
  const { saldo } = getSaldoKas(state);
  const mySurat = getMySuratHistory();
  const pendingSurat = mySurat.filter((s) => s.status !== 'Selesai').length;
  const stats = state.statistikWarga || {};
  const totalWarga = state.warga.length || Number(stats.total_warga || 0);
  const totalKKCount = kkList.length || Number(stats.total_kk || 0);
  const laki = state.warga.length
    ? state.warga.filter((w) => w.gender === 'Laki-laki').length
    : Number(stats.laki || 0);
  const perempuan = state.warga.length
    ? state.warga.length - laki
    : Number(stats.perempuan || 0);
  const tetap = state.warga.length
    ? state.warga.filter((w) => w.status === 'Tetap').length
    : Number(stats.tetap || 0);
  const kontrak = state.warga.length
    ? state.warga.length - tetap
    : Number(stats.kontrak || 0);

  document.getElementById('dashboardStats').innerHTML = `
    <div class="stat-card is-clickable" onclick="navigateTo('warga')" title="Lihat Direktori Warga">
      <div>
        <div class="stat-label">Total Warga Terdata</div>
        <div class="stat-value">${totalWarga} Jiwa</div>
        <div class="stat-sub">${totalWarga ? `${laki} Laki-laki • ${perempuan} Perempuan` : 'Total penduduk RT 01 RW 06'}</div>
      </div>
      <div class="stat-icon teal">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
      </div>
    </div>
    <div class="stat-card is-clickable" onclick="navigateTo('warga')" title="Lihat Direktori Warga">
      <div>
        <div class="stat-label">Kepala Keluarga (KK)</div>
        <div class="stat-value">${totalKKCount} KK</div>
        <div class="stat-sub">${totalKKCount ? `${tetap} Tetap • ${kontrak} Kontrak` : 'Total kartu keluarga terdata'}</div>
      </div>
      <div class="stat-icon blue">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
      </div>
    </div>
    <div class="stat-card is-clickable" onclick="navigateTo('keuangan')" title="Lihat Transparansi Kas RT">
      <div>
        <div class="stat-label">Saldo Kas RT 01</div>
        <div class="stat-value">${formatRupiah(saldo)}</div>
        <div class="stat-sub">Transparansi keuangan RT</div>
      </div>
      <div class="stat-icon green">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
      </div>
    </div>
    <div class="stat-card is-clickable" onclick="navigateTo('surat')" title="Lihat Layanan Surat">
      <div>
        <div class="stat-label">Pengajuan Surat Anda</div>
        <div class="stat-value">${pendingSurat} Berkas</div>
        <div class="stat-sub">Total ${mySurat.length} riwayat pengajuan</div>
      </div>
      <div class="stat-icon amber">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/></svg>
      </div>
    </div>
  `;

  // Pengumuman (simple: judul saja + tombol Lihat Pengumuman)
  const activePengumuman = state.pengumuman.filter((p) => !isPengumumanArchived(p));
  document.getElementById('dashboardPengumuman').innerHTML = activePengumuman.slice(0, 3).map((p) => `
    <div class="feed-item" style="flex-direction:row; align-items:center; justify-content:space-between; gap:0.75rem;">
      <span class="feed-item-title">${escapeHtml(p.judul)}</span>
      <button class="btn btn-outline btn-sm" onclick="showDetailPengumuman(${p.id})">Lihat Pengumuman</button>
    </div>
  `).join('') || '<div class="empty-state">Belum ada pengumuman aktif.</div>';

  // Acara Terdekat (simple: judul saja + tombol Lihat Acara)
  const sortedEvents = [...(state.events || [])]
    .filter((ev) => !isEventArchived(ev))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const displayedEvents = sortedEvents.slice(0, 3);
  const eventsCountEl = document.getElementById('dashboardEventsCount');
  if (eventsCountEl) eventsCountEl.textContent = displayedEvents.length;
  document.getElementById('dashboardEvents').innerHTML = displayedEvents.map((ev) => `
    <div class="feed-item" style="flex-direction:row; align-items:center; justify-content:space-between; gap:0.75rem;">
      <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
        <span class="feed-item-title">${escapeHtml(ev.nama)}</span>
        ${isEventOngoing(ev) ? '<span class="badge-live"><span class="live-dot"></span>Sedang Berlangsung</span>' : ''}
      </div>
      <button class="btn btn-outline btn-sm" onclick="showDetailEvent(${ev.id})">Lihat Acara</button>
    </div>
  `).join('') || '<div class="empty-state">Belum ada acara terdekat.</div>';

  // Demografi & Iuran
  const activeMonth = 'Desember 2026';
  const paidKK = (state.iuran[activeMonth] || []).length;
  const totalKK = totalKKCount || paidKK || 1;
  const pctIuran = Math.min(100, Math.round((paidKK / totalKK) * 100));
  const pctLaki = totalWarga ? Math.round((laki / totalWarga) * 100) : 0;
  const pctTetap = totalWarga ? Math.round((tetap / totalWarga) * 100) : 0;

  document.getElementById('dashboardDemografi').innerHTML = `
    <div style="display:flex; flex-direction:column; gap:1.1rem;">
      <div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem; font-weight:600;">
          <span>Iuran Terbayar (${activeMonth})</span>
          <span>${paidKK} KK (${pctIuran}%)</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${pctIuran}%"></div></div>
      </div>
      <div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem; font-weight:600;">
          <span>Komposisi Gender (Laki-laki vs Perempuan)</span>
          <span>${totalWarga ? `${pctLaki}% / ${100 - pctLaki}%` : 'Belum ada data'}</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${pctLaki}%; background:#2563eb;"></div></div>
      </div>
      <div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem; font-weight:600;">
          <span>Status Warga Tetap</span>
          <span>${totalWarga ? `${tetap} dari ${totalWarga} jiwa (${pctTetap}%)` : 'Belum ada data'}</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${pctTetap}%; background:#16a34a;"></div></div>
      </div>
    </div>
  `;

  // Ronda hari ini
  const todayName = RONDA_DAYS[new Date().getDay()];
  const rondaList = getRondaWithPlaceholders(state.ronda);
  const todayRonda = rondaList.find((r) => r.hari === todayName) || rondaList[0];
  document.getElementById('dashboardRonda').innerHTML = `
    <div class="ronda-card today">
      <div class="ronda-day">
        <span>${escapeHtml(todayRonda.hari)}</span>
        <span class="badge badge-teal">Hari Ini</span>
      </div>
      <ul class="ronda-members">
        ${todayRonda.petugas.length
          ? todayRonda.petugas.map((p) => `<li>• ${escapeHtml(p)}</li>`).join('')
          : '<li style="color:var(--text-muted); font-style:italic;">Belum ada petugas terjadwal</li>'}
      </ul>
    </div>
  `;

  // Strip kontak cepat pengurus di bawah Beranda
  const quickContactEl = document.getElementById('dashboardQuickContacts');
  if (quickContactEl) {
    const pengurusList = state.pengurus || [];
    const toWaHref = (hp) => {
      const digits = String(hp || '').replace(/\D/g, '');
      if (!digits) return '';
      const norm = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
      return `https://wa.me/${norm}?text=${encodeURIComponent('Halo Pengurus RT 01 RW 06, saya warga ingin menanyakan informasi.')}`;
    };
    const ketua = pengurusList.find((p) => /ketua\s*rt/i.test(p.jabatan || ''));
    const sekretaris = pengurusList.find((p) => /sekretaris/i.test(p.jabatan || ''));
    const waBtns = [];
    if (ketua && ketua.hp) {
      waBtns.push(`<a href="${toWaHref(ketua.hp)}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">WA Ketua RT</a>`);
    }
    if (sekretaris && sekretaris.hp) {
      waBtns.push(`<a href="${toWaHref(sekretaris.hp)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">WA Sekretaris</a>`);
    }
    waBtns.push(`<button type="button" class="btn btn-outline btn-sm" onclick="navigateTo('faq')">Baca FAQ</button>`);
    waBtns.push(`<button type="button" class="btn btn-outline btn-sm" onclick="navigateTo('pengurus')">Semua Kontak</button>`);

    quickContactEl.innerHTML = `
      <div class="quick-contact-strip">
        <div>
          <div class="quick-contact-info">Butuh bantuan cepat?</div>
          <div class="quick-contact-sub">Hubungi Pengurus RT 01 RW 06 atau cek kontak darurat.</div>
        </div>
        <div class="quick-contact-actions">${waBtns.join('')}</div>
      </div>
    `;
  }
}

function renderWarga() {
  const tbody = document.getElementById('tbodyWarga');
  const useFull = state.warga.length > 0;
  const kepalaKkSet = new Set(
    state.warga
      .filter((w) => w.hubungan === 'Kepala Keluarga' && String(w.kk || '').trim() !== '')
      .map((w) => String(w.kk).trim())
  );
  const sourceList = useFull
    ? state.warga
        .filter((w) => {
          if (w.hubungan === 'Kepala Keluarga') return true;
          if (w.hubungan === 'Istri') {
            const kkKey = String(w.kk || '').trim();
            return !kkKey || !kepalaKkSet.has(kkKey);
          }
          return false;
        })
        .map((w) => {
          const kkKey = String(w.kk || '').trim();
          const anggotaSamaKk = kkKey
            ? state.warga.filter((a) => String(a.kk || '').trim() === kkKey)
            : [w];
          return {
            id: w.id,
            nama: w.nama,
            hubungan: w.hubungan,
            gender: w.gender,
            alamat: w.alamat,
            status: w.status,
            kk: w.kk,
            jumlah_anggota: anggotaSamaKk.length,
            anggota_info: anggotaSamaKk
              .filter((a) => a.id !== w.id)
              .map((a) => ({ nama: a.nama, hubungan: a.hubungan })),
          };
        })
    : (state.direktoriWarga || []);

  if (!sourceList.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state">Belum ada data warga.</td></tr>';
    return;
  }

  const q = document.getElementById('searchWarga').value.trim().toLowerCase();
  const statusFilter = document.getElementById('filterStatusWarga').value;
  const genderFilter = document.getElementById('filterGenderWarga').value;

  const filtered = sourceList
    .map((w) => {
      const anggotaList = Array.isArray(w.anggota_info) ? w.anggota_info : [];
      const matchedAnggota = q
        ? anggotaList.filter((a) => String(a.nama || '').toLowerCase().includes(q))
        : [];
      const matchDirect = !q || [w.nama, w.alamat, w.hubungan].some((v) => String(v || '').toLowerCase().includes(q));
      const matchQ = matchDirect || matchedAnggota.length > 0;
      const matchStatus = !statusFilter || w.status === statusFilter;
      const matchGender = !genderFilter || w.gender === genderFilter;
      return matchQ && matchStatus && matchGender ? { ...w, _matchedAnggota: matchedAnggota } : null;
    })
    .filter(Boolean);

  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state">Tidak ada data kepala keluarga, istri, atau anggota yang cocok.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map((w) => {
    const kkVal = w.no_kk || w.kk || '';
    const clickAttr = useFull && w.kk
      ? `style="cursor:pointer;" onclick="showAnggotaKeluarga('${escapeHtml(w.kk)}')" title="Klik untuk melihat anggota keluarga"`
      : `style="cursor:pointer;" onclick="showAnggotaKeluargaPublic(${Number(w.id)})" title="Klik untuk melihat anggota keluarga"`;
    const roleSub = w.hubungan
      ? `<div style="font-size:0.76rem; font-weight:500; color:var(--text-muted); margin-top:0.12rem;">${escapeHtml(w.hubungan)}</div>`
      : '';
    const matchedSub = w._matchedAnggota && w._matchedAnggota.length > 0
      ? `<div style="font-size:0.78rem; font-weight:500; color:var(--primary); margin-top:0.18rem;">Cocok anggota: ${w._matchedAnggota.map((a) => `${escapeHtml(a.nama)} (${escapeHtml(a.hubungan || 'Anggota')})`).join(', ')}</div>`
      : '';
    return `
      <tr ${clickAttr}>
        <td><div style="font-weight:700;">${escapeHtml(w.nama)}</div>${roleSub}${matchedSub}</td>
        <td><code>${escapeHtml(kkVal ? maskLeadingDigits(kkVal) : '-')}</code></td>
        <td>${w.gender === 'Laki-laki' ? 'L' : 'P'}</td>
        <td>${escapeHtml(w.alamat)}</td>
        <td><span class="badge ${w.status === 'Tetap' ? 'badge-teal' : 'badge-warning'}">${escapeHtml(w.status)}</span></td>
        <td><span class="badge badge-info">${Number(w.jumlah_anggota || 1)} Orang</span></td>
      </tr>
    `;
  }).join('');

  // Hindari kartu rumah ganda di Peta Blok untuk KK yang sama
  const seenHouseKeys = new Set();
  const uniqueHouses = filtered.filter((w) => {
    const key = (w.kk || w.no_kk || w.alamat || String(w.id)).trim().toLowerCase();
    if (seenHouseKeys.has(key)) return false;
    seenHouseKeys.add(key);
    return true;
  });

  renderPetaBlok(uniqueHouses, document.getElementById('wargaPetaWrap'), (houseId, houseKk) => {
    if (useFull && houseKk) showAnggotaKeluarga(houseKk);
    else showAnggotaKeluargaPublic(Number(houseId));
  });
}

window.showAnggotaKeluarga = function (kk) {
  const anggota = state.warga.filter((w) => w.kk === kk);
  if (!anggota.length) return;
  const kepala = anggota.find((w) => w.hubungan === 'Kepala Keluarga') || anggota[0];

  document.getElementById('modalKeluargaTitle').textContent = `Keluarga ${kepala.nama}`;
  document.getElementById('modalKeluargaBody').innerHTML = `
    <div style="margin-bottom:1rem; font-size:0.86rem; color:var(--text-muted);">
      <div><strong>No. KK:</strong> <code>${escapeHtml(maskLeadingDigits(kk))}</code></div>
      <div><strong>Alamat:</strong> ${escapeHtml(kepala.alamat)}</div>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Nama Lengkap</th>
            <th>Hubungan</th>
            <th>L/P</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${anggota.map((a) => {
            const umur = typeof hitungUmur === 'function' ? hitungUmur(a.tgl_lahir) : null;
            const umurSub = umur !== null ? `<div style="font-size:0.75rem; color:var(--text-muted); font-weight:500;">${umur} tahun</div>` : '';
            return `
            <tr>
              <td><div style="font-weight:700;">${escapeHtml(a.nama)}</div>${umurSub}</td>
              <td>${escapeHtml(getHubunganLabel(a, state.warga))}</td>
              <td>${a.gender === 'Laki-laki' ? 'L' : 'P'}</td>
              <td><span class="badge ${a.status === 'Tetap' ? 'badge-teal' : 'badge-warning'}">${escapeHtml(a.status)}</span></td>
            </tr>
          `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
  openModal('modalAnggotaKeluarga');
};

window.showAnggotaKeluargaPublic = async function (kepalaId) {
  const titleEl = document.getElementById('modalKeluargaTitle');
  const bodyEl = document.getElementById('modalKeluargaBody');
  const kepala = (state.direktoriWarga || []).find((w) => Number(w.id) === Number(kepalaId));

  titleEl.textContent = kepala ? `Keluarga ${kepala.nama}` : 'Anggota Keluarga';
  bodyEl.innerHTML = '<div class="empty-state">Memuat anggota keluarga...</div>';
  openModal('modalAnggotaKeluarga');

  const anggota = await safeQuery(
    () => sb.rpc('get_anggota_keluarga', { p_kepala_id: Number(kepalaId) }),
    []
  );

  if (!anggota || !anggota.length) {
    bodyEl.innerHTML = '<div class="empty-state">Data anggota keluarga belum tersedia.</div>';
    return;
  }

  const headRow = anggota.find((a) => a.hubungan === 'Kepala Keluarga') || kepala || anggota[0];
  const kkVal = headRow.no_kk || headRow.kk || kepala?.no_kk || '';
  titleEl.textContent = `Keluarga ${headRow.nama}`;

  bodyEl.innerHTML = `
    <div style="margin-bottom:1rem; font-size:0.86rem; color:var(--text-muted);">
      ${kkVal ? `<div><strong>No. KK:</strong> <code>${escapeHtml(maskLeadingDigits(kkVal))}</code></div>` : ''}
      <div><strong>Alamat:</strong> ${escapeHtml(headRow.alamat || kepala?.alamat || '-')}</div>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Nama Lengkap</th>
            <th>Hubungan</th>
            <th>L/P</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${anggota.map((a) => {
            const umur = typeof hitungUmur === 'function' ? hitungUmur(a.tgl_lahir) : null;
            const umurSub = umur !== null ? `<div style="font-size:0.75rem; color:var(--text-muted); font-weight:500;">${umur} tahun</div>` : '';
            return `
            <tr>
              <td><div style="font-weight:700;">${escapeHtml(a.nama)}</div>${umurSub}</td>
              <td>${escapeHtml(a.hubungan)}</td>
              <td>${a.gender === 'Laki-laki' ? 'L' : 'P'}</td>
              <td><span class="badge ${a.status === 'Tetap' ? 'badge-teal' : 'badge-warning'}">${escapeHtml(a.status)}</span></td>
            </tr>
          `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
};

const publicKasCharts = {};

function renderKeuangan() {
  const { masuk, keluar, saldo } = getSaldoKas(state);
  const nominalIuran = state.iuranNominal || IURAN_NOMINAL;
  document.getElementById('keuanganStats').innerHTML = `
    <div class="stat-card">
      <div><div class="stat-label">Saldo Kas Saat Ini</div><div class="stat-value">${formatRupiah(saldo)}</div></div>
      <div class="stat-icon teal">Rp</div>
    </div>
    <div class="stat-card">
      <div><div class="stat-label">Total Pemasukan</div><div class="stat-value">${formatRupiah(masuk)}</div></div>
      <div class="stat-icon green">+</div>
    </div>
    <div class="stat-card">
      <div><div class="stat-label">Total Pengeluaran</div><div class="stat-value">${formatRupiah(keluar)}</div></div>
      <div class="stat-icon amber">-</div>
    </div>
    <div class="stat-card">
      <div><div class="stat-label">Iuran Wajib / KK</div><div class="stat-value">${formatRupiah(nominalIuran)}</div></div>
      <div class="stat-icon blue">/bln</div>
    </div>
  `;

  const jenisFilter = document.getElementById('filterJenisKas').value;
  const rows = state.kas
    .filter((k) => !jenisFilter || k.jenis === jenisFilter)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || Number(b.id) - Number(a.id));

  document.getElementById('tbodyKas').innerHTML = rows.map((k) => `
    <tr>
      <td>${formatTanggal(k.tanggal)}</td>
      <td style="font-weight:600;">${escapeHtml(k.keterangan)}</td>
      <td><span class="badge badge-neutral">${escapeHtml(k.kategori)}</span></td>
      <td><span class="badge ${k.jenis === 'Masuk' ? 'badge-success' : 'badge-danger'}">${k.jenis === 'Masuk' ? 'Pemasukan' : 'Pengeluaran'}</span></td>
      <td style="font-weight:700; color:${k.jenis === 'Masuk' ? 'var(--success)' : 'var(--danger)'};">
        ${k.jenis === 'Masuk' ? '+' : '-'} ${formatRupiah(k.nominal)}
      </td>
    </tr>
  `).join('') || '<tr><td colspan="5" class="empty-state">Belum ada transaksi kas.</td></tr>';

  const bulanGrafikEl = document.getElementById('filterBulanGrafikKas');
  const selectedMonth = populateKasMonthFilter(bulanGrafikEl, state.kas);
  renderKasCharts(state.kas, selectedMonth, publicKasCharts);
}

function renderSurat() {
  const statusFilter = document.getElementById('filterStatusSurat').value;
  const mySurat = getMySuratHistory();
  const rows = mySurat.filter((s) => !statusFilter || s.status === statusFilter);

  document.getElementById('tbodySurat').innerHTML = rows.map((s) => `
    <tr>
      <td>
        <div style="font-weight:700;">${escapeHtml(s.nomor)}</div>
        <div style="font-size:0.78rem; color:var(--text-muted);">${formatTanggalDenganJam(s.tanggal, s.created_at)}</div>
      </td>
      <td style="font-weight:600;">${escapeHtml(s.pemohon)}</td>
      <td>${escapeHtml(s.jenis)}</td>
      <td style="max-width:260px;">${escapeHtml(s.keperluan)}</td>
      <td>${renderStatusBadge(s.status)}</td>
      <td>
        ${s.status === 'Selesai'
          ? `<div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
              <button class="btn btn-outline btn-sm" onclick="previewSurat(${s.id})">Lihat</button>
              <button class="btn btn-primary btn-sm" onclick="downloadSuratById(${s.id})">Download</button>
            </div>`
          : '<span style="font-size:0.78rem; color:var(--text-muted);">Menunggu Admin</span>'}
      </td>
    </tr>
  `).join('') || '<tr><td colspan="6" class="empty-state">Belum ada riwayat pengajuan surat dari perangkat ini.</td></tr>';
}

function renderKegiatan() {
  const activePengumuman = state.pengumuman.filter((p) => !isPengumumanArchived(p));
  document.getElementById('listPengumuman').innerHTML = activePengumuman.map((p) => `
    <div class="feed-item">
      <div class="feed-item-header">
        <span class="feed-item-title">${escapeHtml(p.judul)}</span>
        <span class="badge badge-teal">${escapeHtml(p.kategori)}</span>
      </div>
      <div class="feed-item-meta">Jadwal: ${formatTanggal(p.tanggal)}${p.createdAt ? ` • Diposting ${formatJam24(p.createdAt)} WIB` : ''}</div>
      <div style="font-size:0.9rem; color:#334155;">${escapeHtml(p.isi)}</div>
      ${p.lampiran ? `<div style="margin-top:0.5rem;"><button type="button" class="btn btn-primary btn-sm" onclick="previewPengumumanLampiran(${p.id})">Lihat Surat Pemberitahuan</button></div>` : ''}
    </div>
  `).join('') || '<div class="empty-state">Belum ada pengumuman aktif.</div>';

  const sortedEvents = [...(state.events || [])]
    .filter((ev) => !isEventArchived(ev))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  document.getElementById('listEvents').innerHTML = sortedEvents.map((ev) => `
    <div class="feed-item">
      <div class="feed-item-header">
        <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
          <span class="feed-item-title">${escapeHtml(ev.nama)}</span>
          ${isEventOngoing(ev) ? '<span class="badge-live"><span class="live-dot"></span>Sedang Berlangsung</span>' : ''}
        </div>
        <span class="badge badge-info">${formatTanggal(ev.tanggal)}</span>
      </div>
      <div class="feed-item-meta">${escapeHtml(ev.waktu)} • ${escapeHtml(ev.lokasi)}</div>
      <div style="font-size:0.9rem; color:#334155;">${escapeHtml(ev.keterangan)}</div>
      ${ev.lampiran ? `<div style="margin-top:0.5rem;"><button type="button" class="btn btn-primary btn-sm" onclick="previewEventLampiran(${ev.id})">Lihat Surat Acara</button></div>` : ''}
    </div>
  `).join('') || '<div class="empty-state">Belum ada acara terdekat.</div>';

  const arsipPengumumanEl = document.getElementById('listArsipPengumuman');
  if (arsipPengumumanEl) {
    const arsipPengumuman = [...(state.pengumuman || [])]
      .filter((p) => isPengumumanArchived(p))
      .sort((a, b) => String(b.createdAt || b.tanggal).localeCompare(String(a.createdAt || a.tanggal)));
    arsipPengumumanEl.innerHTML = arsipPengumuman.map((p) => `
      <div class="feed-item">
        <div class="feed-item-header">
          <span class="feed-item-title">${escapeHtml(p.judul)}</span>
          <div style="display:flex; gap:0.4rem; align-items:center;">
            <span class="badge badge-neutral">Diarsipkan</span>
            <span class="badge badge-teal">${escapeHtml(p.kategori)}</span>
          </div>
        </div>
        <div class="feed-item-meta">Diposting: ${formatTanggalDenganJam(p.tanggal, p.createdAt)}</div>
        <div style="font-size:0.9rem; color:#334155;">${escapeHtml(p.isi)}</div>
        ${p.lampiran ? `<div style="margin-top:0.5rem;"><button type="button" class="btn btn-primary btn-sm" onclick="previewPengumumanLampiran(${p.id})">Lihat Surat Pemberitahuan</button></div>` : ''}
      </div>
    `).join('') || '<div class="empty-state">Belum ada arsip pengumuman.</div>';
  }

  const arsipEl = document.getElementById('listArsipEvents');
  if (arsipEl) {
    const arsipEvents = [...(state.events || [])]
      .filter((ev) => isEventArchived(ev))
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    arsipEl.innerHTML = arsipEvents.map((ev) => `
      <div class="feed-item">
        <div class="feed-item-header">
          <span class="feed-item-title">${escapeHtml(ev.nama)}</span>
          <div style="display:flex; gap:0.4rem; align-items:center;">
            <span class="badge badge-success">Selesai</span>
            <span class="badge badge-neutral">${formatTanggal(ev.tanggal)}</span>
          </div>
        </div>
        <div class="feed-item-meta">${escapeHtml(ev.waktu)} • ${escapeHtml(ev.lokasi)}</div>
        <div style="font-size:0.9rem; color:#334155;">${escapeHtml(ev.keterangan)}</div>
        ${ev.lampiran ? `<div style="margin-top:0.5rem;"><button type="button" class="btn btn-primary btn-sm" onclick="previewEventLampiran(${ev.id})">Lihat Surat Acara</button></div>` : ''}
      </div>
    `).join('') || '<div class="empty-state">Belum ada arsip acara.</div>';
  }

  const todayName = RONDA_DAYS[new Date().getDay()];
  const rondaList = getRondaWithPlaceholders(state.ronda);
  document.getElementById('gridRonda').innerHTML = rondaList.map((r) => `
    <div class="ronda-card ${r.hari === todayName ? 'today' : ''}">
      <div class="ronda-day">
        <span>${escapeHtml(r.hari)}</span>
        ${r.hari === todayName ? '<span class="badge badge-teal">Malam Ini</span>' : ''}
      </div>
      <ul class="ronda-members">
        ${r.petugas.length
          ? r.petugas.map((pt) => `<li>• ${escapeHtml(pt)}</li>`).join('')
          : '<li style="color:var(--text-muted); font-style:italic;">Belum ada petugas</li>'}
      </ul>
    </div>
  `).join('');
}

let activeChatLaporanId = null;
let pendingChatFotoFile = null;

function clearChatFotoPreview() {
  pendingChatFotoFile = null;
  const input = document.getElementById('chatLaporanFoto');
  const preview = document.getElementById('chatPhotoPreview');
  const img = document.getElementById('chatPhotoPreviewImg');
  if (input) input.value = '';
  if (preview) preview.style.display = 'none';
  if (img) img.removeAttribute('src');
}

function renderChatLaporanBody(laporanId) {
  const item = (state.laporan || []).find((l) => Number(l.id) === Number(laporanId));
  if (!item) return;

  const titleEl = document.getElementById('chatLaporanTitle');
  const summaryEl = document.getElementById('chatLaporanSummary');
  const msgsEl = document.getElementById('chatLaporanMessages');
  const formEl = document.getElementById('formChatLaporan');
  const closedEl = document.getElementById('chatLaporanClosed');
  const idInput = document.getElementById('chatLaporanId');

  if (titleEl) titleEl.textContent = item.judul || 'Percakapan Aduan';
  if (idInput) idInput.value = item.id;

  if (summaryEl) {
    summaryEl.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem; flex-wrap:wrap;">
        <div>
          <div class="chat-summary-title">${escapeHtml(item.judul)}</div>
          <div class="chat-summary-meta">${escapeHtml(item.kategori)} • ${formatTanggal(item.tanggal)} • Pelapor: ${escapeHtml(item.pelapor)}</div>
        </div>
        ${renderLaporanStatusDotBadge(item.status)}
      </div>
      <div class="chat-summary-desc">${escapeHtml(item.isi)}</div>
      ${item.foto ? `<a href="${escapeHtml(item.foto)}" target="_blank" rel="noopener" class="chat-summary-foto"><img src="${escapeHtml(item.foto)}" alt="Foto detail aduan" /></a>` : ''}
    `;
  }

  const msgs = getLaporanMessages(state, item);
  if (msgsEl) {
    msgsEl.innerHTML = msgs.length
      ? msgs.map((m) => {
          const isMine = m.pengirimRole === 'warga';
          const sender = m.pengirimRole === 'admin'
            ? `${m.pengirimNama || 'Pengurus RT'} (Pengurus)`
            : (m.pengirimNama || item.pelapor || 'Warga');
          const fotoHtml = m.fotoUrl
            ? `<a href="${escapeHtml(m.fotoUrl)}" target="_blank" rel="noopener" class="chat-bubble-foto"><img src="${escapeHtml(m.fotoUrl)}" alt="Lampiran foto" /></a>`
            : '';
          return `
            <div class="chat-bubble ${isMine ? 'chat-bubble--mine' : ''}">
              <div class="chat-bubble-meta">${escapeHtml(sender)} • ${escapeHtml(formatChatWaktu(m.createdAt))}</div>
              ${m.isi ? `<div class="chat-bubble-text">${escapeHtml(m.isi)}</div>` : ''}
              ${fotoHtml}
            </div>
          `;
        }).join('')
      : '<div class="chat-empty">Belum ada balasan di percakapan ini.</div>';
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  const isClosed = item.status === 'Selesai';
  const canReply = !isClosed && isMyLaporan(item.id);
  if (formEl) formEl.style.display = canReply ? 'flex' : 'none';
  if (closedEl) {
    if (isClosed) {
      closedEl.style.display = 'block';
      closedEl.textContent = 'Percakapan ditutup karena aduan telah selesai.';
    } else if (!isMyLaporan(item.id)) {
      closedEl.style.display = 'block';
      closedEl.textContent = 'Hanya pelapor (dari perangkat pengirim) atau pengurus RT yang dapat mengirim balasan.';
    } else {
      closedEl.style.display = 'none';
    }
  }
}

window.openChatLaporan = function (id) {
  activeChatLaporanId = Number(id);
  clearChatFotoPreview();
  const isiEl = document.getElementById('chatLaporanIsi');
  if (isiEl) isiEl.value = '';
  renderChatLaporanBody(activeChatLaporanId);
  openModal('modalChatLaporan');
};

function renderLaporan() {
  const all = state.laporan || [];
  const berjalanCount = all.filter((l) => l.status !== 'Selesai').length;
  const selesaiCount = all.filter((l) => l.status === 'Selesai').length;
  const summaryEl = document.getElementById('laporanSummary');
  if (summaryEl) {
    summaryEl.textContent = `${berjalanCount} berjalan • ${selesaiCount} selesai`;
  }
  const container = document.getElementById('listLaporan');
  if (container) {
    container.innerHTML = buildLaporanGroupedHtml(state, { isAdmin: false });
  }
  const chatModal = document.getElementById('modalChatLaporan');
  if (chatModal && chatModal.classList.contains('open') && activeChatLaporanId) {
    renderChatLaporanBody(activeChatLaporanId);
  }
}

function buildPengurusCardHtml(p, isKetua = false) {
  const initials = String(p.nama || '?').split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();
  const waUrl = toWhatsAppUrl(p.hp);
  const telDigits = String(p.hp ?? '').replace(/[^0-9+]/g, '');
  const avatarHtml = p.foto_url
    ? `<img src="${escapeHtml(p.foto_url)}" alt="${escapeHtml(p.nama)}" />`
    : escapeHtml(initials);
  return `
    <div class="pengurus-card org-card ${isKetua ? 'org-card--ketua' : ''}">
      <div class="avatar-circle">${avatarHtml}</div>
      <div class="org-card-info">
        <div class="org-card-role">${escapeHtml(p.jabatan)}</div>
        <div class="org-card-name">${escapeHtml(p.nama)}</div>
        <div class="org-card-task">${escapeHtml(p.tugas)}</div>
        <div class="org-card-phone">HP/WA: ${escapeHtml(p.hp)}</div>
        <div class="org-card-actions">
          ${waUrl ? `<a href="${waUrl}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Hubungi WA</a>` : ''}
          ${telDigits ? `<a href="tel:${escapeHtml(telDigits)}" class="btn btn-outline btn-sm">Telepon</a>` : ''}
        </div>
      </div>
    </div>
  `;
}

function renderPengurus() {
  const list = state.pengurus || [];
  const container = document.getElementById('gridPengurus');

  if (!list.length) {
    container.innerHTML = '<div class="empty-state">Data pengurus belum tersedia.</div>';
  } else {
    const ketuaList = [];
    const intiList = [];
    const seksiList = [];

    list.forEach((p) => {
      const role = String(p.jabatan || '').toLowerCase();
      if (role.includes('ketua') && !role.includes('wakil')) {
        ketuaList.push(p);
      } else if (role.includes('sekretaris') || role.includes('bendahara') || role.includes('wakil')) {
        intiList.push(p);
      } else {
        seksiList.push(p);
      }
    });

    if (!ketuaList.length && list.length > 0) {
      const first = list[0];
      ketuaList.push(first);
      const idxInti = intiList.indexOf(first);
      if (idxInti > -1) intiList.splice(idxInti, 1);
      const idxSeksi = seksiList.indexOf(first);
      if (idxSeksi > -1) seksiList.splice(idxSeksi, 1);
    }

    const levelsHtml = [];
    if (ketuaList.length) {
      levelsHtml.push(`
        <div class="org-level org-level--top">
          ${ketuaList.map((p) => `<div class="org-node">${buildPengurusCardHtml(p, true)}</div>`).join('')}
        </div>
      `);
    }
    if (intiList.length) {
      levelsHtml.push(`
        <div class="org-level org-level--branch ${intiList.length === 1 ? 'org-level--single' : ''}">
          ${intiList.map((p) => `<div class="org-node">${buildPengurusCardHtml(p, false)}</div>`).join('')}
        </div>
      `);
    }
    if (seksiList.length) {
      levelsHtml.push(`
        <div class="org-level org-level--branch ${seksiList.length === 1 ? 'org-level--single' : ''}">
          ${seksiList.map((p) => `<div class="org-node">${buildPengurusCardHtml(p, false)}</div>`).join('')}
        </div>
      `);
    }

    container.innerHTML = `<div class="org-tree">${levelsHtml.join('')}</div>`;
  }

  document.getElementById('gridKontakDarurat').innerHTML = state.kontakDarurat.map((c) => {
    const waUrl = toWhatsAppUrl(c.nomor);
    const telDigits = String(c.nomor ?? '').replace(/[^0-9+]/g, '');
    return `
      <div class="feed-item" style="background:var(--surface);">
        <div class="feed-item-title">${escapeHtml(c.nama)}</div>
        <div style="font-size:1.05rem; font-weight:800; color:var(--primary);">${escapeHtml(c.nomor)}</div>
        <div class="feed-item-meta">${escapeHtml(c.ket)}</div>
        <div style="display:flex; gap:0.4rem; flex-wrap:wrap; margin-top:0.4rem;">
          ${waUrl ? `<a href="${waUrl}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Hubungi WA</a>` : ''}
          ${telDigits ? `<a href="tel:${escapeHtml(telDigits)}" class="btn btn-outline btn-sm">Telepon</a>` : ''}
        </div>
      </div>
    `;
  }).join('') || '<div class="empty-state">Kontak darurat belum tersedia.</div>';
}

function renderInventaris() {
  const items = state.inventaris || [];
  document.getElementById('tbodyInventaris').innerHTML = items.map((item) => {
    const badgeClass = item.kondisi === 'Baik' ? 'badge-success' : item.kondisi === 'Rusak Ringan' ? 'badge-warning' : 'badge-danger';
    return `
      <tr>
        <td style="font-weight:700;">${escapeHtml(item.nama)}</td>
        <td>${escapeHtml(item.jumlah)} Unit</td>
        <td><span class="badge ${badgeClass}">${escapeHtml(item.kondisi)}</span></td>
        <td>${escapeHtml(item.lokasi)}</td>
        <td>${escapeHtml(item.keterangan || '-')}</td>
      </tr>
    `;
  }).join('') || '<tr><td colspan="5" class="empty-state">Belum ada data inventaris.</td></tr>';
}

function renderKematian() {
  const items = [...(state.kematian || [])].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  document.getElementById('tbodyKematian').innerHTML = items.map((item) => `
    <tr>
      <td style="font-weight:700;">${escapeHtml(item.nama)}</td>
      <td>${escapeHtml(item.alamat)}</td>
      <td>${formatTanggalPanjang(item.tanggal)}</td>
      <td>${escapeHtml(item.pemakaman)}</td>
    </tr>
  `).join('') || '<tr><td colspan="4" class="empty-state">Belum ada data rukun kematian.</td></tr>';
}

let faqActiveCategory = 'Semua';
const openFaqIds = new Set();
let lastFaqSignature = '';

window.setFaqCategory = function (cat) {
  faqActiveCategory = cat || 'Semua';
  renderFaq(true);
};

function renderFaq(forceRerender = false) {
  const pillsEl = document.getElementById('faqCategoryPills');
  const listEl = document.getElementById('listFaq');
  const searchEl = document.getElementById('searchFaq');
  if (!listEl) return;

  // Simpan status FAQ yang sedang terbuka sebelum render ulang
  listEl.querySelectorAll('details.faq-item[data-faq-id]').forEach((el) => {
    const id = Number(el.dataset.faqId);
    if (el.open) openFaqIds.add(id);
    else openFaqIds.delete(id);
  });

  const allFaq = (state.faq || []).filter((f) => f.aktif !== false);
  const categories = ['Semua', ...Array.from(new Set(allFaq.map((f) => f.kategori || 'Umum')))];
  if (!categories.includes(faqActiveCategory)) faqActiveCategory = 'Semua';

  const q = (searchEl?.value || '').trim().toLowerCase();
  const filtered = allFaq.filter((f) => {
    const matchCat = faqActiveCategory === 'Semua' || (f.kategori || 'Umum') === faqActiveCategory;
    const matchQ = !q || [f.pertanyaan, f.jawaban, f.kategori].some((v) => String(v || '').toLowerCase().includes(q));
    return matchCat && matchQ;
  });

  // Hindari render ulang DOM kalau isi data & filter tidak berubah (mencegah kedip & nutup otomatis)
  const signature = JSON.stringify({
    cat: faqActiveCategory,
    q,
    items: filtered.map((f) => [f.id, f.urutan, f.kategori, f.pertanyaan, f.jawaban]),
  });
  if (!forceRerender && signature === lastFaqSignature) return;
  lastFaqSignature = signature;

  if (pillsEl) {
    pillsEl.innerHTML = categories.map((cat) => `
      <button type="button" class="faq-pill ${cat === faqActiveCategory ? 'active' : ''}" onclick="setFaqCategory('${escapeHtml(cat).replace(/'/g, "\\'")}')">${escapeHtml(cat)}</button>
    `).join('');
  }

  if (!filtered.length) {
    listEl.innerHTML = '<div class="empty-state">Tidak ada pertanyaan yang cocok dengan pencarian Anda.</div>';
    return;
  }

  listEl.innerHTML = filtered.map((f) => {
    const fid = Number(f.id);
    const isOpen = openFaqIds.has(fid);
    return `
      <details class="faq-item" data-faq-id="${fid}" ${isOpen ? 'open' : ''}>
        <summary class="faq-question">
          <span>${escapeHtml(f.pertanyaan)}</span>
          <svg class="faq-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
        </summary>
        <div class="faq-answer">
          <span class="faq-answer-cat">${escapeHtml(f.kategori || 'Umum')}</span>
          <div>${escapeHtml(f.jawaban)}</div>
        </div>
      </details>
    `;
  }).join('');

  listEl.querySelectorAll('details.faq-item[data-faq-id]').forEach((el) => {
    el.addEventListener('toggle', () => {
      const id = Number(el.dataset.faqId);
      if (el.open) openFaqIds.add(id);
      else openFaqIds.delete(id);
    });
  });
}

const VOTED_POLLING_KEY = 'rt01_rw06_voted_polling_v1';
let lastPollingSignature = '';

function getVotedPollingIds() {
  try {
    const raw = localStorage.getItem(VOTED_POLLING_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.map(Number) : []);
  } catch (e) {
    return new Set();
  }
}

function saveVotedPollingId(id) {
  const set = getVotedPollingIds();
  set.add(Number(id));
  try {
    localStorage.setItem(VOTED_POLLING_KEY, JSON.stringify(Array.from(set)));
  } catch (e) {}
}

const POLLING_GUIDE_SEEN_KEY = 'rt01_rw06_polling_guide_seen_v1';

function maybeShowPollingGuideModal() {
  if (currentPage !== 'polling') return;
  const hasPolls = (state.polling || []).length > 0;
  const btnCara = document.getElementById('btnCaraPolling');
  if (btnCara) btnCara.style.display = hasPolls ? '' : 'none';
  if (!hasPolls) return;
  try {
    if (sessionStorage.getItem(POLLING_GUIDE_SEEN_KEY) === '1') return;
    sessionStorage.setItem(POLLING_GUIDE_SEEN_KEY, '1');
  } catch (e) {}
  openModal('modalPanduanPolling');
}

function getPollingEffectiveStatus(p) {
  if (!p) return 'Ditutup';
  if (p.status === 'Ditutup') return 'Ditutup';
  const now = Date.now();
  if (p.mulai_pada) {
    const startMs = new Date(p.mulai_pada).getTime();
    if (!Number.isNaN(startMs) && now < startMs) return 'Terjadwal';
  }
  if (p.selesai_pada) {
    const endMs = new Date(p.selesai_pada).getTime();
    if (!Number.isNaN(endMs) && now >= endMs) return 'Ditutup';
  }
  return 'Aktif';
}

function formatPollingDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function updatePollingLiveDot() {
  const dot = document.getElementById('navPollingLiveDot');
  if (!dot) return;
  const hasLive = (state.polling || []).some((p) => getPollingEffectiveStatus(p) === 'Aktif');
  dot.style.display = hasLive ? 'inline-flex' : 'none';
}

function renderPollingBannerBeranda() {
  const bannerEl = document.getElementById('pollingBannerBeranda');
  if (!bannerEl) return;
  const activePolls = (state.polling || []).filter((p) => getPollingEffectiveStatus(p) === 'Aktif');
  if (!activePolls.length) {
    bannerEl.innerHTML = '';
    return;
  }
  const votedIds = getVotedPollingIds();
  const unvotedCount = activePolls.filter((p) => !votedIds.has(Number(p.id))).length;
  const labelText = unvotedCount > 0
    ? `Ada ${unvotedCount} polling warga aktif menunggu suara Anda`
    : `Ada ${activePolls.length} polling warga sedang berlangsung`;
  bannerEl.innerHTML = `
    <div class="polling-banner-beranda">
      <div>
        <div style="font-size:0.9rem; font-weight:700; color:var(--text);">${labelText}</div>
        <div style="font-size:0.78rem; color:var(--text-muted); margin-top:0.12rem;">Cukup isi Nama &amp; Blok rumah — terbuka dan mudah.</div>
      </div>
      <button type="button" class="btn btn-primary btn-sm" onclick="navigateTo('polling')">${unvotedCount > 0 ? 'Ikut Voting' : 'Lihat Hasil'}</button>
    </div>
  `;
}

function renderPolling(forceRerender = false) {
  updatePollingLiveDot();
  renderPollingBannerBeranda();
  maybeShowPollingGuideModal();
  const listEl = document.getElementById('listPolling');
  if (!listEl) return;

  const polls = state.polling || [];
  const suaraAll = state.pollingSuara || [];
  const votedIds = getVotedPollingIds();

  // Hindari menimpa input Nama/Blok warga saat auto-sync 6 detik jika data tidak berubah
  const signature = JSON.stringify({
    polls: polls.map((p) => [p.id, p.judul, p.deskripsi, p.status, p.mulai_pada, p.selesai_pada, getPollingEffectiveStatus(p), p.opsi]),
    suaraCount: suaraAll.length,
    lastSuaraId: suaraAll.length ? suaraAll[suaraAll.length - 1].id : 0,
    voted: Array.from(votedIds).sort((a, b) => a - b),
  });
  if (!forceRerender && signature === lastPollingSignature) return;
  lastPollingSignature = signature;

  if (!polls.length) {
    listEl.innerHTML = '<div class="empty-state">Belum ada polling warga saat ini.</div>';
    return;
  }

  listEl.innerHTML = polls.map((p) => {
    const pid = Number(p.id);
    const opsi = Array.isArray(p.opsi) ? p.opsi : [];
    const votes = suaraAll.filter((s) => Number(s.polling_id) === pid);
    const totalVotes = votes.length;
    const effStatus = getPollingEffectiveStatus(p);
    const isActive = effStatus === 'Aktif';
    const isScheduled = effStatus === 'Terjadwal';
    const hasVoted = votedIds.has(pid);

    const scheduleParts = [];
    if (p.mulai_pada) scheduleParts.push(`Buka: ${formatPollingDateTime(p.mulai_pada)}`);
    if (p.selesai_pada) scheduleParts.push(`Tutup: ${formatPollingDateTime(p.selesai_pada)}`);
    const scheduleHtml = scheduleParts.length
      ? `<div class="polling-meta">${scheduleParts.join(' • ')}</div>`
      : '';

    const resultsHtml = opsi.map((label, idx) => {
      const count = votes.filter((v) => Number(v.pilihan_index) === idx).length;
      const pct = totalVotes ? Math.round((count / totalVotes) * 100) : 0;
      return `
        <div class="polling-result-row">
          <div class="polling-result-top">
            <span>${escapeHtml(label)}</span>
            <span style="color:var(--text-muted); font-size:0.8rem;">${count} suara (${pct}%)</span>
          </div>
          <div class="polling-bar-track">
            <div class="polling-bar-fill" style="width:${pct}%;"></div>
          </div>
        </div>
      `;
    }).join('');

    const formHtml = isScheduled ? `
      <div class="polling-options">
        <div class="empty-state" style="padding:0.9rem;">Polling ini belum dibuka.${p.mulai_pada ? ` Akan dibuka otomatis pada <strong>${formatPollingDateTime(p.mulai_pada)}</strong>.` : ''}</div>
      </div>
    ` : (isActive && !hasVoted) ? `
      <form onsubmit="return submitPollingVote(event, ${pid})">
        <div class="polling-options">
          ${opsi.map((label, idx) => `
            <label class="polling-radio-row">
              <input type="radio" name="poll_opt_${pid}" value="${idx}" required />
              <span>${escapeHtml(label)}</span>
            </label>
          `).join('')}
        </div>
        <div class="polling-voter-inputs">
          <div>
            <label for="poll_nama_${pid}" style="display:block; font-size:0.78rem; font-weight:600; margin-bottom:0.2rem;">Nama Anda *</label>
            <input type="text" id="poll_nama_${pid}" class="input-control" placeholder="Contoh: Pak Budi" required />
          </div>
          <div>
            <label for="poll_blok_${pid}" style="display:block; font-size:0.78rem; font-weight:600; margin-bottom:0.2rem;">Blok / No. Rumah *</label>
            <input type="text" id="poll_blok_${pid}" class="input-control" placeholder="Contoh: K-28" required />
          </div>
          <button type="submit" class="btn btn-primary" id="btnVote_${pid}">Kirim Suara</button>
        </div>
      </form>
    ` : `
      <div class="polling-options">${resultsHtml}</div>
      ${hasVoted && isActive ? '<div style="margin-top:0.55rem; font-size:0.8rem; font-weight:600; color:var(--primary);">Terima kasih, suara Anda sudah tercatat.</div>' : ''}
    `;

    const votersHtml = votes.length ? `
      <div class="polling-voters-wrap">
        <div class="polling-voters-title">Sudah memilih (${votes.length} warga):</div>
        <div class="polling-voters-list">
          ${votes.map((v) => `<span class="polling-voter-chip">${escapeHtml(v.nama_pemilih)} (${escapeHtml(v.blok)})</span>`).join('')}
        </div>
      </div>
    ` : '';

    const badgeCls = isActive ? 'badge-teal' : (isScheduled ? 'badge-warning' : 'badge-neutral');

    return `
      <div class="polling-card">
        <div class="polling-header">
          <div>
            <div class="polling-title">${escapeHtml(p.judul)}</div>
            ${p.deskripsi ? `<div class="polling-desc">${escapeHtml(p.deskripsi)}</div>` : ''}
            <div class="polling-meta">${totalVotes} suara terkumpul</div>
            ${scheduleHtml}
          </div>
          <span class="badge ${badgeCls}">${effStatus}</span>
        </div>
        ${formHtml}
        ${votersHtml}
      </div>
    `;
  }).join('');
}

window.submitPollingVote = async function (e, pollingId) {
  e.preventDefault();
  const checked = document.querySelector(`input[name="poll_opt_${pollingId}"]:checked`);
  const namaEl = document.getElementById(`poll_nama_${pollingId}`);
  const blokEl = document.getElementById(`poll_blok_${pollingId}`);
  const btn = document.getElementById(`btnVote_${pollingId}`);

  const nama = (namaEl?.value || '').trim();
  const blok = (blokEl?.value || '').trim();
  if (!checked || !nama || !blok) {
    showToast('Pilih salah satu opsi dan isi Nama & Blok terlebih dahulu.');
    return false;
  }

  const origText = btn ? btn.textContent : 'Kirim Suara';
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Mengirim...';
  }
  try {
    const { error } = await sb.from('polling_suara').insert({
      polling_id: Number(pollingId),
      nama_pemilih: nama,
      blok,
      pilihan_index: Number(checked.value),
    });
    if (error) {
      if (String(error.code) === '23505') {
        showToast('Nama dan Blok tersebut sudah pernah memilih pada polling ini.');
        return false;
      }
      throw error;
    }
    saveVotedPollingId(pollingId);
    showToast('Terima kasih! Suara Anda berhasil dikirim.');
    await refreshPublicData();
    renderPolling(true);
  } catch (err) {
    showToast('Gagal mengirim suara: ' + (err.message || 'Terjadi kesalahan.'));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }
  return false;
};

function renderAll() {
  updateBadges();
  renderDashboard();
  renderWarga();
  renderKeuangan();
  renderSurat();
  renderKegiatan();
  renderLaporan();
  renderPengurus();
  renderInventaris();
  renderKematian();
  renderFaq();
  renderPolling();
}

async function refreshPublicData() {
  state = await fetchPublicState();
  const mySurat = getMySuratHistory();
  if (typeof sb !== 'undefined' && mySurat.length > 0) {
    const nomors = mySurat.map((s) => s.nomor).filter(Boolean);
    if (nomors.length > 0) {
      const remoteRows = await safeQuery(
        () => sb.from('surat').select('id, nomor, nik, status').in('nomor', nomors),
        []
      );
      syncMySuratHistoryFromRows(remoteRows);
    }
  }
  renderAll();
}

window.showDetailPengumuman = function (id) {
  const p = state.pengumuman.find((item) => item.id === id);
  if (!p) return;
  document.getElementById('modalDetailTitle').textContent = 'Detail Pengumuman';
  document.getElementById('modalDetailBody').innerHTML = `
    <div style="display:flex; flex-direction:column; gap:0.75rem;">
      <div>
        <span class="badge badge-teal">${escapeHtml(p.kategori)}</span>
        <span style="font-size:0.82rem; color:var(--text-muted); margin-left:0.5rem;">${formatTanggalDenganJam(p.tanggal, p.createdAt)}</span>
      </div>
      <h4 style="font-size:1.05rem; font-weight:700;">${escapeHtml(p.judul)}</h4>
      <p style="font-size:0.92rem; color:#334155; line-height:1.6;">${escapeHtml(p.isi)}</p>
      ${p.lampiran ? `<div><button type="button" class="btn btn-primary btn-sm" onclick="previewPengumumanLampiran(${p.id})">Lihat Surat Pemberitahuan</button></div>` : ''}
    </div>
  `;
  openModal('modalDetailInfo');
};

window.showDetailEvent = function (id) {
  const ev = (state.events || []).find((item) => item.id === id);
  if (!ev) return;
  document.getElementById('modalDetailTitle').textContent = 'Detail Acara Terdekat';
  document.getElementById('modalDetailBody').innerHTML = `
    <div style="display:flex; flex-direction:column; gap:0.75rem;">
      <div>
        <span class="badge badge-info">${formatTanggal(ev.tanggal)}</span>
      </div>
      <h4 style="font-size:1.05rem; font-weight:700;">${escapeHtml(ev.nama)}</h4>
      <div style="font-size:0.86rem; color:var(--text-muted);">
        <div><strong>Waktu:</strong> ${escapeHtml(ev.waktu)}</div>
        <div><strong>Lokasi:</strong> ${escapeHtml(ev.lokasi)}</div>
      </div>
      <p style="font-size:0.92rem; color:#334155; line-height:1.6;">${escapeHtml(ev.keterangan)}</p>
      ${ev.lampiran ? `<div><button type="button" class="btn btn-primary btn-sm" onclick="previewEventLampiran(${ev.id})">Lihat Surat Acara</button></div>` : ''}
    </div>
  `;
  openModal('modalDetailInfo');
};

window.previewPengumumanLampiran = function (id) {
  const p = state.pengumuman.find((item) => item.id === id);
  if (p && p.lampiran) previewLampiran(p.lampiran, p.lampiranNama, 'Surat Pemberitahuan');
};

window.previewEventLampiran = function (id) {
  const ev = (state.events || []).find((item) => item.id === id);
  if (ev && ev.lampiran) previewLampiran(ev.lampiran, ev.lampiranNama, 'Surat Acara');
};

let activePreviewSurat = null;

function buildSuratHtml(s) {
  return `
    <div class="surat-kop">
      <h4>RUKUN TETANGGA 01 RUKUN WARGA 06</h4>
      <h4>KELURAHAN TUNGGORONO</h4>
      <p>Sekretariat: Jl. Tunggorono Indah Blok A No. 01, Kelurahan Tunggorono</p>
    </div>
    <div class="surat-title">
      <h5>${escapeHtml(s.jenis)}</h5>
      <div>Nomor: ${escapeHtml(s.nomor)}</div>
    </div>
    <p>Yang bertanda tangan di bawah ini, Ketua RT 01 RW 06 Kelurahan Tunggorono, menerangkan dengan sebenarnya bahwa:</p>
    <table class="surat-table">
      <tr><td style="width:160px;">Nama Lengkap</td><td style="width:16px;">:</td><td><strong>${escapeHtml(s.pemohon)}</strong></td></tr>
      <tr><td>NIK</td><td>:</td><td>${escapeHtml(s.nik)}</td></tr>
      <tr><td>Alamat</td><td>:</td><td>${escapeHtml(s.alamat)}</td></tr>
      <tr><td>Keperluan</td><td>:</td><td>${escapeHtml(s.keperluan)}</td></tr>
    </table>
    <p>Demikian surat pengantar/keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.</p>
    <div class="surat-sign">
      <div class="surat-sign-box">
        <div>Jombang, ${formatTanggalPanjang(s.tanggal)}</div>
        <div>Ketua RT 01 RW 06</div>
        <div style="height:64px;"></div>
        <div><strong><u>${escapeHtml(getKetuaRtName(state))}</u></strong></div>
      </div>
    </div>
  `;
}

window.downloadSuratById = function (id) {
  const s = getMySuratHistory().find((item) => item.id === id);
  if (!s) return;
  const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(s.jenis)} - ${escapeHtml(s.pemohon)}</title>
  <style>
    body { font-family: 'Times New Roman', Times, serif; margin: 40px; color: #000; line-height: 1.55; }
    .surat-kop { text-align: center; border-bottom: 3px double #000; padding-bottom: 12px; margin-bottom: 20px; }
    .surat-kop h4 { margin: 2px 0; font-size: 16px; text-transform: uppercase; }
    .surat-kop p { margin: 4px 0 0; font-size: 13px; }
    .surat-title { text-align: center; margin-bottom: 20px; }
    .surat-title h5 { margin: 0 0 4px; text-decoration: underline; font-size: 15px; text-transform: uppercase; }
    .surat-table { width: 100%; margin: 12px 0 16px; border-collapse: collapse; }
    .surat-table td { padding: 3px 6px; vertical-align: top; }
    .surat-sign { margin-top: 36px; display: flex; justify-content: flex-end; }
    .surat-sign-box { text-align: center; width: 220px; }
  </style>
</head>
<body>${buildSuratHtml(s)}</body>
</html>`;
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = `${s.jenis}-${s.pemohon}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.href = url;
  a.download = `${safeName}.html`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Surat berhasil diunduh.');
};

window.previewSurat = function (id) {
  const s = getMySuratHistory().find((item) => item.id === id);
  if (!s) return;
  activePreviewSurat = s;
  document.getElementById('surat-print-area').innerHTML = buildSuratHtml(s);
  openModal('modalCetakSurat');
};

document.addEventListener('DOMContentLoaded', async () => {
  document.querySelectorAll('form').forEach((el) => el.setAttribute('autocomplete', 'off'));
  document.querySelectorAll('input').forEach((el) => el.setAttribute('autocomplete', 'one-time-code'));
  enforceNumericInputs(['suratNik']);

  const session = getSession();
  const linkAdmin = document.getElementById('linkPanelAdmin');
  if (session) {
    linkAdmin.href = 'admin.html';
    linkAdmin.querySelector('span').textContent = 'Panel Admin (Aktif)';
  } else if (typeof sb !== 'undefined') {
    try {
      const { data } = await sb.auth.getSession();
      if (data?.session?.user) {
        linkAdmin.href = 'admin.html';
        linkAdmin.querySelector('span').textContent = 'Panel Admin (Aktif)';
      }
    } catch (e) {
      // Abaikan jika gagal cek sesi publik
    }
  }

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.page));
  });

  const sidebarEl = document.getElementById('sidebar');
  const overlayEl = document.getElementById('sidebarOverlay');
  const menuToggleBtn = document.getElementById('menuToggle');
  const sidebarCloseBtn = document.getElementById('sidebarCloseBtn');

  function setSidebarOpen(isOpen) {
    sidebarEl.classList.toggle('open', isOpen);
    overlayEl.classList.toggle('open', isOpen);
    menuToggleBtn.classList.toggle('is-open', isOpen);
    sidebarCloseBtn.classList.toggle('is-open', isOpen);
    menuToggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  }

  menuToggleBtn.addEventListener('click', () => {
    setSidebarOpen(!sidebarEl.classList.contains('open'));
  });
  overlayEl.addEventListener('click', () => setSidebarOpen(false));
  sidebarCloseBtn.addEventListener('click', () => setSidebarOpen(false));

  // Swipe ke kiri untuk menutup sidebar di HP
  let touchStartX = 0;
  sidebarEl.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  sidebarEl.addEventListener('touchend', (e) => {
    const deltaX = e.changedTouches[0].clientX - touchStartX;
    if (deltaX < -55) setSidebarOpen(false);
  }, { passive: true });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.tab-panel').forEach((panel) => {
        panel.style.display = panel.id === btn.dataset.tab ? 'block' : 'none';
      });
    });
  });

  ['searchWarga', 'filterStatusWarga', 'filterGenderWarga'].forEach((id) => {
    document.getElementById(id).addEventListener('input', renderWarga);
  });
  document.querySelectorAll('[data-warga-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-warga-view]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const isPeta = btn.dataset.wargaView === 'peta';
      document.getElementById('wargaTableWrap').style.display = isPeta ? 'none' : 'block';
      document.getElementById('wargaPetaWrap').style.display = isPeta ? 'block' : 'none';
    });
  });
  document.getElementById('filterJenisKas').addEventListener('change', renderKeuangan);
  document.getElementById('filterBulanGrafikKas').addEventListener('change', (e) => {
    renderKasCharts(state.kas, e.target.value, publicKasCharts);
  });
  document.getElementById('filterStatusSurat').addEventListener('change', renderSurat);

  let pendingSuratKtpFile = null;
  document.getElementById('btnTambahSurat').addEventListener('click', () => {
    document.getElementById('formSurat').reset();
    document.getElementById('suratKtpPreview').style.display = 'none';
    document.getElementById('suratKtpImg').src = '';
    pendingSuratKtpFile = null;
    openModal('modalSurat');
  });

  async function handleSuratKtpFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const result = await compressMediaFile(file);
      pendingSuratKtpFile = result.file;
      document.getElementById('suratKtpImg').src = result.dataUrl;
      document.getElementById('suratKtpPreview').style.display = 'block';
      if (result.compressedSize < result.originalSize) {
        showToast(`Foto KTP dikompres: ${formatFileSize(result.originalSize)} → ${formatFileSize(result.compressedSize)}`);
      }
    } catch (err) {
      alert(err.message || 'Gagal memproses foto KTP.');
      e.target.value = '';
    }
  }
  document.getElementById('suratKtpKamera').addEventListener('change', handleSuratKtpFile);
  document.getElementById('suratKtpGaleri').addEventListener('change', handleSuratKtpFile);
  document.getElementById('btnHapusSuratKtp').addEventListener('click', () => {
    pendingSuratKtpFile = null;
    document.getElementById('suratKtpKamera').value = '';
    document.getElementById('suratKtpGaleri').value = '';
    document.getElementById('suratKtpImg').src = '';
    document.getElementById('suratKtpPreview').style.display = 'none';
  });

  document.getElementById('btnTambahLaporan').addEventListener('click', () => {
    document.getElementById('formLaporan').reset();
    document.getElementById('laporanFotoPreview').style.display = 'none';
    document.getElementById('laporanFotoImg').src = '';
    pendingLaporanFile = null;
    openModal('modalLaporan');
  });

  let pendingLaporanFile = null;
  async function handleLaporanFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const result = await compressMediaFile(file);
      pendingLaporanFile = result.file;
      document.getElementById('laporanFotoImg').src = result.dataUrl;
      document.getElementById('laporanFotoPreview').style.display = 'block';
      if (result.compressedSize < result.originalSize) {
        showToast(`Foto dikompres: ${formatFileSize(result.originalSize)} → ${formatFileSize(result.compressedSize)}`);
      }
    } catch (err) {
      alert(err.message || 'Gagal memproses foto.');
      e.target.value = '';
    }
  }
  document.getElementById('laporanFotoKamera').addEventListener('change', handleLaporanFile);
  document.getElementById('laporanFotoGaleri').addEventListener('change', handleLaporanFile);
  document.getElementById('btnHapusLaporanFoto').addEventListener('click', () => {
    pendingLaporanFile = null;
    document.getElementById('laporanFotoKamera').value = '';
    document.getElementById('laporanFotoGaleri').value = '';
    document.getElementById('laporanFotoImg').src = '';
    document.getElementById('laporanFotoPreview').style.display = 'none';
  });

  function showSuratAlert({ title, message, tips = [], showContact = false }) {
    const titleEl = document.getElementById('suratAlertTitle');
    const descEl = document.getElementById('suratAlertDesc');
    const tipsEl = document.getElementById('suratAlertTips');
    const contactBtn = document.getElementById('btnSuratAlertContact');

    if (titleEl) titleEl.textContent = title || 'Pengajuan Belum Bisa Dikirim';
    if (descEl) descEl.textContent = message || 'Terjadi kendala saat memproses pengajuan surat.';
    if (tipsEl) {
      if (tips.length > 0) {
        tipsEl.style.display = 'block';
        tipsEl.innerHTML = `<strong>Yang perlu dicek:</strong><ul>${tips.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>`;
      } else {
        tipsEl.style.display = 'none';
        tipsEl.innerHTML = '';
      }
    }
    if (contactBtn) {
      contactBtn.style.display = showContact ? 'inline-flex' : 'none';
    }
    openModal('modalSuratAlert');
  }

  const btnSuratAlertContact = document.getElementById('btnSuratAlertContact');
  if (btnSuratAlertContact) {
    btnSuratAlertContact.addEventListener('click', () => {
      closeModal('modalSuratAlert');
      closeModal('modalSurat');
      navigateTo('pengurus');
    });
  }

  document.getElementById('formSurat').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!pendingSuratKtpFile) {
      showSuratAlert({
        title: 'Foto KTP Wajib Diunggah',
        message: 'Lampirkan foto KTP pemohon terlebih dahulu agar pengurus RT dapat memverifikasi pengajuan surat Anda.',
        tips: ['Pilih foto KTP yang jelas dan tidak buram', 'Format gambar (JPG/PNG) sesuai kolom unggah'],
      });
      return;
    }
    if (typeof sb === 'undefined') {
      showSuratAlert({
        title: 'Koneksi Server Terputus',
        message: 'Portal belum terhubung ke server Supabase. Silakan muat ulang halaman dan coba lagi.',
      });
      return;
    }
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const origText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Memeriksa data...';

    try {
      const pemohonVal = document.getElementById('suratPemohon').value.trim();
      const nikVal = document.getElementById('suratNik').value.trim();

      // Cek apakah kombinasi NIK & nama terdaftar di tabel warga (via RPC server-side)
      const { data: isRegistered, error: verifyErr } = await sb.rpc('cek_warga_nik_nama', {
        p_nik: nikVal,
        p_nama: pemohonVal,
      });
      if (verifyErr) {
        throw new Error('Gagal memverifikasi data warga: ' + (verifyErr.message || 'Periksa koneksi Supabase.'));
      }
      if (!isRegistered) {
        showSuratAlert({
          title: 'Data Warga Tidak Ditemukan',
          message: 'Pengajuan surat belum bisa diproses karena kombinasi Nama dan NIK Anda tidak cocok dengan data warga RT 01 RW 06.',
          tips: [
            'Pastikan 16 digit NIK sesuai yang tertera di KTP',
            'Pastikan ejaan Nama Lengkap sama persis dengan data KK',
            'Jika baru pindah atau belum terdata, hubungi Pengurus RT',
          ],
          showContact: true,
        });
        return;
      }

      submitBtn.textContent = 'Mengunggah...';
      const uploadedKtp = await uploadMedia('surat-ktp', pendingSuratKtpFile);

      const payload = {
        nomor: '',
        tanggal: getTodayLocalISO(),
        pemohon: pemohonVal,
        nik: nikVal,
        jenis: document.getElementById('suratJenis').value,
        alamat: document.getElementById('suratAlamat').value.trim(),
        keperluan: document.getElementById('suratKeperluan').value.trim(),
        ktp_url: uploadedKtp.url,
        status: 'Menunggu',
      };

      const { error } = await sb.from('surat').insert(payload);
      if (error) throw error;

      pendingSuratKtpFile = null;
      saveMySuratHistoryItem({ id: Date.now(), ...payload });
      closeModal('modalSurat');
      renderAll();
      showToast('Pengajuan surat berhasil dikirim ke Admin RT.');
    } catch (err) {
      showSuratAlert({
        title: 'Pengajuan Surat Gagal Dikirim',
        message: err.message || 'Terjadi kesalahan saat mengirim pengajuan surat. Silakan coba lagi.',
        showContact: true,
      });
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
  });

  document.getElementById('formLaporan').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (typeof sb === 'undefined') {
      alert('Koneksi Supabase belum tersedia.');
      return;
    }

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const origText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = pendingLaporanFile ? 'Mengunggah...' : 'Mengirim...';

    try {
      let fotoUrl = '';
      if (pendingLaporanFile) {
        const uploaded = await uploadMedia('laporan', pendingLaporanFile);
        fotoUrl = uploaded.url;
      }
      const payload = {
        tanggal: getTodayLocalISO(),
        pelapor: document.getElementById('laporanPelapor').value.trim(),
        kategori: document.getElementById('laporanKategori').value,
        judul: document.getElementById('laporanJudul').value.trim(),
        isi: document.getElementById('laporanIsi').value.trim(),
        foto_url: fotoUrl,
        status: 'Baru',
      };

      const { data: inserted, error } = await sb.from('laporan').insert(payload).select('id').single();
      if (error) throw error;
      if (inserted && inserted.id) {
        saveMyLaporanId(inserted.id);
      }

      pendingLaporanFile = null;
      closeModal('modalLaporan');
      await refreshPublicData();
      showToast('Laporan warga berhasil dikirim.');
    } catch (err) {
      alert('Gagal mengirim laporan: ' + (err.message || 'Terjadi kesalahan.'));
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
  });

  const formDaftarWarga = document.getElementById('formDaftarWarga');
  const DRAFT_WARGA_KEY = 'rt01_rw06_draft_daftar_warga_v1';
  if (formDaftarWarga) {
    const draftInfoEl = document.getElementById('daftarDraftInfo');
    const btnSimpanDraft = document.getElementById('btnSimpanDraftWarga');

    const updateDraftInfo = (savedAt) => {
      if (!draftInfoEl) return;
      if (!savedAt) {
        draftInfoEl.style.display = 'none';
        draftInfoEl.textContent = '';
        return;
      }
      draftInfoEl.style.display = 'block';
      draftInfoEl.textContent = `Draft tersimpan di perangkat ini • ${formatChatWaktu(savedAt)}`;
    };

    const umurPreviewEl = document.getElementById('daftarUmurPreview');
    const tglLahirEl = document.getElementById('daftarTglLahir');

    const updateUmurPreview = () => {
      if (!umurPreviewEl || !tglLahirEl) return;
      const umur = typeof hitungUmur === 'function' ? hitungUmur(tglLahirEl.value) : null;
      umurPreviewEl.textContent = umur !== null ? `Umur: ${umur} tahun` : '';
    };

    if (tglLahirEl) {
      tglLahirEl.max = getTodayLocalISO();
      tglLahirEl.addEventListener('input', updateUmurPreview);
      tglLahirEl.addEventListener('change', updateUmurPreview);
    }

    const readFormValues = () => ({
      nama: document.getElementById('daftarNama').value.trim(),
      nik: document.getElementById('daftarNik').value.trim(),
      kk: document.getElementById('daftarKk').value.trim(),
      hp: document.getElementById('daftarHp').value.trim(),
      alamat: document.getElementById('daftarAlamat').value.trim(),
      gender: document.getElementById('daftarGender').value,
      hubungan: document.getElementById('daftarHubungan').value,
      status_tinggal: document.getElementById('daftarStatus').value,
      tgl_lahir: tglLahirEl ? tglLahirEl.value : '',
    });

    const loadDraftWarga = () => {
      try {
        const raw = localStorage.getItem(DRAFT_WARGA_KEY);
        if (!raw) return;
        const draft = JSON.parse(raw);
        if (!draft || typeof draft !== 'object') return;
        if (draft.nama) document.getElementById('daftarNama').value = draft.nama;
        if (draft.nik) document.getElementById('daftarNik').value = draft.nik;
        if (draft.kk) document.getElementById('daftarKk').value = draft.kk;
        if (draft.hp) document.getElementById('daftarHp').value = draft.hp;
        if (draft.alamat) document.getElementById('daftarAlamat').value = draft.alamat;
        if (draft.gender) document.getElementById('daftarGender').value = draft.gender;
        if (draft.hubungan) document.getElementById('daftarHubungan').value = draft.hubungan;
        if (draft.status_tinggal) document.getElementById('daftarStatus').value = draft.status_tinggal;
        if (draft.tgl_lahir && tglLahirEl) tglLahirEl.value = draft.tgl_lahir;
        updateUmurPreview();
        updateDraftInfo(draft.savedAt);
      } catch (e) {
        console.warn('Gagal memuat draft pendaftaran warga:', e);
      }
    };

    const clearDraftWarga = () => {
      localStorage.removeItem(DRAFT_WARGA_KEY);
      updateDraftInfo(null);
    };

    ['daftarNik', 'daftarKk', 'daftarHp', 'suratNik'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => {
        const cleaned = el.value.replace(/\D/g, '');
        if (el.value !== cleaned) el.value = cleaned;
      });
    });

    loadDraftWarga();

    if (btnSimpanDraft) {
      btnSimpanDraft.addEventListener('click', () => {
        const values = readFormValues();
        const hasAny = Object.values(values).some((v) => String(v || '').trim() !== '');
        if (!hasAny) {
          showToast('Isi minimal satu kolom sebelum menyimpan draft.');
          return;
        }
        const savedAt = new Date().toISOString();
        localStorage.setItem(DRAFT_WARGA_KEY, JSON.stringify({ ...values, savedAt }));
        updateDraftInfo(savedAt);
        showToast('Draft pendaftaran warga disimpan di perangkat ini.');
      });
    }

    const btnResetWarga = document.getElementById('btnResetDaftarWarga');
    const btnConfirmResetWarga = document.getElementById('btnConfirmResetWarga');
    if (btnResetWarga) {
      btnResetWarga.addEventListener('click', () => {
        const values = readFormValues();
        const hasAny = Object.values(values).some((v) => String(v || '').trim() !== '');
        const hasDraft = Boolean(localStorage.getItem(DRAFT_WARGA_KEY));
        if (!hasAny && !hasDraft) {
          showToast('Formulir sudah kosong.');
          return;
        }
        openModal('modalConfirmResetWarga');
      });
    }
    if (btnConfirmResetWarga) {
      btnConfirmResetWarga.addEventListener('click', () => {
        formDaftarWarga.reset();
        clearDraftWarga();
        const successBox = document.getElementById('daftarWargaSuccess');
        if (successBox) successBox.style.display = 'none';
        closeModal('modalConfirmResetWarga');
        showToast('Formulir dan draft berhasil direset.');
      });
    }

    formDaftarWarga.addEventListener('reset', () => {
      clearDraftWarga();
      const successBox = document.getElementById('daftarWargaSuccess');
      if (successBox) successBox.style.display = 'none';
    });

    formDaftarWarga.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (typeof sb === 'undefined') {
        showSuratAlert({
          title: 'Koneksi Server Terputus',
          message: 'Portal belum terhubung ke server Supabase. Silakan muat ulang halaman dan coba lagi.',
        });
        return;
      }

      const { nama, nik, kk, hp, alamat, gender, hubungan, status_tinggal, tgl_lahir } = readFormValues();

      if (!/^\d{16}$/.test(nik) || !/^\d{16}$/.test(kk)) {
        showSuratAlert({
          title: 'Format NIK / No. KK Belum Sesuai',
          message: 'NIK dan No. KK wajib terdiri dari tepat 16 digit angka.',
          tips: ['Pastikan tidak ada spasi atau tanda baca pada NIK dan No. KK'],
        });
        return;
      }

      const btn = document.getElementById('btnKirimDaftarWarga');
      const origText = btn ? btn.textContent : 'Kirim Pendaftaran';
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Mengirim...';
      }

      try {
        const { error } = await sb.from('pendaftaran_warga').insert({
          nama,
          nik,
          kk,
          hp,
          alamat,
          gender,
          hubungan,
          status_tinggal,
          tgl_lahir: tgl_lahir || null,
          status: 'Menunggu',
        });
        if (error) throw error;

        formDaftarWarga.reset();
        clearDraftWarga();
        if (typeof updateUmurPreview === 'function') updateUmurPreview();

        const successBox = document.getElementById('daftarWargaSuccess');
        if (successBox) {
          const kontakPengurus = (state.pengurus || []).filter((p) => {
            const role = String(p.jabatan || '').toLowerCase();
            return (role.includes('ketua') && !role.includes('wakil')) || role.includes('sekretaris');
          });
          const waButtonsHtml = kontakPengurus
            .map((p) => {
              const baseWa = toWhatsAppUrl(p.hp);
              if (!baseWa) return '';
              const pesan = encodeURIComponent(
                `Halo ${p.jabatan} (${p.nama}), saya ${nama} (${alamat}) baru saja mengirim pendaftaran warga baru di Portal RT 01 RW 06. Mohon dibantu untuk verifikasinya. Terima kasih.`
              );
              return `<a href="${baseWa}?text=${pesan}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">WA ${escapeHtml(p.jabatan)} — ${escapeHtml(p.nama)}</a>`;
            })
            .filter(Boolean)
            .join('');

          successBox.innerHTML = `
            <div>Pendaftaran atas nama <strong>${escapeHtml(nama)}</strong> berhasil dikirim dan sedang menunggu verifikasi Pengurus RT 01 RW 06.</div>
            ${waButtonsHtml ? `
              <div style="margin-top:0.75rem; font-size:0.84rem; font-weight:500; color:var(--text);">
                Ingin segera dikonfirmasi? Hubungi langsung pengurus via WhatsApp:
              </div>
              <div style="margin-top:0.5rem; display:flex; gap:0.5rem; flex-wrap:wrap;">
                ${waButtonsHtml}
              </div>
            ` : `
              <div style="margin-top:0.55rem; font-size:0.83rem; font-weight:500; color:var(--text-muted);">
                Anda dapat menghubungi pengurus melalui menu <button type="button" class="btn btn-outline btn-sm" style="margin-left:0.25rem;" onclick="navigateTo('pengurus')">Pengurus &amp; Kontak</button>
              </div>
            `}
          `;
          successBox.style.display = 'block';
          successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        showToast('Pendaftaran warga baru berhasil dikirim untuk diverifikasi.');
      } catch (err) {
        showSuratAlert({
          title: 'Pendaftaran Gagal Dikirim',
          message: err.message || 'Terjadi kesalahan saat mengirim formulir. Silakan coba lagi.',
          showContact: true,
        });
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = origText;
        }
      }
    });
  }

  const chatFotoInput = document.getElementById('chatLaporanFoto');
  if (chatFotoInput) {
    chatFotoInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      pendingChatFotoFile = file;
      const preview = document.getElementById('chatPhotoPreview');
      const img = document.getElementById('chatPhotoPreviewImg');
      const nameEl = document.getElementById('chatPhotoPreviewName');
      if (img) img.src = URL.createObjectURL(file);
      if (nameEl) nameEl.textContent = file.name;
      if (preview) preview.style.display = 'flex';
    });
  }

  const btnHapusChatPhoto = document.getElementById('btnHapusChatPhoto');
  if (btnHapusChatPhoto) {
    btnHapusChatPhoto.addEventListener('click', clearChatFotoPreview);
  }

  const formChatLaporan = document.getElementById('formChatLaporan');
  if (formChatLaporan) {
    formChatLaporan.addEventListener('submit', async (e) => {
      e.preventDefault();
      const laporanId = Number(document.getElementById('chatLaporanId')?.value || activeChatLaporanId);
      const item = (state.laporan || []).find((l) => Number(l.id) === laporanId);
      if (!item || item.status === 'Selesai' || !isMyLaporan(item.id)) return;

      const isiEl = document.getElementById('chatLaporanIsi');
      const isi = (isiEl?.value || '').trim();
      if (!isi && !pendingChatFotoFile) {
        alert('Tulis pesan atau lampirkan foto terlebih dahulu.');
        return;
      }

      const btn = document.getElementById('btnKirimChatLaporan');
      const origText = btn ? btn.textContent : 'Kirim Pesan';
      if (btn) {
        btn.disabled = true;
        btn.textContent = pendingChatFotoFile ? 'Mengunggah...' : 'Mengirim...';
      }

      try {
        let fotoUrl = '';
        if (pendingChatFotoFile) {
          const uploaded = await uploadMedia('laporan', pendingChatFotoFile);
          fotoUrl = uploaded.url;
        }
        const { error } = await sb.from('laporan_pesan').insert({
          laporan_id: item.id,
          pengirim_role: 'warga',
          pengirim_nama: item.pelapor || 'Warga',
          isi,
          foto_url: fotoUrl,
        });
        if (error) throw error;

        if (isiEl) isiEl.value = '';
        clearChatFotoPreview();
        await refreshPublicData();
        renderChatLaporanBody(item.id);
        showToast('Pesan berhasil dikirim.');
      } catch (err) {
        alert('Gagal mengirim pesan: ' + (err.message || 'Terjadi kesalahan.'));
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = origText;
        }
      }
    });
  }

  const initialPage = window.location.hash.replace('#', '');
  navigateTo(initialPage || 'dashboard', false);
  window.addEventListener('hashchange', () => {
    const page = window.location.hash.replace('#', '') || 'dashboard';
    navigateTo(page, false);
  });
  const searchFaqEl = document.getElementById('searchFaq');
  if (searchFaqEl) {
    searchFaqEl.addEventListener('input', renderFaq);
  }

  initScrollReveal();
  await refreshPublicData();
  setupRealtimeUpdates();
});

let scrollRevealObserver = null;

function initScrollReveal(scope = document) {
  const root = scope || document;
  // Di halaman selain Beranda, otomatis tandai kartu utama & stats-grid agar ikut animasi halus
  const sectionEl = root.classList?.contains('page-section') ? root : null;
  if (sectionEl && sectionEl.id !== 'page-dashboard') {
    sectionEl.querySelectorAll('.card, .stats-grid').forEach((el) => {
      if (!el.closest('.modal-backdrop') && !el.classList.contains('scroll-reveal')) {
        el.classList.add('scroll-reveal');
      }
    });
  }

  const targets = Array.from(root.querySelectorAll('.scroll-reveal')).filter(
    (el) => !el.classList.contains('is-visible')
  );
  if (!targets.length) return;

  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  if (!scrollRevealObserver) {
    scrollRevealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
    );
  }

  requestAnimationFrame(() => {
    targets.forEach((el) => scrollRevealObserver.observe(el));
  });
}

let publicRealtimeChannel = null;

function setupRealtimeUpdates() {
  if (typeof sb === 'undefined' || publicRealtimeChannel) return;

  let reloadTimer = null;
  const refreshSoon = () => {
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(async () => {
      try {
        await refreshPublicData();
      } catch (err) {
        console.warn('Gagal menyegarkan data realtime:', err);
      }
    }, 400);
  };

  const publicTables = [
    'pengaturan',
    'kas',
    'iuran',
    'pengumuman',
    'events',
    'laporan',
    'laporan_pesan',
    'ronda',
    'pengurus',
    'kontak_darurat',
    'inventaris',
    'kematian',
    'faq',
    'polling',
    'polling_suara',
  ];

  let channel = sb.channel('portal-rt-public');
  publicTables.forEach((table) => {
    channel = channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table },
      refreshSoon
    );
  });

  publicRealtimeChannel = channel.subscribe();

  // Sinkronisasi ringan untuk status surat (RLS) & browser HP yang memutus WebSocket
  const syncTimer = setInterval(() => {
    if (!document.hidden) refreshSoon();
  }, 6000);

  const onTabActive = () => {
    if (!document.hidden) refreshSoon();
  };
  document.addEventListener('visibilitychange', onTabActive);
  window.addEventListener('focus', onTabActive);

  window.addEventListener('beforeunload', () => {
    clearInterval(syncTimer);
    document.removeEventListener('visibilitychange', onTabActive);
    window.removeEventListener('focus', onTabActive);
    if (publicRealtimeChannel) sb.removeChannel(publicRealtimeChannel);
  });
}
