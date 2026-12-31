const ADMIN_META = {
  dashboard: { title: 'Beranda Admin', subtitle: 'Pusat kendali pengurus RT 01 RW 06 Kelurahan Tunggorono' },
  keuangan: { title: 'Kelola Kas & Iuran', subtitle: 'Catat transaksi kas dan kelola iuran bulanan per KK' },
  pengumuman: { title: 'Kelola Pengumuman', subtitle: 'Publikasikan informasi resmi ke Portal Warga' },
  event: { title: 'Kelola Acara Terdekat', subtitle: 'Atur agenda kegiatan dan acara terdekat warga' },
  'arsip-acara': { title: 'Arsip Acara & Pengumuman', subtitle: 'Acara yang sudah selesai dan pengumuman yang telah melewati 24 jam' },
  ronda: { title: 'Atur Jadwal Ronda', subtitle: 'Kelola daftar petugas Siskamling Senin sampai Minggu' },
  surat: { title: 'Surat Menyurat', subtitle: 'Proses permohonan surat warga, ubah status, dan cetak surat' },
  warga: { title: 'Kelola Data Warga', subtitle: 'Tambah, edit, hapus, dan ekspor database warga RT 01 RW 06' },
  'pendaftaran-warga': { title: 'Verifikasi Warga Baru', subtitle: 'Periksa, setujui, atau tolak pendaftaran warga baru dari Portal Warga' },
  laporan: { title: 'Tindak Lanjut Aduan', subtitle: 'Kelola aspirasi dan laporan lingkungan dari warga' },
  inventaris: { title: 'Kelola Data Inventaris', subtitle: 'Catat, ubah, dan pantau kondisi aset barang milik RT 01 RW 06' },
  kematian: { title: 'Rukun Kematian', subtitle: 'Kelola data warga yang meninggal dunia beserta lokasi pemakaman' },
  pengurus: { title: 'Pengurus & Kontak Penting', subtitle: 'Kelola struktur pengurus RT 01 RW 06 dan nomor layanan darurat' },
  faq: { title: 'Kelola Panduan & FAQ', subtitle: 'Tambah, ubah, dan atur urutan pertanyaan yang tampil di Portal Warga' },
  polling: { title: 'Kelola Polling Warga', subtitle: 'Buat voting terbuka dan pantau hasil suara warga secara langsung' },
  pemilu: { title: 'Kelola Pemilu RT', subtitle: 'Atur periode, kandidat, token pemilih, dan pantau partisipasi pemilihan RT' },
  admins: { title: 'Kelola Akun Admin', subtitle: 'Daftarkan admin baru dan kelola akses pengurus' },
};

let state = getEmptyState();
let currentPage = 'dashboard';
let currentSession = getSession();

function navigateTo(page, updateHash = true) {
  const target = ADMIN_META[page] ? page : 'dashboard';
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
  const meta = ADMIN_META[target] || ADMIN_META.dashboard;
  document.getElementById('pageTitle').textContent = meta.title;
  document.getElementById('pageSubtitle').textContent = meta.subtitle;

  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('open');
  const mt = document.getElementById('menuToggle');
  const sc = document.getElementById('sidebarCloseBtn');
  if (mt) mt.classList.remove('is-open');
  if (sc) sc.classList.remove('is-open');
  renderAll();
}

function updateBadges() {
  document.getElementById('badgeWarga').textContent = state.warga.length;
  const badgePend = document.getElementById('badgePendaftaranWarga');
  if (badgePend) {
    badgePend.textContent = (state.pendaftaranWarga || []).filter((p) => p.status === 'Menunggu').length;
  }
  document.getElementById('badgeSurat').textContent = state.surat.filter((s) => s.status !== 'Selesai').length;
  document.getElementById('badgeLaporan').textContent = state.laporan.filter((l) => l.status !== 'Selesai').length;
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
  const eventLiveDot = document.getElementById('navAdminEventLiveDot');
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

function renderAdminGreeting() {
  const el = document.getElementById('adminGreetingBanner');
  if (!el) return;
  const now = new Date();
  const jabatan = currentSession?.jabatan ? String(currentSession.jabatan).trim() : '';
  const nama = currentSession?.nama ? String(currentSession.nama).trim() : 'Admin RT 01';
  const sapaanTarget = jabatan ? `${escapeHtml(jabatan)} — ${escapeHtml(nama)}` : escapeHtml(nama);
  const pendingSurat = state.surat.filter((s) => s.status !== 'Selesai').length;
  const openLaporan = state.laporan.filter((l) => l.status !== 'Selesai').length;
  const ringkasan = (pendingSurat === 0 && openLaporan === 0)
    ? 'Semua surat & aduan sudah beres'
    : `${pendingSurat} surat menunggu diproses • ${openLaporan} aduan belum selesai`;

  el.innerHTML = `
    <div class="greeting-title">${getGreetingText(now)}, ${sapaanTarget}</div>
    <div class="greeting-sub">${formatHariTanggalIndo(now)} • ${ringkasan}</div>
  `;
}

window.quickAdminAction = function (target) {
  if (target === 'pengumuman') {
    navigateTo('pengumuman');
    const btn = document.getElementById('btnTambahPengumuman');
    if (btn) btn.click();
  } else if (target === 'event') {
    navigateTo('event');
    const btn = document.getElementById('btnTambahEvent');
    if (btn) btn.click();
  } else if (target === 'kas') {
    navigateTo('keuangan');
    const btn = document.getElementById('btnTambahKas');
    if (btn) btn.click();
  }
};

function renderDashboard() {
  renderAdminGreeting();
  const kkList = getUniqueKKList(state);
  const { saldo } = getSaldoKas(state);
  const pendingSurat = state.surat.filter((s) => s.status !== 'Selesai').length;
  const openLaporan = state.laporan.filter((l) => l.status !== 'Selesai').length;

  const verifyAlertEl = document.getElementById('adminVerifyAlert');
  if (verifyAlertEl) {
    const pendingVerifyCount = (state.pendaftaranWarga || []).filter((p) => p.status !== 'Disetujui').length;
    if (pendingVerifyCount > 0) {
      verifyAlertEl.innerHTML = `
        <div class="alert-banner-action">
          <div>
            <div class="alert-banner-title">Ada ${pendingVerifyCount} pendaftar warga menunggu verifikasi</div>
            <div class="alert-banner-sub">Tinjau data warga baru agar segera masuk ke Direktori Warga.</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" onclick="navigateTo('pendaftaran-warga')">Periksa Sekarang</button>
        </div>
      `;
    } else {
      verifyAlertEl.innerHTML = '';
    }
  }

  document.getElementById('adminStats').innerHTML = `
    <div class="stat-card is-clickable" onclick="navigateTo('warga')" title="Kelola Data Warga">
      <div><div class="stat-label">Total Warga & KK</div><div class="stat-value">${state.warga.length} Jiwa</div><div class="stat-sub">${kkList.length} Kepala Keluarga</div></div>
      <div class="stat-icon teal">KK</div>
    </div>
    <div class="stat-card is-clickable" onclick="navigateTo('keuangan')" title="Kelola Kas & Iuran">
      <div><div class="stat-label">Saldo Kas RT</div><div class="stat-value">${formatRupiah(saldo)}</div><div class="stat-sub">${state.kas.length} transaksi tercatat</div></div>
      <div class="stat-icon green">Rp</div>
    </div>
    <div class="stat-card is-clickable" onclick="navigateTo('surat')" title="Kelola Surat Menyurat">
      <div><div class="stat-label">Surat Perlu Diproses</div><div class="stat-value">${pendingSurat} Berkas</div><div class="stat-sub">Dari ${state.surat.length} total surat</div></div>
      <div class="stat-icon amber">SRT</div>
    </div>
    <div class="stat-card is-clickable" onclick="navigateTo('laporan')" title="Tindak Lanjut Aduan">
      <div><div class="stat-label">Aduan Belum Selesai</div><div class="stat-value">${openLaporan} Laporan</div><div class="stat-sub">${(state.events || []).length} acara terdekat aktif</div></div>
      <div class="stat-icon blue">ADU</div>
    </div>
  `;

  const pendingSuratList = state.surat.filter((s) => s.status !== 'Selesai');
  document.getElementById('adminPendingSurat').innerHTML = pendingSuratList.slice(0, 4).map((s) => `
    <div class="feed-item">
      <div class="feed-item-header">
        <span class="feed-item-title">${escapeHtml(s.pemohon)} — ${escapeHtml(s.jenis)}</span>
        ${renderStatusBadge(s.status)}
      </div>
      <div class="feed-item-meta">${escapeHtml(s.nomor || 'Belum bernomor')} • ${formatTanggalDenganJam(s.tanggal, s.created_at)}</div>
    </div>
  `).join('') || '<div class="empty-state">Semua surat sudah selesai diproses.</div>';

  const openLaporanList = state.laporan.filter((l) => l.status !== 'Selesai');
  document.getElementById('adminPendingLaporan').innerHTML = openLaporanList.slice(0, 4).map((l) => `
    <div class="feed-item">
      <div class="feed-item-header">
        <span class="feed-item-title">${escapeHtml(l.judul)}</span>
        ${renderStatusBadge(l.status)}
      </div>
      <div class="feed-item-meta">Pelapor: ${escapeHtml(l.pelapor)} • ${formatTanggalDenganJam(l.tanggal, l.createdAt)}</div>
    </div>
  `).join('') || '<div class="empty-state">Tidak ada aduan yang tertunda.</div>';
}

const adminKasCharts = {};

function renderKeuangan() {
  const { masuk, keluar, saldo } = getSaldoKas(state);
  const nominalIuran = state.iuranNominal || IURAN_NOMINAL;
  document.getElementById('keuanganStats').innerHTML = `
    <div class="stat-card"><div><div class="stat-label">Saldo Kas Saat Ini</div><div class="stat-value">${formatRupiah(saldo)}</div></div><div class="stat-icon teal">Rp</div></div>
    <div class="stat-card"><div><div class="stat-label">Total Pemasukan</div><div class="stat-value">${formatRupiah(masuk)}</div></div><div class="stat-icon green">+</div></div>
    <div class="stat-card"><div><div class="stat-label">Total Pengeluaran</div><div class="stat-value">${formatRupiah(keluar)}</div></div><div class="stat-icon amber">-</div></div>
    <div class="stat-card"><div><div class="stat-label">Iuran Wajib / KK</div><div class="stat-value">${formatRupiah(nominalIuran)}</div></div><div class="stat-icon blue">/bln</div></div>
  `;
  const iuranTitleEl = document.getElementById('iuranTitle');
  if (iuranTitleEl) {
    iuranTitleEl.textContent = `Checklist Iuran Warga Per KK (${formatRupiah(nominalIuran)} / Bulan)`;
  }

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
      <td style="font-weight:700; color:${k.jenis === 'Masuk' ? 'var(--success)' : 'var(--danger)'};">${k.jenis === 'Masuk' ? '+' : '-'} ${formatRupiah(k.nominal)}</td>
      <td><button class="btn btn-danger-outline btn-sm" onclick="deleteKas(${k.id})">Hapus</button></td>
    </tr>
  `).join('') || '<tr><td colspan="6" class="empty-state">Belum ada transaksi kas.</td></tr>';

  renderIuranChecklist();
  const bulanGrafikEl = document.getElementById('filterBulanGrafikKas');
  const selectedMonth = populateKasMonthFilter(bulanGrafikEl, state.kas);
  renderKasCharts(state.kas, selectedMonth, adminKasCharts);
}

function renderIuranChecklist() {
  const selectBulan = document.getElementById('selectBulanIuran');
  if (!selectBulan.options.length) {
    BULAN_LIST.forEach((b) => {
      const opt = document.createElement('option');
      opt.value = b;
      opt.textContent = b;
      if (b === 'Desember 2026') opt.selected = true;
      selectBulan.appendChild(opt);
    });
  }
  const bulan = selectBulan.value;
  const paidList = state.iuran[bulan] || [];
  const kkList = getUniqueKKList(state);

  document.getElementById('tbodyIuran').innerHTML = kkList.map((item) => {
    const isPaid = paidList.includes(item.kk);
    return `
      <tr>
        <td>${escapeHtml(item.kk)}</td>
        <td style="font-weight:600;">${escapeHtml(item.kepala)}</td>
        <td>${escapeHtml(item.alamat)}</td>
        <td>${renderStatusBadge(isPaid ? 'Lunas' : 'Belum Lunas')}</td>
        <td>
          <button class="btn ${isPaid ? 'btn-outline' : 'btn-primary'} btn-sm btn-toggle-iuran"
            data-bulan="${escapeHtml(bulan)}"
            data-kk="${escapeHtml(item.kk)}"
            data-kepala="${escapeHtml(item.kepala)}">
            ${isPaid ? 'Batalkan Lunas' : 'Tandai Lunas'}
          </button>
        </td>
      </tr>
    `;
  }).join('') || '<tr><td colspan="5" class="empty-state">Belum ada data KK.</td></tr>';
}

function renderPengumumanDanEvent() {
  const activePengumuman = state.pengumuman.filter((p) => !isPengumumanArchived(p));
  document.getElementById('listPengumuman').innerHTML = activePengumuman.map((p) => `
    <div class="feed-item">
      <div class="feed-item-header">
        <div>
          <span class="feed-item-title">${escapeHtml(p.judul)}</span>
          <span class="badge badge-teal" style="margin-left:0.5rem;">${escapeHtml(p.kategori)}</span>
        </div>
        <div style="display:flex; gap:0.35rem;">
          <button class="btn btn-outline btn-sm" onclick="editPengumuman(${p.id})">Edit</button>
          <button class="btn btn-danger-outline btn-sm" onclick="deletePengumuman(${p.id})">Hapus</button>
        </div>
      </div>
      <div class="feed-item-meta">Tanggal: ${formatTanggalDenganJam(p.tanggal, p.createdAt)}</div>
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
        <div>
          <span class="feed-item-title">${escapeHtml(ev.nama)}</span>
          <span class="badge badge-info" style="margin-left:0.5rem;">${formatTanggal(ev.tanggal)}</span>
        </div>
        <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" onclick="markEventSelesai(${ev.id})">Tandai Selesai</button>
          <button class="btn btn-outline btn-sm" onclick="editEvent(${ev.id})">Edit</button>
          <button class="btn btn-danger-outline btn-sm" onclick="deleteEvent(${ev.id})">Hapus</button>
        </div>
      </div>
      <div class="feed-item-meta">${escapeHtml(ev.waktu)} • ${escapeHtml(ev.lokasi)}</div>
      <div style="font-size:0.9rem; color:#334155;">${escapeHtml(ev.keterangan)}</div>
      ${ev.lampiran ? `<div style="margin-top:0.5rem;"><button type="button" class="btn btn-primary btn-sm" onclick="previewEventLampiran(${ev.id})">Lihat Surat Acara</button></div>` : ''}
    </div>
  `).join('') || '<div class="empty-state">Belum ada acara terdekat aktif.</div>';

  const arsipPengumumanEl = document.getElementById('listArsipPengumuman');
  if (arsipPengumumanEl) {
    const arsipPengumuman = [...(state.pengumuman || [])]
      .filter((p) => isPengumumanArchived(p))
      .sort((a, b) => String(b.createdAt || b.tanggal).localeCompare(String(a.createdAt || a.tanggal)));
    arsipPengumumanEl.innerHTML = arsipPengumuman.map((p) => `
      <div class="feed-item">
        <div class="feed-item-header">
          <div>
            <span class="feed-item-title">${escapeHtml(p.judul)}</span>
            <span class="badge badge-neutral" style="margin-left:0.5rem;">Diarsipkan</span>
            <span class="badge badge-teal" style="margin-left:0.35rem;">${escapeHtml(p.kategori)}</span>
          </div>
          <div style="display:flex; gap:0.35rem;">
            <button class="btn btn-outline btn-sm" onclick="editPengumuman(${p.id})">Edit</button>
            <button class="btn btn-danger-outline btn-sm" onclick="deletePengumuman(${p.id})">Hapus</button>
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
          <div>
            <span class="feed-item-title">${escapeHtml(ev.nama)}</span>
            <span class="badge badge-success" style="margin-left:0.5rem;">Selesai</span>
            <span class="badge badge-neutral" style="margin-left:0.35rem;">${formatTanggal(ev.tanggal)}</span>
          </div>
          <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
            ${ev.selesai && isUpcomingOrToday(ev.tanggal) ? `<button class="btn btn-outline btn-sm" onclick="restoreEventAktif(${ev.id})">Kembalikan</button>` : ''}
            <button class="btn btn-danger-outline btn-sm" onclick="deleteEvent(${ev.id})">Hapus</button>
          </div>
        </div>
        <div class="feed-item-meta">${escapeHtml(ev.waktu)} • ${escapeHtml(ev.lokasi)}</div>
        <div style="font-size:0.9rem; color:#334155;">${escapeHtml(ev.keterangan)}</div>
        ${ev.lampiran ? `<div style="margin-top:0.5rem;"><button type="button" class="btn btn-primary btn-sm" onclick="previewEventLampiran(${ev.id})">Lihat Surat Acara</button></div>` : ''}
      </div>
    `).join('') || '<div class="empty-state">Belum ada arsip acara.</div>';
  }
}

function renderRonda() {
  const todayName = RONDA_DAYS[new Date().getDay()];
  const rondaList = getRondaWithPlaceholders(state.ronda);
  document.getElementById('gridRonda').innerHTML = rondaList.map((r) => `
    <div class="ronda-card ${r.hari === todayName ? 'today' : ''}">
      <div class="ronda-day">
        <span>${escapeHtml(r.hari)}</span>
        <button class="btn btn-outline btn-sm" onclick="editRonda('${escapeHtml(r.hari)}')">Edit</button>
      </div>
      <ul class="ronda-members">
        ${r.petugas.length
          ? r.petugas.map((pt) => `<li>• ${escapeHtml(pt)}</li>`).join('')
          : '<li style="color:var(--text-muted); font-style:italic;">Belum ada petugas terjadwal</li>'}
      </ul>
    </div>
  `).join('');
}

function renderSurat() {
  const statusFilter = document.getElementById('filterStatusSurat').value;
  const rows = state.surat.filter((s) => !statusFilter || s.status === statusFilter);

  document.getElementById('tbodySurat').innerHTML = rows.map((s) => `
    <tr>
      <td>
        <div style="font-weight:700;">${s.nomor ? escapeHtml(s.nomor) : '<span style="color:var(--text-muted); font-style:italic; font-weight:500;">Belum bernomor</span>'}</div>
        <div style="font-size:0.78rem; color:var(--text-muted);">${formatTanggalDenganJam(s.tanggal, s.created_at)}</div>
        <button class="btn btn-outline btn-sm" style="margin-top:0.35rem;" onclick="editNomorSurat(${s.id})">Edit Nomor</button>
      </td>
      <td>
        <div style="font-weight:600;">${escapeHtml(s.pemohon)}</div>
        <div style="font-size:0.78rem; color:var(--text-muted);">NIK: ${escapeHtml(s.nik)}</div>
      </td>
      <td>${escapeHtml(s.jenis)}</td>
      <td style="max-width:240px;">${escapeHtml(s.keperluan)}</td>
      <td>
        <select class="select-control" style="padding:0.3rem 0.5rem; font-size:0.8rem;" onchange="updateStatusSurat(${s.id}, this.value)">
          <option value="Menunggu" ${s.status === 'Menunggu' ? 'selected' : ''}>Menunggu</option>
          <option value="Diproses" ${s.status === 'Diproses' ? 'selected' : ''}>Diproses</option>
          <option value="Selesai" ${s.status === 'Selesai' ? 'selected' : ''}>Selesai</option>
        </select>
      </td>
      <td>
        <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
          ${s.ktp_url ? `<button class="btn btn-outline btn-sm" onclick="previewLampiran('${escapeHtml(s.ktp_url)}', 'ktp-${escapeHtml(s.nik)}.jpg', 'Foto KTP Pemohon')">Lihat KTP</button>` : ''}
          <button class="btn btn-outline btn-sm" onclick="previewSurat(${s.id})">Cetak</button>
          <button class="btn btn-danger-outline btn-sm" onclick="deleteSurat(${s.id})">Hapus</button>
        </div>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="6" class="empty-state">Belum ada surat.</td></tr>';
}

function renderWarga() {
  const q = document.getElementById('searchWarga').value.trim().toLowerCase();
  const statusFilter = document.getElementById('filterStatusWarga').value;

  const filtered = state.warga.filter((w) => {
    const matchQ = !q || [w.nama, w.nik, w.kk, w.alamat].some((v) => v.toLowerCase().includes(q));
    const matchStatus = !statusFilter || w.status === statusFilter;
    return matchQ && matchStatus;
  });

  document.getElementById('tbodyWarga').innerHTML = filtered.map((w) => {
    const umur = typeof hitungUmur === 'function' ? hitungUmur(w.tgl_lahir) : null;
    const umurSub = umur !== null ? `<div style="font-size:0.74rem; color:var(--text-muted);">${umur} th</div>` : '';
    return `
    <tr>
      <td><div style="font-weight:700;">${escapeHtml(w.nama)}</div><div style="font-size:0.78rem; color:var(--text-muted);">NIK: ${escapeHtml(w.nik)}</div></td>
      <td><div>${escapeHtml(w.kk)}</div><div style="font-size:0.78rem; color:var(--text-muted);">${escapeHtml(getHubunganLabel(w, state.warga))}</div></td>
      <td><div>${w.gender === 'Laki-laki' ? 'L' : 'P'}</div>${umurSub}</td>
      <td>${escapeHtml(w.alamat)}</td>
      <td><span class="badge ${w.status === 'Tetap' ? 'badge-teal' : 'badge-warning'}">${escapeHtml(w.status)}</span></td>
      <td>${escapeHtml(w.hp || '-')}</td>
      <td>
        <div style="display:flex; gap:0.35rem;">
          <button class="btn btn-outline btn-sm" onclick="editWarga(${w.id})">Edit</button>
          <button class="btn btn-danger-outline btn-sm" onclick="deleteWarga(${w.id})">Hapus</button>
        </div>
      </td>
    </tr>
  `;
  }).join('') || '<tr><td colspan="7" class="empty-state">Tidak ada data warga.</td></tr>';

  const houses = filtered
    .filter((w) => w.hubungan === 'Kepala Keluarga')
    .map((w) => ({
      ...w,
      jumlah_anggota: state.warga.filter((a) => a.kk === w.kk).length,
    }));
  renderPetaBlok(houses, document.getElementById('wargaPetaWrap'), (houseId) => {
    editWarga(Number(houseId));
  });
}

let activeAdminChatLaporanId = null;
let pendingAdminChatFotoFile = null;

function clearAdminChatFotoPreview() {
  pendingAdminChatFotoFile = null;
  const input = document.getElementById('chatLaporanFoto');
  const preview = document.getElementById('chatPhotoPreview');
  const img = document.getElementById('chatPhotoPreviewImg');
  if (input) input.value = '';
  if (preview) preview.style.display = 'none';
  if (img) img.removeAttribute('src');
}

function renderAdminChatLaporanBody(laporanId) {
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
          const isMine = m.pengirimRole === 'admin';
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
      : '<div class="chat-empty">Belum ada balasan. Kirim balasan pertama untuk otomatis mengubah status menjadi Diproses.</div>';
    msgsEl.scrollTop = msgsEl.scrollHeight;
  }

  const isClosed = item.status === 'Selesai';
  if (formEl) formEl.style.display = isClosed ? 'none' : 'flex';
  if (closedEl) {
    if (isClosed) {
      closedEl.style.display = 'block';
      closedEl.textContent = 'Percakapan ditutup karena aduan telah selesai.';
    } else {
      closedEl.style.display = 'none';
    }
  }
}

window.openChatLaporan = function (id) {
  activeAdminChatLaporanId = Number(id);
  clearAdminChatFotoPreview();
  const isiEl = document.getElementById('chatLaporanIsi');
  if (isiEl) isiEl.value = '';
  renderAdminChatLaporanBody(activeAdminChatLaporanId);
  openModal('modalChatLaporan');
};

function renderLaporan() {
  const all = state.laporan || [];
  const berjalanCount = all.filter((l) => l.status !== 'Selesai').length;
  const selesaiCount = all.filter((l) => l.status === 'Selesai').length;
  const summaryEl = document.getElementById('adminLaporanSummary');
  if (summaryEl) {
    summaryEl.textContent = `${berjalanCount} berjalan • ${selesaiCount} selesai`;
  }
  const container = document.getElementById('listLaporan');
  if (container) {
    container.innerHTML = buildLaporanGroupedHtml(state, { isAdmin: true });
  }
  const chatModal = document.getElementById('modalChatLaporan');
  if (chatModal && chatModal.classList.contains('open') && activeAdminChatLaporanId) {
    renderAdminChatLaporanBody(activeAdminChatLaporanId);
  }
}

function renderAdmins() {
  const admins = state.admins || [];
  document.getElementById('tbodyAdmins').innerHTML = admins.map((a) => {
    const isSelf = currentSession && a.username === currentSession.username;
    return `
      <tr>
        <td style="font-weight:700;">${escapeHtml(a.nama)} ${isSelf ? '<span class="badge badge-teal">Anda</span>' : ''}</td>
        <td><code>${escapeHtml(a.username)}</code></td>
        <td>${escapeHtml(a.jabatan)}</td>
        <td>${formatTanggal(a.createdAt)}</td>
        <td>
          ${a.isPrimary || isSelf
            ? '<span style="font-size:0.78rem; color:var(--text-muted);">Terlindungi</span>'
            : `<button class="btn btn-danger-outline btn-sm" onclick="deleteAdmin('${escapeHtml(a.id)}')">Hapus</button>`}
        </td>
      </tr>
    `;
  }).join('') || '<tr><td colspan="5" class="empty-state">Belum ada profil admin terdaftar.</td></tr>';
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
        <td>
          <div style="display:flex; gap:0.35rem;">
            <button class="btn btn-outline btn-sm" onclick="editInventaris(${item.id})">Edit</button>
            <button class="btn btn-danger-outline btn-sm" onclick="deleteInventaris(${item.id})">Hapus</button>
          </div>
        </td>
      </tr>
    `;
  }).join('') || '<tr><td colspan="6" class="empty-state">Belum ada data inventaris.</td></tr>';
}

function renderKematian() {
  const items = [...(state.kematian || [])].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  document.getElementById('tbodyKematian').innerHTML = items.map((item) => `
    <tr>
      <td style="font-weight:700;">${escapeHtml(item.nama)}</td>
      <td>${escapeHtml(item.alamat)}</td>
      <td>${formatTanggalPanjang(item.tanggal)}</td>
      <td>${escapeHtml(item.pemakaman)}</td>
      <td>
        <div style="display:flex; gap:0.35rem;">
          <button class="btn btn-outline btn-sm" onclick="editKematian(${item.id})">Edit</button>
          <button class="btn btn-danger-outline btn-sm" onclick="deleteKematian(${item.id})">Hapus</button>
        </div>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="5" class="empty-state">Belum ada data rukun kematian.</td></tr>';
}

function buildAdminPengurusCardHtml(p, isKetua = false) {
  const initials = (p.nama || 'P').split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();
  const waUrl = toWhatsAppUrl(p.hp);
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
        <div class="org-card-phone">
          HP/WA: ${waUrl ? `<a href="${waUrl}" target="_blank" rel="noopener" style="color:var(--primary); text-decoration:underline;">${escapeHtml(p.hp)}</a>` : escapeHtml(p.hp)}
        </div>
        <div class="org-card-actions">
          <button class="btn btn-outline btn-sm" onclick="editPengurus(${p.id})">Edit</button>
          <button class="btn btn-danger-outline btn-sm" onclick="deletePengurus(${p.id})">Hapus</button>
        </div>
      </div>
    </div>
  `;
}

function renderPengurusDanKontak() {
  const list = state.pengurus || [];
  const container = document.getElementById('gridPengurus');

  if (!list.length) {
    container.innerHTML = '<div class="empty-state">Belum ada data pengurus.</div>';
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
          ${ketuaList.map((p) => `<div class="org-node">${buildAdminPengurusCardHtml(p, true)}</div>`).join('')}
        </div>
      `);
    }
    if (intiList.length) {
      levelsHtml.push(`
        <div class="org-level org-level--branch ${intiList.length === 1 ? 'org-level--single' : ''}">
          ${intiList.map((p) => `<div class="org-node">${buildAdminPengurusCardHtml(p, false)}</div>`).join('')}
        </div>
      `);
    }
    if (seksiList.length) {
      levelsHtml.push(`
        <div class="org-level org-level--branch ${seksiList.length === 1 ? 'org-level--single' : ''}">
          ${seksiList.map((p) => `<div class="org-node">${buildAdminPengurusCardHtml(p, false)}</div>`).join('')}
        </div>
      `);
    }

    container.innerHTML = `<div class="org-tree">${levelsHtml.join('')}</div>`;
  }

  document.getElementById('gridKontakDarurat').innerHTML = (state.kontakDarurat || []).map((c) => `
    <div class="feed-item" style="background:var(--surface);">
      <div class="feed-item-title">${escapeHtml(c.nama)}</div>
      <div style="font-size:1.05rem; font-weight:800; color:var(--primary);">${escapeHtml(c.nomor)}</div>
      <div class="feed-item-meta">${escapeHtml(c.ket)}</div>
      <div style="display:flex; gap:0.4rem; justify-content:flex-end; margin-top:0.5rem;">
        <button class="btn btn-outline btn-sm" onclick="editKontak(${c.id})">Edit</button>
        <button class="btn btn-danger-outline btn-sm" onclick="deleteKontak(${c.id})">Hapus</button>
      </div>
    </div>
  `).join('') || '<div class="empty-state">Belum ada kontak penting.</div>';
}

function renderPendaftaranWarga() {
  const tbody = document.getElementById('tbodyPendaftaranWarga');
  if (!tbody) return;
  const allList = state.pendaftaranWarga || [];
  const list = allList.filter((p) => p.status !== 'Disetujui');
  const menunggu = list.filter((p) => p.status === 'Menunggu').length;
  const ditolak = list.filter((p) => p.status === 'Ditolak').length;
  const summaryEl = document.getElementById('pendaftaranWargaSummary');
  if (summaryEl) {
    summaryEl.textContent = ditolak > 0
      ? `${menunggu} menunggu verifikasi • ${ditolak} ditolak`
      : `${menunggu} menunggu verifikasi`;
  }

  tbody.innerHTML = list.map((p) => {
    const badgeCls = p.status === 'Ditolak' ? 'badge-danger' : 'badge-warning';
    const actions = p.status === 'Menunggu'
      ? `
        <button class="btn btn-primary btn-sm" onclick="openSetujuiWarga(${p.id})">Setujui</button>
        <button class="btn btn-outline btn-sm" onclick="tolakPendaftaranWarga(${p.id})">Tolak</button>
      `
      : `<button class="btn btn-danger-outline btn-sm" onclick="deletePendaftaranWarga(${p.id})">Hapus</button>`;

    const umur = typeof hitungUmur === 'function' ? hitungUmur(p.tgl_lahir) : null;
    const umurLabel = umur !== null ? ` • ${umur} thn` : '';
    return `
      <tr>
        <td>
          <div style="font-weight:700;">${escapeHtml(p.nama)}</div>
          <div style="font-size:0.78rem; color:var(--text-muted);">NIK: ${escapeHtml(p.nik)}${umurLabel}</div>
        </td>
        <td>
          <div><code>${escapeHtml(p.kk)}</code></div>
          <div style="font-size:0.78rem; color:var(--text-muted);">${escapeHtml(p.hubungan || 'Kepala Keluarga')} • ${escapeHtml(p.status_tinggal || 'Tetap')}</div>
        </td>
        <td>${p.gender === 'Laki-laki' ? 'L' : 'P'}</td>
        <td>${escapeHtml(p.alamat)}</td>
        <td>${escapeHtml(p.hp || '-')}</td>
        <td><span class="badge ${badgeCls}">${escapeHtml(p.status)}</span></td>
        <td><div style="display:flex; gap:0.35rem; flex-wrap:wrap;">${actions}</div></td>
      </tr>
    `;
  }).join('') || '<tr><td colspan="7" class="empty-state">Semua pendaftaran warga sudah diverifikasi.</td></tr>';
}

window.openSetujuiWarga = function (id) {
  const item = (state.pendaftaranWarga || []).find((p) => Number(p.id) === Number(id));
  if (!item) return;
  document.getElementById('setujuiWargaId').value = item.id;
  document.getElementById('setujuiWargaInfo').innerHTML = `
    <div><strong>${escapeHtml(item.nama)}</strong> (${escapeHtml(item.gender)})</div>
    <div>NIK: <code>${escapeHtml(item.nik)}</code> • No. KK: <code>${escapeHtml(item.kk)}</code></div>
    <div>Alamat: ${escapeHtml(item.alamat)} • HP: ${escapeHtml(item.hp || '-')}</div>
    <div>Isian pendaftar: <strong>${escapeHtml(item.hubungan || 'Kepala Keluarga')}</strong> • <strong>${escapeHtml(item.status_tinggal || 'Tetap')}</strong></div>
  `;
  document.getElementById('setujuiWargaHubungan').value = item.hubungan || 'Kepala Keluarga';
  document.getElementById('setujuiWargaStatus').value = item.status_tinggal || 'Tetap';
  openModal('modalSetujuiWarga');
};

window.tolakPendaftaranWarga = async function (id) {
  try {
    const { error } = await sb.from('pendaftaran_warga').update({ status: 'Ditolak' }).eq('id', id);
    if (error) throw error;
    await refreshAdminData();
    showToast('Pendaftaran warga ditolak.');
  } catch (err) {
    alert('Gagal menolak pendaftaran: ' + (err.message || 'Terjadi kesalahan.'));
  }
};

window.deletePendaftaranWarga = function (id) {
  deleteWithUndoSupabase({
    table: 'pendaftaran_warga',
    id,
    label: 'Pendaftaran warga',
    list: state.pendaftaranWarga,
    toDbRestore: (p) => ({
      nama: p.nama,
      nik: p.nik,
      kk: p.kk,
      hp: p.hp,
      alamat: p.alamat,
      gender: p.gender,
      hubungan: p.hubungan || 'Kepala Keluarga',
      status_tinggal: p.status_tinggal || 'Tetap',
      status: p.status,
    }),
  });
};

function renderFaq() {
  const tbody = document.getElementById('tbodyFaq');
  if (!tbody) return;
  const rows = [...(state.faq || [])].sort((a, b) => (a.urutan - b.urutan) || (a.id - b.id));
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-state">Belum ada FAQ. Klik "+ Tambah FAQ" untuk menambahkan.</td></tr>';
    return;
  }
  tbody.innerHTML = rows.map((f) => {
    const shortAns = String(f.jawaban || '').length > 110
      ? `${escapeHtml(String(f.jawaban).slice(0, 110))}...`
      : escapeHtml(f.jawaban || '');
    return `
      <tr>
        <td style="text-align:center; font-weight:700;">${Number(f.urutan || 0)}</td>
        <td>
          <div style="font-weight:700;">${escapeHtml(f.pertanyaan)}</div>
          <div style="font-size:0.78rem; color:var(--text-muted); margin-top:0.15rem;">${shortAns}</div>
        </td>
        <td><span class="badge badge-neutral">${escapeHtml(f.kategori || 'Umum')}</span></td>
        <td><span class="badge ${f.aktif ? 'badge-teal' : 'badge-warning'}">${f.aktif ? 'Aktif' : 'Disembunyikan'}</span></td>
        <td>
          <div style="display:flex; gap:0.35rem;">
            <button class="btn btn-outline btn-sm" onclick="editFaq(${Number(f.id)})">Edit</button>
            <button class="btn btn-danger-outline btn-sm" onclick="deleteFaq(${Number(f.id)})">Hapus</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

window.editFaq = function (id) {
  const f = (state.faq || []).find((item) => Number(item.id) === Number(id));
  if (!f) return;
  document.getElementById('modalFaqTitle').textContent = 'Edit FAQ';
  document.getElementById('faqId').value = f.id;
  document.getElementById('faqKategori').value = f.kategori || 'Umum';
  document.getElementById('faqUrutan').value = Number(f.urutan || 0);
  document.getElementById('faqPertanyaan').value = f.pertanyaan || '';
  document.getElementById('faqJawaban').value = f.jawaban || '';
  document.getElementById('faqAktif').checked = f.aktif !== false;
  openModal('modalFaq');
};

window.deleteFaq = function (id) {
  deleteWithUndoSupabase({
    table: 'faq',
    id,
    label: 'FAQ',
    list: state.faq,
    toDbRestore: mapFaqToDb,
  });
};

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

function renderPolling() {
  const liveDot = document.getElementById('navAdminPollingLiveDot');
  const polls = state.polling || [];
  if (liveDot) {
    const hasLive = polls.some((p) => getPollingEffectiveStatus(p) === 'Aktif');
    liveDot.style.display = hasLive ? 'inline-flex' : 'none';
  }

  const listEl = document.getElementById('listAdminPolling');
  if (!listEl) return;

  const suaraAll = state.pollingSuara || [];
  if (!polls.length) {
    listEl.innerHTML = '<div class="empty-state">Belum ada polling. Klik "+ Buat Polling" untuk membuat voting warga.</div>';
    return;
  }

  listEl.innerHTML = polls.map((p) => {
    const pid = Number(p.id);
    const opsi = Array.isArray(p.opsi) ? p.opsi : [];
    const votes = suaraAll.filter((s) => Number(s.polling_id) === pid);
    const totalVotes = votes.length;
    const effStatus = getPollingEffectiveStatus(p);
    const isClosedManual = p.status === 'Ditutup';
    const badgeCls = effStatus === 'Aktif' ? 'badge-teal' : (effStatus === 'Terjadwal' ? 'badge-warning' : 'badge-neutral');

    const scheduleParts = [];
    if (p.mulai_pada) scheduleParts.push(`Buka: ${formatPollingDateTime(p.mulai_pada)}`);
    if (p.selesai_pada) scheduleParts.push(`Tutup: ${formatPollingDateTime(p.selesai_pada)}`);
    const scheduleHtml = scheduleParts.length
      ? `<div class="polling-meta">${scheduleParts.join(' • ')}</div>`
      : '';

    const resultsHtml = opsi.map((label, idx) => {
      const count = votes.filter((v) => Number(v.pilihan_index) === idx).length;
      const pct = totalVotes ? Math.round((count / totalVotes) * 100) : 0;
      const who = votes
        .filter((v) => Number(v.pilihan_index) === idx)
        .map((v) => `${escapeHtml(v.nama_pemilih)} (${escapeHtml(v.blok)})`)
        .join(', ');
      return `
        <div class="polling-result-row">
          <div class="polling-result-top">
            <span>${escapeHtml(label)}</span>
            <span style="color:var(--text-muted); font-size:0.8rem;">${count} suara (${pct}%)</span>
          </div>
          <div class="polling-bar-track">
            <div class="polling-bar-fill" style="width:${pct}%;"></div>
          </div>
          ${who ? `<div style="font-size:0.74rem; color:var(--text-muted);">Pemilih: ${who}</div>` : ''}
        </div>
      `;
    }).join('');

    return `
      <div class="polling-card">
        <div class="polling-header">
          <div>
            <div class="polling-title">${escapeHtml(p.judul)}</div>
            ${p.deskripsi ? `<div class="polling-desc">${escapeHtml(p.deskripsi)}</div>` : ''}
            <div class="polling-meta">${totalVotes} total suara terkumpul</div>
            ${scheduleHtml}
          </div>
          <div style="display:flex; gap:0.4rem; align-items:center; flex-wrap:wrap;">
            <span class="badge ${badgeCls}">${effStatus}</span>
            <button type="button" class="btn btn-outline btn-sm" onclick="toggleStatusPolling(${pid}, '${isClosedManual ? 'Aktif' : 'Ditutup'}')">${isClosedManual ? 'Buka Lagi' : 'Tutup'}</button>
            <button type="button" class="btn btn-danger-outline btn-sm" onclick="deletePolling(${pid})">Hapus</button>
          </div>
        </div>
        <div class="polling-options">${resultsHtml}</div>
      </div>
    `;
  }).join('');
}

function buildPollingResultAnnouncement(poll) {
  const pid = Number(poll.id);
  const opsi = Array.isArray(poll.opsi) ? poll.opsi : [];
  const votes = (state.pollingSuara || []).filter((s) => Number(s.polling_id) === pid);
  const totalVotes = votes.length;

  const counts = opsi.map((label, idx) => ({
    label,
    count: votes.filter((v) => Number(v.pilihan_index) === idx).length,
  }));
  const maxCount = counts.reduce((m, c) => (c.count > m ? c.count : m), 0);
  const winners = maxCount > 0 ? counts.filter((c) => c.count === maxCount).map((c) => c.label) : [];

  const lines = [`Polling "${poll.judul}" telah ditutup.`, ''];
  if (totalVotes === 0) {
    lines.push('Belum ada suara yang masuk pada polling ini.');
  } else {
    lines.push(`Total suara masuk: ${totalVotes} suara`, '', 'Rincian hasil:');
    counts.forEach((c, i) => {
      const pct = Math.round((c.count / totalVotes) * 100);
      lines.push(`${i + 1}. ${c.label}: ${c.count} suara (${pct}%)`);
    });
    if (winners.length === 1) {
      lines.push('', `Pilihan terbanyak: ${winners[0]} (${maxCount} suara)`);
    } else if (winners.length > 1) {
      lines.push('', `Pilihan terbanyak (seri): ${winners.join(' & ')} (${maxCount} suara)`);
    }
  }
  lines.push('', 'Terima kasih atas partisipasi warga RT 01 RW 06.');

  return mapPengumumanToDb({
    judul: `Hasil Polling: ${poll.judul}`,
    kategori: 'Informasi',
    tanggal: getTodayLocalISO(),
    isi: lines.join('\n'),
    lampiran: '',
    lampiranNama: '',
  });
}

window.toggleStatusPolling = async function (id, status) {
  try {
    const pid = Number(id);
    const poll = (state.polling || []).find((p) => Number(p.id) === pid);

    if (status === 'Ditutup' && poll && !poll.hasil_diumumkan) {
      const { error: updErr } = await sb
        .from('polling')
        .update({ status: 'Ditutup', hasil_diumumkan: true })
        .eq('id', pid);
      if (updErr) throw updErr;

      const annPayload = buildPollingResultAnnouncement(poll);
      const { error: annErr } = await sb.from('pengumuman').insert(annPayload);
      if (annErr) {
        console.warn('Gagal mempublikasikan hasil polling otomatis:', annErr);
        showToast('Polling ditutup (pengumuman hasil otomatis gagal dibuat).');
      } else {
        showToast('Polling ditutup & hasil otomatis dipublikasikan ke Pengumuman.');
      }
    } else {
      const updatePayload = status === 'Aktif'
        ? { status: 'Aktif', hasil_diumumkan: false }
        : { status };
      const { error } = await sb.from('polling').update(updatePayload).eq('id', pid);
      if (error) throw error;
      showToast(`Status polling diubah menjadi "${status}".`);
    }

    await refreshAdminData();
  } catch (err) {
    alert('Gagal memperbarui status polling: ' + (err.message || 'Terjadi kesalahan.'));
  }
};

window.deletePolling = function (id) {
  deleteWithUndoSupabase({
    table: 'polling',
    id,
    label: 'Polling',
    list: state.polling,
    toDbRestore: (p) => ({ judul: p.judul, deskripsi: p.deskripsi || '', opsi: p.opsi || [], status: p.status || 'Aktif' }),
  });
};

function renderAll() {
  updateBadges();
  renderDashboard();
  renderKeuangan();
  renderPengumumanDanEvent();
  renderRonda();
  renderSurat();
  renderWarga();
  renderPendaftaranWarga();
  renderLaporan();
  renderInventaris();
  renderKematian();
  renderFaq();
  renderPolling();
  renderPemiluAdmin();
  renderPengurusDanKontak();
  renderAdmins();
}

async function refreshAdminData() {
  state = await fetchAdminState();
  renderAll();
}

let pendingDeleteAction = null;

function deleteWithUndoSupabase({ table, id, label, list, toDbRestore }) {
  const item = (list || []).find((x) => x.id === id);
  if (!item) return;
  const itemName = item.nama || item.judul || item.keterangan || item.nomor || item.username || '';

  document.getElementById('confirmDeleteTitle').textContent = `Hapus ${label}?`;
  document.getElementById('confirmDeleteDesc').innerHTML = itemName
    ? `${escapeHtml(label)} <strong>${escapeHtml(itemName)}</strong> akan dihapus.`
    : `${escapeHtml(label)} yang dipilih akan dihapus.`;

  pendingDeleteAction = async () => {
    try {
      const { error } = await sb.from(table).delete().eq('id', id);
      if (error) throw error;
      await refreshAdminData();
      showUndoToast(`${label} dihapus.`, async () => {
        try {
          const restorePayload = toDbRestore(item);
          const { error: restoreErr } = await sb.from(table).insert(restorePayload);
          if (restoreErr) throw restoreErr;
          await refreshAdminData();
          showToast('Data berhasil dikembalikan.');
        } catch (err) {
          alert('Gagal mengembalikan data: ' + (err.message || 'Terjadi kesalahan.'));
        }
      });
    } catch (err) {
      alert(`Gagal menghapus ${label.toLowerCase()}: ` + (err.message || 'Terjadi kesalahan.'));
    }
  };

  openModal('modalConfirmDelete');
}

/* --- GLOBAL ACTIONS --- */
window.deleteKas = function (id) {
  deleteWithUndoSupabase({
    table: 'kas',
    id,
    label: 'Transaksi kas',
    list: state.kas,
    toDbRestore: (k) => ({
      tanggal: k.tanggal,
      keterangan: k.keterangan,
      kategori: k.kategori,
      jenis: k.jenis,
      nominal: k.nominal,
    }),
  });
};

const togglingIuranKeys = new Set();

window.toggleIuran = async function (bulan, kk, kepala) {
  const lockKey = `${bulan}::${kk}`;
  if (togglingIuranKeys.has(lockKey)) return;
  togglingIuranKeys.add(lockKey);

  if (!state.iuran[bulan]) state.iuran[bulan] = [];
  const paidList = state.iuran[bulan];
  const prevIdx = paidList.indexOf(kk);
  const wasPaid = prevIdx !== -1;
  const nominalIuran = state.iuranNominal || IURAN_NOMINAL;
  const kasKeterangan = `Iuran ${bulan} - KK ${kepala}`;

  // Optimistic UI update agar respons tombol langsung terasa instan
  const prevKasSnapshot = [...state.kas];
  if (!wasPaid) {
    paidList.push(kk);
    state.kas.unshift({
      id: Date.now(),
      tanggal: getTodayLocalISO(),
      keterangan: kasKeterangan,
      kategori: 'Iuran Bulanan',
      jenis: 'Masuk',
      nominal: nominalIuran,
    });
  } else {
    paidList.splice(prevIdx, 1);
    const kasIdx = state.kas.findIndex(
      (k) => k.jenis === 'Masuk' && k.kategori === 'Iuran Bulanan' && k.keterangan === kasKeterangan
    );
    if (kasIdx !== -1) {
      state.kas.splice(kasIdx, 1);
    } else {
      state.kas.unshift({
        id: Date.now(),
        tanggal: getTodayLocalISO(),
        keterangan: `Pembatalan Iuran ${bulan} - KK ${kepala}`,
        kategori: 'Iuran Bulanan',
        jenis: 'Keluar',
        nominal: nominalIuran,
      });
    }
  }
  renderKeuangan();
  renderDashboard();

  try {
    if (!wasPaid) {
      const { error: errIuran } = await sb.from('iuran').insert({ bulan, no_kk: kk });
      if (errIuran) throw errIuran;

      const { data: kasData, error: errKas } = await sb
        .from('kas')
        .insert({
          tanggal: getTodayLocalISO(),
          keterangan: kasKeterangan,
          kategori: 'Iuran Bulanan',
          jenis: 'Masuk',
          nominal: nominalIuran,
        })
        .select()
        .single();
      if (errKas) throw errKas;

      if (kasData) {
        state.kas[0] = kasData;
        renderKeuangan();
      }
      showToast(`Iuran ${kepala} (${bulan}) ditandai lunas & dicatat ke kas.`);
    } else {
      const { error: errDelIuran } = await sb.from('iuran').delete().eq('bulan', bulan).eq('no_kk', kk);
      if (errDelIuran) throw errDelIuran;

      const kasMatch = prevKasSnapshot.find(
        (k) => k.jenis === 'Masuk' && k.kategori === 'Iuran Bulanan' && k.keterangan === kasKeterangan
      );
      if (kasMatch) {
        const { error: errDelKas } = await sb.from('kas').delete().eq('id', kasMatch.id);
        if (errDelKas) throw errDelKas;
      } else {
        const { data: cancelData, error: errCancelKas } = await sb
          .from('kas')
          .insert({
            tanggal: getTodayLocalISO(),
            keterangan: `Pembatalan Iuran ${bulan} - KK ${kepala}`,
            kategori: 'Iuran Bulanan',
            jenis: 'Keluar',
            nominal: nominalIuran,
          })
          .select()
          .single();
        if (errCancelKas) throw errCancelKas;
        if (cancelData) {
          state.kas[0] = cancelData;
          renderKeuangan();
        }
      }
      showToast(`Status lunas ${kepala} (${bulan}) dibatalkan & pemasukan kas dikurangi.`);
    }
  } catch (err) {
    // Rollback jika gagal menyimpan ke Supabase
    if (!wasPaid) {
      const idx = state.iuran[bulan].indexOf(kk);
      if (idx !== -1) state.iuran[bulan].splice(idx, 1);
    } else if (!state.iuran[bulan].includes(kk)) {
      state.iuran[bulan].push(kk);
    }
    state.kas = prevKasSnapshot;
    renderKeuangan();
    renderDashboard();
    alert('Gagal memperbarui iuran: ' + (err.message || 'Terjadi kesalahan.'));
  } finally {
    togglingIuranKeys.delete(lockKey);
  }
};

let pendingPengumumanLampiran = null;
let pendingPengumumanFile = null;
let pendingEventLampiran = null;
let pendingEventFile = null;

window.previewPengumumanLampiran = function (id) {
  const p = state.pengumuman.find((item) => item.id === id);
  if (p && p.lampiran) previewLampiran(p.lampiran, p.lampiranNama, 'Surat Pemberitahuan');
};

window.previewEventLampiran = function (id) {
  const ev = (state.events || []).find((item) => item.id === id);
  if (ev && ev.lampiran) previewLampiran(ev.lampiran, ev.lampiranNama, 'Surat Acara');
};

window.editPengumuman = function (id) {
  const p = state.pengumuman.find((item) => item.id === id);
  if (!p) return;
  document.getElementById('modalPengumumanTitle').textContent = 'Edit Pengumuman';
  document.getElementById('pengumumanId').value = p.id;
  document.getElementById('pengumumanJudul').value = p.judul;
  document.getElementById('pengumumanKategori').value = p.kategori;
  document.getElementById('pengumumanTanggal').value = p.tanggal;
  document.getElementById('pengumumanIsi').value = p.isi;
  document.getElementById('pengumumanLampiran').value = '';
  pendingPengumumanFile = null;
  pendingPengumumanLampiran = p.lampiran ? { data: p.lampiran, nama: p.lampiranNama } : null;
  document.getElementById('pengumumanLampiranInfo').textContent = p.lampiranNama ? `File saat ini: ${p.lampiranNama}` : '';
  document.getElementById('btnHapusPengumumanLampiran').style.display = p.lampiran ? 'inline-flex' : 'none';
  openModal('modalPengumuman');
};

window.deletePengumuman = function (id) {
  deleteWithUndoSupabase({
    table: 'pengumuman',
    id,
    label: 'Pengumuman',
    list: state.pengumuman,
    toDbRestore: mapPengumumanToDb,
  });
};

function setupTimeSplit(jamId, menitId, errorId) {
  const jamEl = document.getElementById(jamId);
  const menitEl = document.getElementById(menitId);
  const errEl = document.getElementById(errorId);

  function setTimeError(msg) {
    errEl.textContent = msg || '';
    jamEl.classList.toggle('is-invalid', Boolean(msg));
    menitEl.classList.toggle('is-invalid', Boolean(msg));
  }

  jamEl.addEventListener('input', () => {
    const digits = jamEl.value.replace(/\D/g, '').slice(0, 2);
    setTimeError('');

    if (digits.length === 1) {
      const d = Number(digits);
      if (d >= 3 && d <= 9) {
        jamEl.value = `0${d}`;
        menitEl.focus();
        menitEl.select();
        return;
      }
      jamEl.value = digits;
      return;
    }

    if (digits.length === 2) {
      const num = Number(digits);
      if (num > 23) {
        jamEl.value = digits[0];
        setTimeError('Jam harus antara 00 - 23.');
        return;
      }
      jamEl.value = digits;
      menitEl.focus();
      menitEl.select();
      return;
    }

    jamEl.value = '';
  });

  jamEl.addEventListener('blur', () => {
    if (jamEl.value.length === 1) {
      jamEl.value = `0${jamEl.value}`;
    }
  });

  menitEl.addEventListener('input', () => {
    const digits = menitEl.value.replace(/\D/g, '').slice(0, 2);
    setTimeError('');

    if (digits.length === 1) {
      const d = Number(digits);
      if (d >= 6 && d <= 9) {
        menitEl.value = `0${d}`;
        return;
      }
      menitEl.value = digits;
      return;
    }

    if (digits.length === 2) {
      const num = Number(digits);
      if (num > 59) {
        menitEl.value = digits[0];
        setTimeError('Menit harus antara 00 - 59.');
        return;
      }
      menitEl.value = digits;
      return;
    }

    menitEl.value = '';
  });

  menitEl.addEventListener('blur', () => {
    if (menitEl.value.length === 1) {
      menitEl.value = `0${menitEl.value}`;
    }
  });
}

function validateTimeSplit(jamId, menitId, errorId) {
  const jamEl = document.getElementById(jamId);
  const menitEl = document.getElementById(menitId);
  const errEl = document.getElementById(errorId);

  const jStr = jamEl.value.trim();
  const mStr = menitEl.value.trim();
  if (!/^\d{1,2}$/.test(jStr) || !/^\d{1,2}$/.test(mStr)) {
    errEl.textContent = 'Isi jam dan menit dengan angka yang valid.';
    jamEl.classList.add('is-invalid');
    menitEl.classList.add('is-invalid');
    return null;
  }

  const j = Number(jStr);
  const m = Number(mStr);
  if (j < 0 || j > 23) {
    errEl.textContent = 'Jam harus antara 00 - 23.';
    jamEl.classList.add('is-invalid');
    return null;
  }
  if (m < 0 || m > 59) {
    errEl.textContent = 'Menit harus antara 00 - 59.';
    menitEl.classList.add('is-invalid');
    return null;
  }

  errEl.textContent = '';
  jamEl.classList.remove('is-invalid');
  menitEl.classList.remove('is-invalid');
  const hh = String(j).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  jamEl.value = hh;
  menitEl.value = mm;
  return { hh, mm, totalMinutes: j * 60 + m };
}

window.editEvent = function (id) {
  const ev = (state.events || []).find((item) => item.id === id);
  if (!ev) return;
  document.getElementById('modalEventTitle').textContent = 'Edit Acara Terdekat';
  document.getElementById('eventId').value = ev.id;
  document.getElementById('eventNama').value = ev.nama;
  const baseDate = (ev.tanggal || getTodayLocalISO()).slice(0, 10);
  document.getElementById('eventTanggalMulai').value = baseDate;
  document.getElementById('eventTanggalSelesai').value = baseDate;
  const timeMatches = String(ev.waktu || '').match(/(\d{1,2})[:.](\d{2})/g) || [];
  const splitTime = (t) => {
    if (!t) return ['', ''];
    const [h, m] = t.split(/[:.]/);
    return [String(h).padStart(2, '0'), String(m).padStart(2, '0')];
  };
  const [jm, mm] = splitTime(timeMatches[0]);
  const [js, ms] = splitTime(timeMatches[1] || timeMatches[0]);
  document.getElementById('eventJamMulai').value = jm;
  document.getElementById('eventMenitMulai').value = mm;
  document.getElementById('eventJamSelesai').value = js;
  document.getElementById('eventMenitSelesai').value = ms;
  document.getElementById('errorWaktuMulai').textContent = '';
  document.getElementById('errorWaktuSelesai').textContent = '';
  document.getElementById('eventLokasi').value = ev.lokasi;
  document.getElementById('eventKeterangan').value = ev.keterangan;
  document.getElementById('eventLampiran').value = '';
  pendingEventFile = null;
  pendingEventLampiran = ev.lampiran ? { data: ev.lampiran, nama: ev.lampiranNama } : null;
  document.getElementById('eventLampiranInfo').textContent = ev.lampiranNama ? `File saat ini: ${ev.lampiranNama}` : '';
  document.getElementById('btnHapusEventLampiran').style.display = ev.lampiran ? 'inline-flex' : 'none';
  openModal('modalEvent');
};

window.markEventSelesai = async function (id) {
  try {
    const { error } = await sb.from('events').update({ selesai: true }).eq('id', id);
    if (error) throw error;
    await refreshAdminData();
    showToast('Acara ditandai selesai dan dipindahkan ke Arsip Acara.');
  } catch (err) {
    alert('Gagal menandai acara selesai: ' + (err.message || 'Terjadi kesalahan.'));
  }
};

window.restoreEventAktif = async function (id) {
  try {
    const { error } = await sb.from('events').update({ selesai: false }).eq('id', id);
    if (error) throw error;
    await refreshAdminData();
    showToast('Acara dikembalikan ke Acara Terdekat.');
  } catch (err) {
    alert('Gagal mengembalikan acara: ' + (err.message || 'Terjadi kesalahan.'));
  }
};

window.deleteEvent = function (id) {
  deleteWithUndoSupabase({
    table: 'events',
    id,
    label: 'Acara',
    list: state.events,
    toDbRestore: mapEventToDb,
  });
};

window.editRonda = function (hari) {
  const item = getRondaWithPlaceholders(state.ronda).find((r) => r.hari === hari);
  if (!item) return;
  document.getElementById('modalRondaTitle').textContent = `Edit Petugas Ronda - ${hari}`;
  document.getElementById('rondaHari').value = hari;
  document.getElementById('rondaPetugas').value = item.petugas.join(', ');
  openModal('modalRonda');
};

window.editNomorSurat = function (id) {
  const s = (state.surat || []).find((item) => item.id === id);
  if (!s) return;
  document.getElementById('editNomorSuratId').value = s.id;
  document.getElementById('inputEditNomorSurat').value = s.nomor || '';
  openModal('modalEditNomorSurat');
};

window.updateStatusSurat = async function (id, status) {
  try {
    const { error } = await sb.from('surat').update({ status }).eq('id', id);
    if (error) throw error;
    await refreshAdminData();
    showToast(`Status surat diubah menjadi "${status}".`);
  } catch (err) {
    alert('Gagal memperbarui status surat: ' + (err.message || 'Terjadi kesalahan.'));
  }
};

window.deleteSurat = function (id) {
  const item = (state.surat || []).find((x) => x.id === id);
  if (!item) return;

  document.getElementById('confirmDeleteTitle').textContent = 'Hapus Surat?';
  document.getElementById('confirmDeleteDesc').innerHTML = `Surat <strong>${escapeHtml(item.nomor || item.pemohon)}</strong> akan dipindahkan ke Arsip Surat Terhapus.`;

  pendingDeleteAction = async () => {
    try {
      const { error } = await sb.from('surat').delete().eq('id', id);
      if (error) throw error;
      addDeletedSurat(item);
      await refreshAdminData();
      showUndoToast('Surat dipindahkan ke arsip terhapus.', async () => {
        try {
          const { error: restoreErr } = await sb.from('surat').insert({
            nomor: item.nomor,
            tanggal: item.tanggal,
            pemohon: item.pemohon,
            nik: item.nik,
            jenis: item.jenis,
            alamat: item.alamat,
            keperluan: item.keperluan,
            status: item.status,
          });
          if (restoreErr) throw restoreErr;
          removeDeletedSurat(item.id);
          await refreshAdminData();
          showToast('Surat berhasil dikembalikan.');
        } catch (err) {
          alert('Gagal mengembalikan surat: ' + (err.message || 'Terjadi kesalahan.'));
        }
      });
    } catch (err) {
      alert('Gagal menghapus surat: ' + (err.message || 'Terjadi kesalahan.'));
    }
  };

  openModal('modalConfirmDelete');
};

function renderSuratTerhapus() {
  const list = getDeletedSurat();
  document.getElementById('tbodySuratTerhapus').innerHTML = list.map((s) => `
    <tr>
      <td>
        <div style="font-weight:700;">${escapeHtml(s.nomor)}</div>
        <div style="font-size:0.78rem; color:var(--text-muted);">${formatTanggal(s.tanggal)}</div>
      </td>
      <td>
        <div style="font-weight:600;">${escapeHtml(s.pemohon)}</div>
        <div style="font-size:0.78rem; color:var(--text-muted);">NIK: ${escapeHtml(s.nik)}</div>
      </td>
      <td>${escapeHtml(s.jenis)}</td>
      <td style="max-width:220px;">${escapeHtml(s.keperluan)}</td>
      <td>
        <div style="display:flex; gap:0.35rem;">
          <button class="btn btn-primary btn-sm" onclick="restoreSurat(${s.id})">Kembalikan</button>
          <button class="btn btn-danger-outline btn-sm" onclick="hardDeleteSurat(${s.id})">Hapus Permanen</button>
        </div>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="5" class="empty-state">Tidak ada surat yang terhapus.</td></tr>';
}

window.restoreSurat = async function (id) {
  const item = getDeletedSurat().find((s) => s.id === id);
  if (!item) return;
  try {
    const { error } = await sb.from('surat').insert({
      nomor: item.nomor,
      tanggal: item.tanggal,
      pemohon: item.pemohon,
      nik: item.nik,
      jenis: item.jenis,
      alamat: item.alamat,
      keperluan: item.keperluan,
      status: item.status || 'Menunggu',
    });
    if (error) throw error;
    removeDeletedSurat(id);
    renderSuratTerhapus();
    await refreshAdminData();
    showToast(`Surat ${item.nomor} berhasil dikembalikan.`);
  } catch (err) {
    alert('Gagal mengembalikan surat: ' + (err.message || 'Terjadi kesalahan.'));
  }
};

window.hardDeleteSurat = function (id) {
  removeDeletedSurat(id);
  renderSuratTerhapus();
  showToast('Surat dihapus permanen dari arsip.');
};

window.previewSurat = function (id) {
  const s = state.surat.find((item) => item.id === id);
  if (!s) return;
  document.getElementById('surat-print-area').innerHTML = `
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
  openModal('modalCetakSurat');
};

window.editWarga = function (id) {
  const w = state.warga.find((item) => item.id === id);
  if (!w) return;
  document.getElementById('modalWargaTitle').textContent = 'Edit Data Warga';
  document.getElementById('wargaId').value = w.id;
  document.getElementById('wargaNama').value = w.nama;
  document.getElementById('wargaNik').value = w.nik;
  document.getElementById('wargaKk').value = w.kk;
  document.getElementById('wargaHubungan').value = w.hubungan;
  document.getElementById('wargaGender').value = w.gender;
  document.getElementById('wargaStatus').value = w.status;
  document.getElementById('wargaHp').value = w.hp;
  const tglInput = document.getElementById('wargaTglLahir');
  const umurPrev = document.getElementById('wargaUmurPreview');
  if (tglInput) tglInput.value = w.tgl_lahir || '';
  if (umurPrev) {
    const u = typeof hitungUmur === 'function' ? hitungUmur(w.tgl_lahir) : null;
    umurPrev.textContent = u !== null ? `Umur: ${u} tahun` : '';
  }
  document.getElementById('wargaAlamat').value = w.alamat;
  openModal('modalWarga');
};

window.deleteWarga = function (id) {
  deleteWithUndoSupabase({
    table: 'warga',
    id,
    label: 'Data warga',
    list: state.warga,
    toDbRestore: mapWargaToDb,
  });
};

window.updateStatusLaporan = async function (id, status) {
  try {
    const { error } = await sb.from('laporan').update({ status }).eq('id', id);
    if (error) throw error;
    await refreshAdminData();
    showToast(`Status laporan diubah menjadi "${status}".`);
  } catch (err) {
    alert('Gagal memperbarui status laporan: ' + (err.message || 'Terjadi kesalahan.'));
  }
};

window.openTanggapanLaporan = function (id) {
  const item = (state.laporan || []).find((l) => l.id === id);
  if (!item) return;
  document.getElementById('tanggapanLaporanId').value = item.id;
  document.getElementById('tanggapanIsi').value = item.tanggapan || '';
  openModal('modalTanggapanLaporan');
};

window.deleteLaporan = function (id) {
  deleteWithUndoSupabase({
    table: 'laporan',
    id,
    label: 'Laporan',
    list: state.laporan,
    toDbRestore: (l) => ({
      tanggal: l.tanggal,
      pelapor: l.pelapor,
      kategori: l.kategori,
      judul: l.judul,
      isi: l.isi,
      foto_url: l.foto || '',
      status: l.status,
      tanggapan: l.tanggapan || '',
      tanggapan_at: l.tanggapanAt || null,
    }),
  });
};

window.editInventaris = function (id) {
  const item = (state.inventaris || []).find((x) => x.id === id);
  if (!item) return;
  document.getElementById('modalInventarisTitle').textContent = 'Edit Barang Inventaris';
  document.getElementById('inventarisId').value = item.id;
  document.getElementById('inventarisNama').value = item.nama;
  document.getElementById('inventarisJumlah').value = item.jumlah;
  document.getElementById('inventarisKondisi').value = item.kondisi;
  document.getElementById('inventarisLokasi').value = item.lokasi;
  document.getElementById('inventarisKeterangan').value = item.keterangan || '';
  openModal('modalInventaris');
};

window.deleteInventaris = function (id) {
  deleteWithUndoSupabase({
    table: 'inventaris',
    id,
    label: 'Barang inventaris',
    list: state.inventaris,
    toDbRestore: (item) => ({
      nama: item.nama,
      jumlah: item.jumlah,
      kondisi: item.kondisi,
      lokasi: item.lokasi,
      keterangan: item.keterangan || '',
    }),
  });
};

window.editKematian = function (id) {
  const item = (state.kematian || []).find((x) => x.id === id);
  if (!item) return;
  document.getElementById('modalKematianTitle').textContent = 'Edit Data Rukun Kematian';
  document.getElementById('kematianId').value = item.id;
  document.getElementById('kematianNama').value = item.nama;
  document.getElementById('kematianAlamat').value = item.alamat;
  document.getElementById('kematianTanggal').value = item.tanggal;
  document.getElementById('kematianPemakaman').value = item.pemakaman;
  openModal('modalKematian');
};

window.deleteKematian = function (id) {
  deleteWithUndoSupabase({
    table: 'kematian',
    id,
    label: 'Data rukun kematian',
    list: state.kematian,
    toDbRestore: (item) => ({
      nama: item.nama,
      alamat: item.alamat,
      tanggal: item.tanggal,
      pemakaman: item.pemakaman,
    }),
  });
};

let pendingPengurusFotoFile = null;
let removePengurusFoto = false;
let cropSourceDataUrl = '';
let cropImageObj = null;
let cropZoom = 1;
let cropOffsetX = 0;
let cropOffsetY = 0;

function setPengurusFotoPreview(url, initials = '?') {
  const img = document.getElementById('pengurusFotoPreview');
  const placeholder = document.getElementById('pengurusFotoPlaceholder');
  const removeBtn = document.getElementById('btnHapusFotoPengurus');
  const adjustBtn = document.getElementById('btnAturFotoPengurus');
  const infoEl = document.getElementById('pengurusFotoInfo');
  if (!img || !placeholder || !removeBtn || !infoEl) return;

  if (url) {
    img.src = url;
    img.style.display = 'block';
    placeholder.style.display = 'none';
    removeBtn.style.display = 'inline-flex';
    if (adjustBtn) adjustBtn.style.display = cropSourceDataUrl ? 'inline-flex' : 'none';
  } else {
    img.src = '';
    img.style.display = 'none';
    placeholder.textContent = initials;
    placeholder.style.display = 'block';
    removeBtn.style.display = 'none';
    if (adjustBtn) adjustBtn.style.display = 'none';
    infoEl.textContent = 'JPG/PNG/WebP — bisa geser & zoom.';
  }
}

function getCropDrawMetrics(size = 280) {
  if (!cropImageObj) return null;
  const baseScale = Math.max(size / cropImageObj.naturalWidth, size / cropImageObj.naturalHeight);
  const scale = baseScale * cropZoom;
  const drawW = cropImageObj.naturalWidth * scale;
  const drawH = cropImageObj.naturalHeight * scale;
  const maxX = Math.max(0, (drawW - size) / 2);
  const maxY = Math.max(0, (drawH - size) / 2);
  cropOffsetX = Math.max(-maxX, Math.min(maxX, cropOffsetX));
  cropOffsetY = Math.max(-maxY, Math.min(maxY, cropOffsetY));
  const x = (size - drawW) / 2 + cropOffsetX;
  const y = (size - drawH) / 2 + cropOffsetY;
  return { x, y, drawW, drawH };
}

function renderCropCanvas() {
  const canvas = document.getElementById('cropCanvas');
  if (!canvas || !cropImageObj) return;
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const metrics = getCropDrawMetrics(size);
  if (!metrics) return;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(cropImageObj, metrics.x, metrics.y, metrics.drawW, metrics.drawH);

  // Overlay gelap dengan lubang lingkaran di tengah (gaya WA/IG)
  const radius = size / 2 - 4;
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.beginPath();
  ctx.rect(0, 0, size, size);
  ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2, true);
  ctx.fill('evenodd');

  // Garis tepi lingkaran putih halus
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function openCropperWithDataUrl(dataUrl) {
  const img = new Image();
  img.onload = () => {
    cropSourceDataUrl = dataUrl;
    cropImageObj = img;
    cropZoom = 1;
    cropOffsetX = 0;
    cropOffsetY = 0;
    const zoomInput = document.getElementById('cropZoom');
    const zoomLabel = document.getElementById('cropZoomLabel');
    if (zoomInput) zoomInput.value = '1';
    if (zoomLabel) zoomLabel.textContent = '1.0x';
    renderCropCanvas();
    openModal('modalCropFoto');
  };
  img.onerror = () => {
    alert('Gagal memuat gambar untuk disesuaikan.');
  };
  img.src = dataUrl;
}

window.editPengurus = function (id) {
  const p = (state.pengurus || []).find((x) => x.id === id);
  if (!p) return;
  const initials = (p.nama || '?').split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();
  document.getElementById('modalPengurusTitle').textContent = 'Edit Pengurus RT';
  document.getElementById('pengurusId').value = p.id;
  document.getElementById('pengurusJabatan').value = p.jabatan;
  document.getElementById('pengurusNama').value = p.nama;
  document.getElementById('pengurusHp').value = p.hp;
  document.getElementById('pengurusTugas').value = p.tugas;
  document.getElementById('pengurusFoto').value = '';
  pendingPengurusFotoFile = null;
  removePengurusFoto = false;
  cropSourceDataUrl = '';
  setPengurusFotoPreview(p.foto_url || '', initials);
  if (p.foto_url) {
    document.getElementById('pengurusFotoInfo').textContent = 'Foto saat ini tersimpan.';
  }
  openModal('modalPengurus');
};

window.deletePengurus = function (id) {
  deleteWithUndoSupabase({
    table: 'pengurus',
    id,
    label: 'Pengurus RT',
    list: state.pengurus,
    toDbRestore: (p) => ({
      jabatan: p.jabatan,
      nama: p.nama,
      hp: p.hp,
      tugas: p.tugas,
      foto_url: p.foto_url || null,
    }),
  });
};

window.editKontak = function (id) {
  const c = (state.kontakDarurat || []).find((x) => x.id === id);
  if (!c) return;
  document.getElementById('modalKontakTitle').textContent = 'Edit Kontak Penting';
  document.getElementById('kontakId').value = c.id;
  document.getElementById('kontakNama').value = c.nama;
  document.getElementById('kontakNomor').value = c.nomor;
  document.getElementById('kontakKet').value = c.ket;
  openModal('modalKontak');
};

window.deleteKontak = function (id) {
  deleteWithUndoSupabase({
    table: 'kontak_darurat',
    id,
    label: 'Kontak penting',
    list: state.kontakDarurat,
    toDbRestore: (c) => ({
      nama: c.nama,
      nomor: c.nomor,
      ket: c.ket,
    }),
  });
};

window.deleteAdmin = function (id) {
  deleteWithUndoSupabase({
    table: 'admin_profiles',
    id,
    label: 'Akun admin',
    list: state.admins,
    toDbRestore: (a) => ({
      nama: a.nama,
      username: a.username,
      jabatan: a.jabatan,
      is_primary: Boolean(a.isPrimary),
    }),
  });
};

/* --- INIT --- */
document.addEventListener('DOMContentLoaded', async () => {
  ['wargaNik', 'wargaKk', 'wargaHp', 'suratNik', 'pengurusHp'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      const cleaned = el.value.replace(/\D/g, '');
      if (el.value !== cleaned) el.value = cleaned;
    });
  });
  document.querySelectorAll('form').forEach((el) => el.setAttribute('autocomplete', 'off'));
  document.querySelectorAll('input').forEach((el) => el.setAttribute('autocomplete', 'one-time-code'));
  enforceNumericInputs(['wargaNik', 'wargaKk', 'wargaHp', 'suratNik', 'pengurusHp']);

  if (typeof sb === 'undefined') {
    alert('Koneksi Supabase belum tersedia.');
    window.location.href = 'login.html';
    return;
  }

  try {
    const { data: sessionData, error } = await sb.auth.getSession();
    if (error || !sessionData?.session?.user) {
      clearSession();
      window.location.href = 'login.html';
      return;
    }

    const user = sessionData.session.user;
    currentSession = {
      id: user.id,
      username: user.email,
      nama: user.user_metadata?.nama || user.email,
      jabatan: user.user_metadata?.jabatan || 'Admin RT',
    };
    setSession(currentSession);
    document.getElementById('adminSessionBadge').textContent = `${currentSession.nama} (${currentSession.jabatan})`;
    renderAdminGreeting();
  } catch (err) {
    clearSession();
    window.location.href = 'login.html';
    return;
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

  document.getElementById('btnConfirmDelete').addEventListener('click', async () => {
    closeModal('modalConfirmDelete');
    const confirmBtn = document.getElementById('btnConfirmDelete');
    if (confirmBtn) confirmBtn.textContent = 'Ya, Hapus';
    if (typeof pendingDeleteAction === 'function') {
      const action = pendingDeleteAction;
      pendingDeleteAction = null;
      await action();
    }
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

  // Filters
  document.getElementById('filterJenisKas').addEventListener('change', renderKeuangan);
  document.getElementById('filterBulanGrafikKas').addEventListener('change', (e) => {
    renderKasCharts(state.kas, e.target.value, adminKasCharts);
  });
  document.getElementById('selectBulanIuran').addEventListener('change', renderIuranChecklist);
  document.getElementById('tbodyIuran').addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-toggle-iuran');
    if (!btn) return;
    toggleIuran(btn.dataset.bulan, btn.dataset.kk, btn.dataset.kepala);
  });
  document.getElementById('filterStatusSurat').addEventListener('change', renderSurat);
  document.getElementById('searchWarga').addEventListener('input', renderWarga);
  document.getElementById('filterStatusWarga').addEventListener('change', renderWarga);
  document.querySelectorAll('[data-warga-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-warga-view]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const isPeta = btn.dataset.wargaView === 'peta';
      document.getElementById('wargaTableWrap').style.display = isPeta ? 'none' : 'block';
      document.getElementById('wargaPetaWrap').style.display = isPeta ? 'block' : 'none';
    });
  });

  // Open Modals
  document.getElementById('btnEditIuranNominal').addEventListener('click', () => {
    document.getElementById('inputIuranNominal').value = state.iuranNominal || IURAN_NOMINAL;
    openModal('modalIuranNominal');
  });

  document.getElementById('formIuranNominal').addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = Number(document.getElementById('inputIuranNominal').value);
    if (val < 1000) return;

    try {
      const { error } = await sb
        .from('pengaturan')
        .upsert({ key: 'iuran_nominal', value: String(val) }, { onConflict: 'key' });
      if (error) throw error;
      closeModal('modalIuranNominal');
      await refreshAdminData();
      showToast(`Nominal iuran wajib diubah menjadi ${formatRupiah(val)} / bulan.`);
    } catch (err) {
      alert('Gagal mengubah nominal iuran: ' + (err.message || 'Terjadi kesalahan.'));
    }
  });

  document.getElementById('btnTambahKas').addEventListener('click', () => {
    document.getElementById('formKas').reset();
    document.getElementById('kasTanggal').value = getTodayLocalISO();
    openModal('modalKas');
  });

  document.getElementById('btnTambahPengumuman').addEventListener('click', () => {
    document.getElementById('formPengumuman').reset();
    document.getElementById('pengumumanId').value = '';
    pendingPengumumanLampiran = null;
    pendingPengumumanFile = null;
    document.getElementById('pengumumanLampiranInfo').textContent = '';
    document.getElementById('btnHapusPengumumanLampiran').style.display = 'none';
    document.getElementById('modalPengumumanTitle').textContent = 'Buat Pengumuman Warga';
    document.getElementById('pengumumanTanggal').value = getTodayLocalISO();
    openModal('modalPengumuman');
  });

  document.getElementById('btnHapusPengumumanLampiran').addEventListener('click', () => {
    pendingPengumumanLampiran = null;
    pendingPengumumanFile = null;
    document.getElementById('pengumumanLampiran').value = '';
    document.getElementById('pengumumanLampiranInfo').textContent = 'Surat dihapus (klik Publikasikan/Simpan untuk menyimpan perubahan).';
    document.getElementById('btnHapusPengumumanLampiran').style.display = 'none';
  });

  document.getElementById('pengumumanLampiran').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const result = await compressMediaFile(file);
      pendingPengumumanFile = result.file;
      pendingPengumumanLampiran = { data: result.dataUrl, nama: result.file.name };
      const sizeInfo = result.compressedSize < result.originalSize
        ? `(${formatFileSize(result.originalSize)} → ${formatFileSize(result.compressedSize)})`
        : `(${formatFileSize(result.originalSize)})`;
      document.getElementById('pengumumanLampiranInfo').textContent = `File siap: ${result.file.name} ${sizeInfo}`;
      document.getElementById('btnHapusPengumumanLampiran').style.display = 'inline-flex';
    } catch (err) {
      alert(err.message || 'Gagal memproses file.');
      e.target.value = '';
    }
  });

  setupTimeSplit('eventJamMulai', 'eventMenitMulai', 'errorWaktuMulai');
  setupTimeSplit('eventJamSelesai', 'eventMenitSelesai', 'errorWaktuSelesai');

  document.getElementById('btnTambahEvent').addEventListener('click', () => {
    document.getElementById('formEvent').reset();
    document.getElementById('eventId').value = '';
    pendingEventLampiran = null;
    pendingEventFile = null;
    document.getElementById('eventLampiranInfo').textContent = '';
    document.getElementById('btnHapusEventLampiran').style.display = 'none';
    document.getElementById('modalEventTitle').textContent = 'Tambah Acara Terdekat';
    const today = getTodayLocalISO();
    document.getElementById('eventTanggalMulai').value = today;
    document.getElementById('eventTanggalSelesai').value = today;
    document.getElementById('eventJamMulai').value = '';
    document.getElementById('eventMenitMulai').value = '';
    document.getElementById('eventJamSelesai').value = '';
    document.getElementById('eventMenitSelesai').value = '';
    document.getElementById('errorWaktuMulai').textContent = '';
    document.getElementById('errorWaktuSelesai').textContent = '';
    openModal('modalEvent');
  });

  document.getElementById('btnHapusEventLampiran').addEventListener('click', () => {
    pendingEventLampiran = null;
    pendingEventFile = null;
    document.getElementById('eventLampiran').value = '';
    document.getElementById('eventLampiranInfo').textContent = 'Surat dihapus (klik Simpan Acara untuk menyimpan perubahan).';
    document.getElementById('btnHapusEventLampiran').style.display = 'none';
  });

  document.getElementById('eventLampiran').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const result = await compressMediaFile(file);
      pendingEventFile = result.file;
      pendingEventLampiran = { data: result.dataUrl, nama: result.file.name };
      const sizeInfo = result.compressedSize < result.originalSize
        ? `(${formatFileSize(result.originalSize)} → ${formatFileSize(result.compressedSize)})`
        : `(${formatFileSize(result.originalSize)})`;
      document.getElementById('eventLampiranInfo').textContent = `File siap: ${result.file.name} ${sizeInfo}`;
      document.getElementById('btnHapusEventLampiran').style.display = 'inline-flex';
    } catch (err) {
      alert(err.message || 'Gagal memproses file.');
      e.target.value = '';
    }
  });

  document.getElementById('formEditNomorSurat').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = Number(document.getElementById('editNomorSuratId').value);
    const nomor = document.getElementById('inputEditNomorSurat').value.trim();
    if (!nomor) return;
    try {
      const { error } = await sb.from('surat').update({ nomor }).eq('id', id);
      if (error) throw error;
      closeModal('modalEditNomorSurat');
      await refreshAdminData();
      showToast(`Nomor surat berhasil diubah menjadi ${nomor}.`);
    } catch (err) {
      alert('Gagal mengubah nomor surat: ' + (err.message || 'Terjadi kesalahan.'));
    }
  });

  document.getElementById('btnSuratTerhapus').addEventListener('click', () => {
    renderSuratTerhapus();
    openModal('modalSuratTerhapus');
  });

  document.getElementById('btnTambahSurat').addEventListener('click', () => {
    document.getElementById('formSurat').reset();
    openModal('modalSurat');
  });

  document.getElementById('btnTambahWarga').addEventListener('click', () => {
    document.getElementById('formWarga').reset();
    document.getElementById('wargaId').value = '';
    const umurPrev = document.getElementById('wargaUmurPreview');
    if (umurPrev) umurPrev.textContent = '';
    document.getElementById('modalWargaTitle').textContent = 'Tambah Data Warga';
    openModal('modalWarga');
  });

  document.getElementById('btnExportInventaris').addEventListener('click', () => {
    const list = state.inventaris || [];
    if (!list.length) {
      alert('Data inventaris masih kosong, tidak ada yang bisa diekspor.');
      return;
    }
    const headers = ['Nama Barang', 'Jumlah (Unit)', 'Kondisi', 'Lokasi Penyimpanan', 'Keterangan'];
    const rows = list.map((item) => [
      item.nama,
      item.jumlah,
      item.kondisi,
      item.lokasi,
      item.keterangan || '-',
    ]);
    if (downloadExcel('data-inventaris-rt01-rw06-tunggorono.xlsx', 'Data Inventaris', headers, rows)) {
      showToast('File Excel (.xlsx) data inventaris berhasil diunduh.');
    }
  });

  document.getElementById('btnTambahInventaris').addEventListener('click', () => {
    document.getElementById('formInventaris').reset();
    document.getElementById('inventarisId').value = '';
    document.getElementById('modalInventarisTitle').textContent = 'Tambah Barang Inventaris';
    openModal('modalInventaris');
  });

  document.getElementById('formInventaris').addEventListener('submit', async (e) => {
    e.preventDefault();
    const idVal = document.getElementById('inventarisId').value;
    const payload = {
      nama: document.getElementById('inventarisNama').value.trim(),
      jumlah: Number(document.getElementById('inventarisJumlah').value),
      kondisi: document.getElementById('inventarisKondisi').value,
      lokasi: document.getElementById('inventarisLokasi').value.trim(),
      keterangan: document.getElementById('inventarisKeterangan').value.trim(),
    };

    try {
      if (idVal) {
        const { error } = await sb.from('inventaris').update(payload).eq('id', Number(idVal));
        if (error) throw error;
        showToast('Data inventaris berhasil diperbarui.');
      } else {
        const { error } = await sb.from('inventaris').insert(payload);
        if (error) throw error;
        showToast('Barang inventaris baru berhasil ditambahkan.');
      }
      closeModal('modalInventaris');
      await refreshAdminData();
    } catch (err) {
      alert('Gagal menyimpan data inventaris: ' + (err.message || 'Terjadi kesalahan.'));
    }
  });

  document.getElementById('btnTambahKematian').addEventListener('click', () => {
    document.getElementById('formKematian').reset();
    document.getElementById('kematianId').value = '';
    document.getElementById('modalKematianTitle').textContent = 'Tambah Data Rukun Kematian';
    document.getElementById('kematianTanggal').value = getTodayLocalISO();
    openModal('modalKematian');
  });

  document.getElementById('formKematian').addEventListener('submit', async (e) => {
    e.preventDefault();
    const idVal = document.getElementById('kematianId').value;
    const payload = {
      nama: document.getElementById('kematianNama').value.trim(),
      alamat: document.getElementById('kematianAlamat').value.trim(),
      tanggal: document.getElementById('kematianTanggal').value,
      pemakaman: document.getElementById('kematianPemakaman').value.trim(),
    };

    try {
      if (idVal) {
        const { error } = await sb.from('kematian').update(payload).eq('id', Number(idVal));
        if (error) throw error;
        showToast('Data rukun kematian berhasil diperbarui.');
      } else {
        const { error } = await sb.from('kematian').insert(payload);
        if (error) throw error;
        showToast('Data rukun kematian baru berhasil ditambahkan.');
      }
      closeModal('modalKematian');
      await refreshAdminData();
    } catch (err) {
      alert('Gagal menyimpan data rukun kematian: ' + (err.message || 'Terjadi kesalahan.'));
    }
  });

  document.getElementById('quickReplyTanggapan').addEventListener('click', (e) => {
    const btn = e.target.closest('.quick-reply-btn');
    if (!btn) return;
    const textarea = document.getElementById('tanggapanIsi');
    textarea.value = btn.dataset.reply;
    textarea.focus();
  });

  const chatFotoInput = document.getElementById('chatLaporanFoto');
  if (chatFotoInput) {
    chatFotoInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      pendingAdminChatFotoFile = file;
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
    btnHapusChatPhoto.addEventListener('click', clearAdminChatFotoPreview);
  }

  const formChatLaporan = document.getElementById('formChatLaporan');
  if (formChatLaporan) {
    formChatLaporan.addEventListener('submit', async (e) => {
      e.preventDefault();
      const laporanId = Number(document.getElementById('chatLaporanId')?.value || activeAdminChatLaporanId);
      const item = (state.laporan || []).find((l) => Number(l.id) === laporanId);
      if (!item || item.status === 'Selesai') return;

      const isiEl = document.getElementById('chatLaporanIsi');
      const isi = (isiEl?.value || '').trim();
      if (!isi && !pendingAdminChatFotoFile) {
        alert('Tulis balasan atau lampirkan foto terlebih dahulu.');
        return;
      }

      const btn = document.getElementById('btnKirimChatLaporan');
      const origText = btn ? btn.textContent : 'Kirim Balasan';
      if (btn) {
        btn.disabled = true;
        btn.textContent = pendingAdminChatFotoFile ? 'Mengunggah...' : 'Mengirim...';
      }

      try {
        let fotoUrl = '';
        if (pendingAdminChatFotoFile) {
          const uploaded = await uploadMedia('laporan', pendingAdminChatFotoFile);
          fotoUrl = uploaded.url;
        }
        const pengirimNama = currentSession?.nama || 'Pengurus RT';
        const { error: msgErr } = await sb.from('laporan_pesan').insert({
          laporan_id: item.id,
          pengirim_role: 'admin',
          pengirim_nama: pengirimNama,
          isi,
          foto_url: fotoUrl,
        });
        if (msgErr) throw msgErr;

        // Jika status aduan masih Baru, otomatis ubah menjadi Diproses saat admin membalas
        const statusUpdate = item.status === 'Baru' ? { status: 'Diproses' } : {};
        await sb.from('laporan').update({
          ...statusUpdate,
          tanggapan: isi || item.tanggapan || 'Mengirim foto tindak lanjut',
          tanggapan_at: new Date().toISOString(),
        }).eq('id', item.id);

        if (isiEl) isiEl.value = '';
        clearAdminChatFotoPreview();
        await refreshAdminData();
        renderAdminChatLaporanBody(item.id);
        showToast(item.status === 'Baru'
          ? 'Balasan terkirim & status aduan otomatis diubah menjadi Diproses.'
          : 'Balasan berhasil dikirim.');
      } catch (err) {
        alert('Gagal mengirim balasan: ' + (err.message || 'Terjadi kesalahan.'));
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = origText;
        }
      }
    });
  }

  document.getElementById('formTanggapanLaporan').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = Number(document.getElementById('tanggapanLaporanId').value);
    const tanggapan = document.getElementById('tanggapanIsi').value.trim();
    try {
      const { error } = await sb
        .from('laporan')
        .update({ tanggapan, tanggapan_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
      closeModal('modalTanggapanLaporan');
      await refreshAdminData();
      showToast('Tanggapan aduan berhasil disimpan.');
    } catch (err) {
      alert('Gagal menyimpan tanggapan: ' + (err.message || 'Terjadi kesalahan.'));
    }
  });

  document.getElementById('pengurusFoto').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Pilih file gambar (JPG, PNG, atau WebP).');
      e.target.value = '';
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      openCropperWithDataUrl(dataUrl);
    } catch (err) {
      alert(err.message || 'Gagal membaca foto.');
      e.target.value = '';
    }
  });

  document.getElementById('btnAturFotoPengurus').addEventListener('click', () => {
    if (cropSourceDataUrl) {
      openCropperWithDataUrl(cropSourceDataUrl);
    }
  });

  const cropCanvas = document.getElementById('cropCanvas');
  const cropZoomInput = document.getElementById('cropZoom');
  const cropZoomLabel = document.getElementById('cropZoomLabel');
  let isDraggingCrop = false;
  let dragStartX = 0;
  let dragStartY = 0;

  cropCanvas.addEventListener('pointerdown', (e) => {
    if (!cropImageObj) return;
    isDraggingCrop = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    cropCanvas.setPointerCapture(e.pointerId);
  });

  cropCanvas.addEventListener('pointermove', (e) => {
    if (!isDraggingCrop || !cropImageObj) return;
    cropOffsetX += e.clientX - dragStartX;
    cropOffsetY += e.clientY - dragStartY;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    renderCropCanvas();
  });

  const stopCropDrag = (e) => {
    if (!isDraggingCrop) return;
    isDraggingCrop = false;
    try {
      if (e.pointerId != null) cropCanvas.releasePointerCapture(e.pointerId);
    } catch (_) {}
  };
  cropCanvas.addEventListener('pointerup', stopCropDrag);
  cropCanvas.addEventListener('pointercancel', stopCropDrag);

  cropCanvas.addEventListener('wheel', (e) => {
    if (!cropImageObj) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    cropZoom = Math.max(1, Math.min(3, cropZoom + delta));
    cropZoomInput.value = String(cropZoom.toFixed(2));
    cropZoomLabel.textContent = `${cropZoom.toFixed(1)}x`;
    renderCropCanvas();
  }, { passive: false });

  cropZoomInput.addEventListener('input', () => {
    cropZoom = Number(cropZoomInput.value) || 1;
    cropZoomLabel.textContent = `${cropZoom.toFixed(1)}x`;
    renderCropCanvas();
  });

  document.getElementById('btnCropReset').addEventListener('click', () => {
    cropZoom = 1;
    cropOffsetX = 0;
    cropOffsetY = 0;
    cropZoomInput.value = '1';
    cropZoomLabel.textContent = '1.0x';
    renderCropCanvas();
  });

  document.getElementById('btnCropApply').addEventListener('click', () => {
    if (!cropImageObj) return;
    const viewSize = cropCanvas.width;
    const outSize = 512;
    const metrics = getCropDrawMetrics(viewSize);
    if (!metrics) return;

    const outCanvas = document.createElement('canvas');
    outCanvas.width = outSize;
    outCanvas.height = outSize;
    const outCtx = outCanvas.getContext('2d');
    const ratio = outSize / viewSize;

    outCtx.fillStyle = '#ffffff';
    outCtx.fillRect(0, 0, outSize, outSize);
    outCtx.drawImage(
      cropImageObj,
      metrics.x * ratio,
      metrics.y * ratio,
      metrics.drawW * ratio,
      metrics.drawH * ratio
    );

    outCanvas.toBlob((blob) => {
      if (!blob) {
        alert('Gagal memotong foto.');
        return;
      }
      pendingPengurusFotoFile = new File([blob], `pengurus-${Date.now()}.jpg`, { type: 'image/jpeg' });
      removePengurusFoto = false;
      const previewUrl = outCanvas.toDataURL('image/jpeg', 0.85);
      setPengurusFotoPreview(previewUrl);
      document.getElementById('pengurusFotoInfo').textContent = `Siap diunggah (512×512, ${formatFileSize(blob.size)})`;
      closeModal('modalCropFoto');
    }, 'image/jpeg', 0.85);
  });

  document.getElementById('btnHapusFotoPengurus').addEventListener('click', () => {
    document.getElementById('pengurusFoto').value = '';
    pendingPengurusFotoFile = null;
    removePengurusFoto = true;
    cropSourceDataUrl = '';
    const nama = document.getElementById('pengurusNama').value.trim();
    const initials = nama ? nama.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase() : '?';
    setPengurusFotoPreview('', initials);
  });

  document.getElementById('btnTambahPengurus').addEventListener('click', () => {
    document.getElementById('formPengurus').reset();
    document.getElementById('pengurusId').value = '';
    document.getElementById('modalPengurusTitle').textContent = 'Tambah Pengurus RT';
    pendingPengurusFotoFile = null;
    removePengurusFoto = false;
    cropSourceDataUrl = '';
    setPengurusFotoPreview('', '?');
    openModal('modalPengurus');
  });

  document.getElementById('formPengurus').addEventListener('submit', async (e) => {
    e.preventDefault();
    const idVal = document.getElementById('pengurusId').value;
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const origText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Menyimpan...';

    const payload = {
      jabatan: document.getElementById('pengurusJabatan').value.trim(),
      nama: document.getElementById('pengurusNama').value.trim(),
      hp: document.getElementById('pengurusHp').value.trim(),
      tugas: document.getElementById('pengurusTugas').value.trim(),
    };
    try {
      if (pendingPengurusFotoFile) {
        const uploaded = await uploadMedia('pengurus', pendingPengurusFotoFile);
        payload.foto_url = uploaded.url;
      } else if (removePengurusFoto) {
        payload.foto_url = null;
      }

      if (idVal) {
        const { error } = await sb.from('pengurus').update(payload).eq('id', Number(idVal));
        if (error) throw error;
        showToast('Data pengurus berhasil diperbarui.');
      } else {
        const { error } = await sb.from('pengurus').insert(payload);
        if (error) throw error;
        showToast('Pengurus baru berhasil ditambahkan.');
      }
      pendingPengurusFotoFile = null;
      removePengurusFoto = false;
      closeModal('modalPengurus');
      await refreshAdminData();
    } catch (err) {
      alert('Gagal menyimpan pengurus: ' + (err.message || 'Terjadi kesalahan.'));
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
  });

  document.getElementById('btnTambahKontak').addEventListener('click', () => {
    document.getElementById('formKontak').reset();
    document.getElementById('kontakId').value = '';
    document.getElementById('modalKontakTitle').textContent = 'Tambah Kontak Penting';
    openModal('modalKontak');
  });

  document.getElementById('formKontak').addEventListener('submit', async (e) => {
    e.preventDefault();
    const idVal = document.getElementById('kontakId').value;
    const payload = {
      nama: document.getElementById('kontakNama').value.trim(),
      nomor: document.getElementById('kontakNomor').value.trim(),
      ket: document.getElementById('kontakKet').value.trim(),
    };
    try {
      if (idVal) {
        const { error } = await sb.from('kontak_darurat').update(payload).eq('id', Number(idVal));
        if (error) throw error;
        showToast('Kontak penting berhasil diperbarui.');
      } else {
        const { error } = await sb.from('kontak_darurat').insert(payload);
        if (error) throw error;
        showToast('Kontak penting baru berhasil ditambahkan.');
      }
      closeModal('modalKontak');
      await refreshAdminData();
    } catch (err) {
      alert('Gagal menyimpan kontak: ' + (err.message || 'Terjadi kesalahan.'));
    }
  });

  document.getElementById('btnTambahAdmin').addEventListener('click', () => {
    document.getElementById('formAdmin').reset();
    openModal('modalAdmin');
  });

  // Form Submits
  document.getElementById('formKas').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      tanggal: document.getElementById('kasTanggal').value,
      jenis: document.getElementById('kasJenis').value,
      kategori: document.getElementById('kasKategori').value,
      nominal: Number(document.getElementById('kasNominal').value),
      keterangan: document.getElementById('kasKeterangan').value.trim(),
    };

    try {
      const { error } = await sb.from('kas').insert(payload);
      if (error) throw error;
      closeModal('modalKas');
      await refreshAdminData();
      showToast('Transaksi kas berhasil dicatat.');
    } catch (err) {
      alert('Gagal mencatat transaksi kas: ' + (err.message || 'Terjadi kesalahan.'));
    }
  });

  document.getElementById('formPengumuman').addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const origText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Menyimpan...';

    try {
      const idVal = document.getElementById('pengumumanId').value;
      let lampiranUrl = pendingPengumumanLampiran ? pendingPengumumanLampiran.data : '';
      let lampiranNama = pendingPengumumanLampiran ? pendingPengumumanLampiran.nama : '';

      if (pendingPengumumanFile) {
        const uploaded = await uploadMedia('pengumuman', pendingPengumumanFile);
        lampiranUrl = uploaded.url;
        lampiranNama = uploaded.nama;
      }

      const dbPayload = mapPengumumanToDb({
        judul: document.getElementById('pengumumanJudul').value.trim(),
        kategori: document.getElementById('pengumumanKategori').value,
        tanggal: document.getElementById('pengumumanTanggal').value,
        isi: document.getElementById('pengumumanIsi').value.trim(),
        lampiran: lampiranUrl,
        lampiranNama,
      });

      if (idVal) {
        const { error } = await sb.from('pengumuman').update(dbPayload).eq('id', Number(idVal));
        if (error) throw error;
        showToast('Pengumuman berhasil diperbarui.');
      } else {
        const { error } = await sb.from('pengumuman').insert(dbPayload);
        if (error) throw error;
        showToast('Pengumuman berhasil dipublikasikan.');
      }

      pendingPengumumanFile = null;
      closeModal('modalPengumuman');
      await refreshAdminData();
    } catch (err) {
      alert('Gagal menyimpan pengumuman: ' + (err.message || 'Terjadi kesalahan.'));
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
  });

  document.getElementById('formEvent').addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const origText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Menyimpan...';

    try {
      const idVal = document.getElementById('eventId').value;
      let lampiranUrl = pendingEventLampiran ? pendingEventLampiran.data : '';
      let lampiranNama = pendingEventLampiran ? pendingEventLampiran.nama : '';

      if (pendingEventFile) {
        const uploaded = await uploadMedia('events', pendingEventFile);
        lampiranUrl = uploaded.url;
        lampiranNama = uploaded.nama;
      }

      const tglMulai = document.getElementById('eventTanggalMulai').value;
      const tglSelesai = document.getElementById('eventTanggalSelesai').value;
      const mulai = validateTimeSplit('eventJamMulai', 'eventMenitMulai', 'errorWaktuMulai');
      const selesai = validateTimeSplit('eventJamSelesai', 'eventMenitSelesai', 'errorWaktuSelesai');
      if (!mulai || !selesai) return;

      if (tglSelesai < tglMulai) {
        document.getElementById('errorWaktuSelesai').textContent = 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
        return;
      }
      if (tglMulai === tglSelesai && selesai.totalMinutes <= mulai.totalMinutes) {
        document.getElementById('errorWaktuSelesai').textContent = 'Waktu selesai harus lebih besar dari waktu mulai.';
        return;
      }

      const wktMulai = `${mulai.hh}.${mulai.mm}`;
      const wktSelesai = `${selesai.hh}.${selesai.mm}`;
      const waktuFormatted = tglMulai === tglSelesai
        ? `${wktMulai} - ${wktSelesai} WIB`
        : `${wktMulai} - ${wktSelesai} WIB (s/d ${formatTanggal(tglSelesai)})`;

      const dbPayload = mapEventToDb({
        nama: document.getElementById('eventNama').value.trim(),
        tanggal: tglMulai,
        waktu: waktuFormatted,
        lokasi: document.getElementById('eventLokasi').value.trim(),
        keterangan: document.getElementById('eventKeterangan').value.trim(),
        lampiran: lampiranUrl,
        lampiranNama,
      });

      if (idVal) {
        const { error } = await sb.from('events').update(dbPayload).eq('id', Number(idVal));
        if (error) throw error;
        showToast('Acara terdekat berhasil diperbarui.');
      } else {
        const { error } = await sb.from('events').insert(dbPayload);
        if (error) throw error;
        showToast('Acara terdekat berhasil ditambahkan.');
      }

      pendingEventFile = null;
      closeModal('modalEvent');
      await refreshAdminData();
    } catch (err) {
      alert('Gagal menyimpan acara: ' + (err.message || 'Terjadi kesalahan.'));
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
  });

  document.getElementById('formRonda').addEventListener('submit', async (e) => {
    e.preventDefault();
    const hari = document.getElementById('rondaHari').value;
    const petugas = document.getElementById('rondaPetugas').value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const existing = state.ronda.find((r) => r.hari === hari && r.id);
      if (existing) {
        const { error } = await sb.from('ronda').update({ petugas }).eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await sb.from('ronda').insert({ hari, petugas });
        if (error) throw error;
      }
      closeModal('modalRonda');
      await refreshAdminData();
      showToast(`Jadwal ronda hari ${hari} diperbarui.`);
    } catch (err) {
      alert('Gagal memperbarui jadwal ronda: ' + (err.message || 'Terjadi kesalahan.'));
    }
  });

  document.getElementById('formSurat').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const payload = {
        nomor: '',
        tanggal: getTodayLocalISO(),
        pemohon: document.getElementById('suratPemohon').value.trim(),
        nik: document.getElementById('suratNik').value.trim(),
        jenis: document.getElementById('suratJenis').value,
        alamat: document.getElementById('suratAlamat').value.trim(),
        keperluan: document.getElementById('suratKeperluan').value.trim(),
        status: 'Menunggu',
      };

      const { error } = await sb.from('surat').insert(payload);
      if (error) throw error;
      closeModal('modalSurat');
      await refreshAdminData();
      showToast('Surat berhasil dibuat. Silakan isi nomor lewat tombol Edit Nomor.');
    } catch (err) {
      alert('Gagal membuat surat: ' + (err.message || 'Terjadi kesalahan.'));
    }
  });

  const wargaTglEl = document.getElementById('wargaTglLahir');
  const wargaUmurPrev = document.getElementById('wargaUmurPreview');
  if (wargaTglEl && wargaUmurPrev) {
    const syncWargaUmur = () => {
      const u = typeof hitungUmur === 'function' ? hitungUmur(wargaTglEl.value) : null;
      wargaUmurPrev.textContent = u !== null ? `Umur: ${u} tahun` : '';
    };
    wargaTglEl.addEventListener('input', syncWargaUmur);
    wargaTglEl.addEventListener('change', syncWargaUmur);
  }

  document.getElementById('formWarga').addEventListener('submit', async (e) => {
    e.preventDefault();
    const idVal = document.getElementById('wargaId').value;
    const dbPayload = mapWargaToDb({
      nama: document.getElementById('wargaNama').value.trim(),
      nik: document.getElementById('wargaNik').value.trim(),
      kk: document.getElementById('wargaKk').value.trim(),
      hubungan: document.getElementById('wargaHubungan').value,
      gender: document.getElementById('wargaGender').value,
      status: document.getElementById('wargaStatus').value,
      hp: document.getElementById('wargaHp').value.trim(),
      alamat: document.getElementById('wargaAlamat').value.trim(),
      tgl_lahir: document.getElementById('wargaTglLahir')?.value || null,
    });

    try {
      if (idVal) {
        const { error } = await sb.from('warga').update(dbPayload).eq('id', Number(idVal));
        if (error) throw error;
        showToast('Data warga diperbarui.');
      } else {
        const { error } = await sb.from('warga').insert(dbPayload);
        if (error) throw error;
        showToast('Warga baru ditambahkan.');
      }
      closeModal('modalWarga');
      await refreshAdminData();
    } catch (err) {
      alert('Gagal menyimpan data warga: ' + (err.message || 'Terjadi kesalahan.'));
    }
  });

  const adminPassInput = document.getElementById('adminPassword');
  const toggleAdminPassBtn = document.getElementById('toggleAdminPassword');
  if (adminPassInput && toggleAdminPassBtn) {
    const eyeOpenSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    const eyeClosedSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    toggleAdminPassBtn.addEventListener('click', () => {
      const show = adminPassInput.type === 'password';
      adminPassInput.type = show ? 'text' : 'password';
      toggleAdminPassBtn.innerHTML = show ? eyeClosedSvg : eyeOpenSvg;
      toggleAdminPassBtn.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Lihat kata sandi');
    });
  }

  const formSetujuiWarga = document.getElementById('formSetujuiWarga');
  if (formSetujuiWarga) {
    formSetujuiWarga.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = Number(document.getElementById('setujuiWargaId').value);
      const item = (state.pendaftaranWarga || []).find((p) => Number(p.id) === id);
      if (!item) return;

      const hubungan = document.getElementById('setujuiWargaHubungan').value;
      const status = document.getElementById('setujuiWargaStatus').value;
      const btn = document.getElementById('btnKonfirmasiSetujuiWarga');
      const origText = btn ? btn.textContent : 'Setujui & Masukkan Data';
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Memproses...';
      }

      try {
        const { error: insertErr } = await sb.from('warga').insert({
          nama: item.nama,
          nik: item.nik,
          kk: item.kk,
          hp: item.hp || '',
          alamat: item.alamat,
          gender: item.gender,
          tgl_lahir: item.tgl_lahir || null,
          hubungan,
          status,
        });
        if (insertErr) throw insertErr;

        const { error: updateErr } = await sb
          .from('pendaftaran_warga')
          .update({ status: 'Disetujui' })
          .eq('id', item.id);
        if (updateErr) throw updateErr;

        closeModal('modalSetujuiWarga');
        await refreshAdminData();
        showToast(`"${item.nama}" disetujui dan masuk ke database warga.`);
      } catch (err) {
        alert('Gagal menyetujui pendaftaran: ' + (err.message || 'Terjadi kesalahan.'));
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = origText;
        }
      }
    });
  }

  document.getElementById('formAdmin').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('adminUsername').value.trim().toLowerCase();
    const nama = document.getElementById('adminNama').value.trim();
    const jabatan = document.getElementById('adminJabatan').value.trim();
    const password = document.getElementById('adminPassword').value;

    if (!email.includes('@')) {
      alert('Masukkan alamat email yang valid untuk akun login admin.');
      return;
    }
    if (password.length < 6) {
      alert('Kata sandi minimal 6 karakter.');
      return;
    }
    if ((state.admins || []).some((a) => String(a.username || '').toLowerCase() === email)) {
      alert('Email admin sudah terdaftar.');
      return;
    }

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const origText = submitBtn ? submitBtn.textContent : 'Daftarkan Admin';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Mendaftarkan...';
    }

    try {
      const { data, error } = await sb.functions.invoke('create-admin', {
        body: { nama, email, password, jabatan },
      });
      if (error) {
        const msg = data?.error || error.message || 'Gagal memanggil Edge Function create-admin.';
        throw new Error(msg);
      }
      if (data?.error) {
        throw new Error(data.error);
      }
      closeModal('modalAdmin');
      await refreshAdminData();
      showToast(`Akun admin "${nama}" (${email}) berhasil dibuat & langsung bisa login.`);
    } catch (err) {
      alert('Gagal mendaftarkan admin: ' + (err.message || 'Terjadi kesalahan.'));
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
  });

  document.getElementById('btnExportWarga').addEventListener('click', () => {
    const list = state.warga || [];
    if (!list.length) {
      alert('Data warga masih kosong, tidak ada yang bisa diekspor.');
      return;
    }
    const headers = ['Nama Lengkap', 'NIK', 'No. KK', 'Hubungan Keluarga', 'Jenis Kelamin', 'Status Tinggal', 'No. HP', 'Alamat'];
    const rows = list.map((w) => [w.nama, w.nik, w.kk, w.hubungan, w.gender, w.status, w.hp || '-', w.alamat]);
    if (downloadExcel('data-warga-rt01-rw06-tunggorono.xlsx', 'Data Warga', headers, rows)) {
      showToast('File Excel (.xlsx) data warga berhasil diunduh.');
    }
  });

  document.getElementById('btnExportKas').addEventListener('click', () => {
    const list = state.kas || [];
    if (!list.length) {
      alert('Data kas RT masih kosong, tidak ada yang bisa diekspor.');
      return;
    }
    const headers = ['Tanggal', 'Keterangan', 'Kategori', 'Jenis', 'Nominal (Rp)'];
    const rows = [...list]
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || Number(b.id) - Number(a.id))
      .map((k) => [k.tanggal, k.keterangan, k.kategori, k.jenis === 'Masuk' ? 'Pemasukan' : 'Pengeluaran', k.nominal]);
    if (downloadExcel('laporan-kas-rt01-rw06-tunggorono.xlsx', 'Buku Kas RT', headers, rows)) {
      showToast('File Excel (.xlsx) laporan kas berhasil diunduh.');
    }
  });

  document.getElementById('btnLogout').addEventListener('click', () => {
    openModal('modalConfirmLogout');
  });

  document.getElementById('btnConfirmLogout').addEventListener('click', async () => {
    closeModal('modalConfirmLogout');
    if (typeof sb !== 'undefined') {
      try {
        await sb.auth.signOut();
      } catch (err) {
        console.warn('Gagal signOut Supabase:', err);
      }
    }
    clearSession();
    window.location.href = 'login.html';
  });

  const initialPage = window.location.hash.replace('#', '');
  navigateTo(initialPage || 'dashboard', false);
  window.addEventListener('hashchange', () => {
    const page = window.location.hash.replace('#', '') || 'dashboard';
    navigateTo(page, false);
  });
  await refreshAdminData();
  setupAdminRealtimeUpdates();
});

function initFaqAdminHandlers() {
  const btnTambah = document.getElementById('btnTambahFaq');
  if (btnTambah) {
    btnTambah.addEventListener('click', () => {
      document.getElementById('formFaq').reset();
      document.getElementById('faqId').value = '';
      document.getElementById('faqUrutan').value = (state.faq || []).length + 1;
      document.getElementById('faqAktif').checked = true;
      document.getElementById('modalFaqTitle').textContent = 'Tambah FAQ';
      openModal('modalFaq');
    });
  }

  const formFaq = document.getElementById('formFaq');
  if (formFaq) {
    formFaq.addEventListener('submit', async (e) => {
      e.preventDefault();
      const idVal = document.getElementById('faqId').value;
      const dbPayload = mapFaqToDb({
        kategori: document.getElementById('faqKategori').value,
        urutan: Number(document.getElementById('faqUrutan').value || 0),
        pertanyaan: document.getElementById('faqPertanyaan').value.trim(),
        jawaban: document.getElementById('faqJawaban').value.trim(),
        aktif: Boolean(document.getElementById('faqAktif').checked),
      });
      try {
        if (idVal) {
          const { error } = await sb.from('faq').update(dbPayload).eq('id', Number(idVal));
          if (error) throw error;
          showToast('FAQ berhasil diperbarui.');
        } else {
          const { error } = await sb.from('faq').insert(dbPayload);
          if (error) throw error;
          showToast('FAQ baru ditambahkan.');
        }
        closeModal('modalFaq');
        await refreshAdminData();
      } catch (err) {
        alert('Gagal menyimpan FAQ: ' + (err.message || 'Terjadi kesalahan.'));
      }
    });
  }
}

function formatJam24Input(el) {
  if (!el) return;
  el.addEventListener('input', () => {
    const digits = el.value.replace(/\D/g, '').slice(0, 4);
    el.value = digits.length >= 3 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
  });
}

function combineDateAndJam24(tgl, jam, defaultJam) {
  if (!tgl) return { iso: null, error: null };
  const rawJam = (jam || '').trim() || defaultJam;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(rawJam)) {
    return { iso: null, error: 'Format jam harus 24 jam (HH:MM), contoh: 08:00 atau 21:30.' };
  }
  const dt = new Date(`${tgl}T${rawJam}:00`);
  if (Number.isNaN(dt.getTime())) {
    return { iso: null, error: 'Tanggal atau jam tidak valid.' };
  }
  return { iso: dt.toISOString(), error: null };
}

function initPollingAdminHandlers() {
  formatJam24Input(document.getElementById('pollingMulaiJam'));
  formatJam24Input(document.getElementById('pollingSelesaiJam'));

  const btnTambah = document.getElementById('btnTambahPolling');
  if (btnTambah) {
    btnTambah.addEventListener('click', () => {
      document.getElementById('formPolling').reset();
      const autoCheck = document.getElementById('pollingAutoPengumuman');
      if (autoCheck) autoCheck.checked = true;
      openModal('modalPolling');
    });
  }

  const formPolling = document.getElementById('formPolling');
  if (formPolling) {
    formPolling.addEventListener('submit', async (e) => {
      e.preventDefault();
      const judul = document.getElementById('pollingJudul').value.trim();
      const deskripsi = document.getElementById('pollingDeskripsi').value.trim();
      const autoAnnounce = Boolean(document.getElementById('pollingAutoPengumuman')?.checked);
      const mulaiRes = combineDateAndJam24(
        document.getElementById('pollingMulaiTgl')?.value || '',
        document.getElementById('pollingMulaiJam')?.value || '',
        '00:00'
      );
      if (mulaiRes.error) {
        alert('Waktu buka: ' + mulaiRes.error);
        return;
      }
      const selesaiRes = combineDateAndJam24(
        document.getElementById('pollingSelesaiTgl')?.value || '',
        document.getElementById('pollingSelesaiJam')?.value || '',
        '23:59'
      );
      if (selesaiRes.error) {
        alert('Waktu tutup: ' + selesaiRes.error);
        return;
      }
      const mulai_pada = mulaiRes.iso;
      const selesai_pada = selesaiRes.iso;
      if (mulai_pada && selesai_pada && new Date(selesai_pada) <= new Date(mulai_pada)) {
        alert('Waktu tutup otomatis harus lebih akhir dari waktu buka.');
        return;
      }
      const opsi = [1, 2, 3, 4, 5]
        .map((n) => (document.getElementById(`pollingOpsi${n}`)?.value || '').trim())
        .filter(Boolean);
      if (!judul || opsi.length < 2) {
        alert('Isi judul dan minimal 2 pilihan jawaban.');
        return;
      }
      try {
        const { error } = await sb.from('polling').insert({
          judul,
          deskripsi,
          opsi,
          mulai_pada,
          selesai_pada,
          status: 'Aktif',
        });
        if (error) throw error;

        let annMsg = '';
        if (autoAnnounce) {
          const lines = [];
          if (deskripsi) lines.push(deskripsi, '');
          lines.push('Pilihan polling:');
          opsi.forEach((o, i) => lines.push(`${i + 1}. ${o}`));
          if (mulai_pada || selesai_pada) {
            lines.push('');
            if (mulai_pada) lines.push(`Dibuka: ${formatPollingDateTime(mulai_pada)}`);
            if (selesai_pada) lines.push(`Ditutup: ${formatPollingDateTime(selesai_pada)}`);
          }
          lines.push('', 'Silakan sampaikan suara Anda melalui menu Polling Warga.');
          const annPayload = mapPengumumanToDb({
            judul: `Polling Warga: ${judul}`,
            kategori: 'Informasi',
            tanggal: getTodayLocalISO(),
            isi: lines.join('\n'),
            lampiran: '',
            lampiranNama: '',
          });
          const { error: annErr } = await sb.from('pengumuman').insert(annPayload);
          if (annErr) {
            console.warn('Gagal membuat pengumuman otomatis polling:', annErr);
            annMsg = ' (Pengumuman otomatis gagal dibuat.)';
          } else {
            annMsg = ' & pengumuman otomatis dipublikasikan.';
          }
        }

        closeModal('modalPolling');
        await refreshAdminData();
        showToast(`Polling warga berhasil diterbitkan${annMsg || '.'}`);
      } catch (err) {
        alert('Gagal membuat polling: ' + (err.message || 'Terjadi kesalahan.'));
      }
    });
  }
}

let adminRealtimeChannel = null;

function setupAdminRealtimeUpdates() {
  if (typeof sb === 'undefined' || adminRealtimeChannel) return;
  initFaqAdminHandlers();
  initPollingAdminHandlers();
  initPemiluAdminHandlers();

  let reloadTimer = null;
  const refreshSoon = () => {
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(async () => {
      try {
        await refreshAdminData();
      } catch (err) {
        console.warn('Gagal menyegarkan data realtime admin:', err);
      }
    }, 400);
  };

  const adminTables = [
    'pengaturan',
    'warga',
    'kas',
    'iuran',
    'surat',
    'pengumuman',
    'events',
    'laporan',
    'laporan_pesan',
    'pendaftaran_warga',
    'ronda',
    'pengurus',
    'kontak_darurat',
    'inventaris',
    'kematian',
    'faq',
    'polling',
    'polling_suara',
    'pemilu_periode',
    'pemilu_kandidat',
    'pemilu_token',
  ];

  let channel = sb.channel('portal-rt-admin');
  adminTables.forEach((table) => {
    channel = channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table },
      refreshSoon
    );
  });

  adminRealtimeChannel = channel.subscribe();
  window.addEventListener('beforeunload', () => {
    if (adminRealtimeChannel) sb.removeChannel(adminRealtimeChannel);
  });
}

/* =========================================================
   KELOLA PEMILU RT DIGITAL (ADMIN)
   ========================================================= */

let pendingKandidatFotoFile = null;
let kandidatCropState = { zoom: 1, panX: 0, panY: 0, dirty: false, isRemote: false };
let kandidatCropDragging = false;
let kandidatCropDragStart = { x: 0, y: 0, panX: 0, panY: 0 };
let adminPemiluHasilCache = null;
let adminPemiluFormHydratedId = null;

function clampKandidatCrop() {
  const frame = document.getElementById('kandidatCropperFrame');
  const img = document.getElementById('kandidatFotoPreview');
  if (!frame || !img || !img.naturalWidth || !img.naturalHeight) return;
  const fw = frame.clientWidth || 360;
  const fh = frame.clientHeight || 270;
  const baseScale = Math.max(fw / img.naturalWidth, fh / img.naturalHeight);
  const scale = baseScale * kandidatCropState.zoom;
  const sw = img.naturalWidth * scale;
  const sh = img.naturalHeight * scale;
  const maxX = Math.max(0, (sw - fw) / 2);
  const maxY = Math.max(0, (sh - fh) / 2);
  kandidatCropState.panX = Math.min(maxX, Math.max(-maxX, kandidatCropState.panX));
  kandidatCropState.panY = Math.min(maxY, Math.max(-maxY, kandidatCropState.panY));
  img.style.width = `${sw}px`;
  img.style.height = `${sh}px`;
  img.style.transform = `translate(calc(-50% + ${kandidatCropState.panX}px), calc(-50% + ${kandidatCropState.panY}px))`;
}

function resetKandidatCropView(markDirty = false) {
  kandidatCropState.zoom = 1;
  kandidatCropState.panX = 0;
  kandidatCropState.panY = 0;
  if (markDirty) kandidatCropState.dirty = true;
  const zoomInput = document.getElementById('kandidatFotoZoom');
  const zoomVal = document.getElementById('kandidatFotoZoomVal');
  if (zoomInput) zoomInput.value = '1';
  if (zoomVal) zoomVal.textContent = '1.0x';
  clampKandidatCrop();
}

function showKandidatCropper(src, isRemote = false) {
  const wrap = document.getElementById('kandidatCropperWrap');
  const img = document.getElementById('kandidatFotoPreview');
  if (!wrap || !img) return;
  if (!src) {
    wrap.style.display = 'none';
    img.src = '';
    kandidatCropState = { zoom: 1, panX: 0, panY: 0, dirty: false, isRemote: false };
    return;
  }
  kandidatCropState = { zoom: 1, panX: 0, panY: 0, dirty: false, isRemote };
  img.crossOrigin = isRemote ? 'anonymous' : '';
  img.onload = () => {
    resetKandidatCropView(false);
  };
  wrap.style.display = 'flex';
  img.src = src;
  if (img.complete && img.naturalWidth) {
    resetKandidatCropView(false);
  }
}

async function renderAdjustedKandidatPhotoToFile() {
  const frame = document.getElementById('kandidatCropperFrame');
  const img = document.getElementById('kandidatFotoPreview');
  if (!frame || !img || !img.naturalWidth || !img.naturalHeight) return null;
  const fw = frame.clientWidth || 360;
  const fh = frame.clientHeight || 270;
  const outW = 800;
  const outH = 600;
  const baseScale = Math.max(fw / img.naturalWidth, fh / img.naturalHeight);
  const scale = baseScale * kandidatCropState.zoom;
  const sw = img.naturalWidth * scale;
  const sh = img.naturalHeight * scale;
  const ratio = outW / fw;
  const drawW = sw * ratio;
  const drawH = sh * ratio;
  const drawX = (outW - drawW) / 2 + kandidatCropState.panX * ratio;
  const drawY = (outH - drawH) / 2 + kandidatCropState.panY * ratio;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(img, drawX, drawY, drawW, drawH);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  if (!blob) return null;
  const baseName = pendingKandidatFotoFile?.name
    ? pendingKandidatFotoFile.name.replace(/\.[^.]+$/, '')
    : `kandidat-${Date.now()}`;
  return new File([blob], `${baseName}-crop.jpg`, { type: 'image/jpeg' });
}

function toLocalDatetimeInputValue(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function parseIndoDateTimeToIso(str) {
  const val = String(str || '').trim();
  if (!val) return null;
  const match = val.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/);
  if (match) {
    const day = Number(match[1]);
    const month = Number(match[2]) - 1;
    const year = Number(match[3]);
    const hour = match[4] !== undefined ? Number(match[4]) : 0;
    const minute = match[5] !== undefined ? Number(match[5]) : 0;
    const d = new Date(year, month, day, hour, minute, 0, 0);
    if (
      !Number.isNaN(d.getTime()) &&
      d.getFullYear() === year &&
      d.getMonth() === month &&
      d.getDate() === day
    ) {
      return d.toISOString();
    }
    return null;
  }
  const fallback = new Date(val);
  return Number.isNaN(fallback.getTime()) ? null : fallback.toISOString();
}

function getAdminPemiluPeriode() {
  const list = state.pemiluPeriode || [];
  if (!list.length) return null;
  return list.find((p) => p.is_aktif !== false) || list[0];
}

function computeActivePemiluStatus(mulaiIso, selesaiIso) {
  const now = Date.now();
  const mulaiMs = mulaiIso ? new Date(mulaiIso).getTime() : NaN;
  const selesaiMs = selesaiIso ? new Date(selesaiIso).getTime() : NaN;
  if (!Number.isNaN(selesaiMs) && now > selesaiMs) return 'selesai';
  if (!Number.isNaN(mulaiMs) && now >= mulaiMs) return 'berlangsung';
  return 'sosialisasi';
}

function isAdminPemiluSelesai(periode) {
  if (!periode || periode.status === 'nonaktif') return false;
  if (periode.status === 'selesai') return true;
  const selesaiMs = periode.selesai_at ? new Date(periode.selesai_at).getTime() : NaN;
  return !Number.isNaN(selesaiMs) && Date.now() > selesaiMs;
}

function resetPemiluPeriodeForm({ clearId = true, infoText = '' } = {}) {
  const idEl = document.getElementById('pemiluPeriodeId');
  if (clearId && idEl) idEl.value = '';

  ['pemiluJudul', 'pemiluMasaJabatan', 'pemiluLokasi', 'pemiluDeskripsi'].forEach((fieldId) => {
    const el = document.getElementById(fieldId);
    if (el) el.value = '';
  });

  ['pemiluMulaiAt', 'pemiluSelesaiAt'].forEach((fieldId) => {
    const el = document.getElementById(fieldId);
    if (!el) return;
    el.value = '';
    if (el._flatpickr) el._flatpickr.clear();
  });

  const liveEl = document.getElementById('pemiluTampilLive');
  const autoPengEl = document.getElementById('pemiluAutoPengumuman');
  const autoEventEl = document.getElementById('pemiluAutoEvent');
  if (liveEl) liveEl.checked = false;
  if (autoPengEl) autoPengEl.checked = true;
  if (autoEventEl) autoEventEl.checked = true;

  const infoEl = document.getElementById('pemiluH24Info');
  if (infoEl && infoText) {
    infoEl.textContent = infoText;
  }
}

function updatePemiluToggleUi(periode) {
  const toggleEl = document.getElementById('pemiluToggleAktif');
  const textEl = document.getElementById('pemiluToggleText');
  const hintEl = document.getElementById('pemiluToggleHint');
  if (!toggleEl || !textEl || !hintEl) return;

  const hasFormId = Boolean(document.getElementById('pemiluPeriodeId')?.value);

  if (!periode || !periode.id) {
    toggleEl.checked = false;
    toggleEl.disabled = true;
    textEl.textContent = 'Nonaktif';
    hintEl.textContent = 'Simpan pengaturan pemilu terlebih dahulu untuk mengaktifkan.';
    return;
  }

  const isArchived = periode.is_aktif === false;
  const isSelesai = isAdminPemiluSelesai(periode);
  const isAktif = !isArchived && periode.status !== 'nonaktif';

  if (isArchived) {
    toggleEl.checked = false;
    toggleEl.disabled = true;
    textEl.textContent = 'Nonaktif';
    hintEl.textContent = 'Pemilu telah selesai dan dinonaktifkan. Semua data tersimpan di Arsip Pemilu di bawah.';
    return;
  }

  // Izinkan admin mematikan toggle saat pemilu baru saja selesai & masih aktif
  if (isSelesai && isAktif) {
    toggleEl.disabled = false;
    toggleEl.checked = true;
    textEl.textContent = 'Aktif';
    hintEl.textContent = 'Pemilu selesai (masih menampilkan hasil ke warga). Geser ke Nonaktif untuk menyimpan ke Arsip.';
    return;
  }

  // Jika form kosong/belum disimpan, blokir toggle agar tidak bisa diaktifkan
  if (!hasFormId || (isSelesai && !isAktif)) {
    toggleEl.checked = false;
    toggleEl.disabled = true;
    textEl.textContent = 'Nonaktif';
    hintEl.textContent = 'Simpan pengaturan pemilu terlebih dahulu untuk mengaktifkan.';
    return;
  }

  toggleEl.disabled = false;
  toggleEl.checked = isAktif;
  textEl.textContent = isAktif ? 'Aktif' : 'Nonaktif';
  if (!isAktif) {
    hintEl.textContent = 'Pengaturan sudah tersimpan. Geser toggle ke Aktif untuk membuka menu Pemilu RT.';
  } else if (periode.status === 'berlangsung') {
    hintEl.textContent = 'Pemilu aktif — tahap saat ini: Voting Berlangsung (LIVE).';
  } else {
    hintEl.textContent = 'Pemilu aktif — tahap saat ini: Sosialisasi / Menuju Jadwal.';
  }
}

function hydratePemiluPeriodeForm(periode, force = false) {
  const idEl = document.getElementById('pemiluPeriodeId');
  if (!idEl) return;
  const pid = periode ? periode.id : null;
  if (!force && document.activeElement?.closest('#formPemiluPeriode')) {
    updatePemiluToggleUi(periode);
    return;
  }
  if (!force && adminPemiluFormHydratedId === 'manual-reset') {
    updatePemiluToggleUi(null);
    return;
  }

  if (!periode) {
    adminPemiluFormHydratedId = null;
    idEl.value = '';
    document.getElementById('pemiluH24Info').textContent = 'Belum ada periode tersimpan. Isi form lalu klik Simpan Pengaturan Pemilu.';
    updatePemiluToggleUi(null);
    return;
  }

  if (isAdminPemiluSelesai(periode)) {
    const selesaiKey = `${pid}:selesai`;
    if (!force && adminPemiluFormHydratedId === selesaiKey) {
      updatePemiluToggleUi(periode);
      return;
    }
    adminPemiluFormHydratedId = selesaiKey;
    resetPemiluPeriodeForm({
      clearId: true,
      infoText: 'Pemilu sebelumnya telah selesai — form direset otomatis. Hasil & data tetap tersimpan di panel di bawah.',
    });
    updatePemiluToggleUi(periode);
    return;
  }

  adminPemiluFormHydratedId = pid;

  idEl.value = periode.id;
  document.getElementById('pemiluJudul').value = periode.judul || '';
  document.getElementById('pemiluMasaJabatan').value = periode.masa_jabatan || '';
  document.getElementById('pemiluLokasi').value = periode.lokasi || '';
  const mulaiEl = document.getElementById('pemiluMulaiAt');
  const selesaiEl = document.getElementById('pemiluSelesaiAt');
  mulaiEl.value = toLocalDatetimeInputValue(periode.mulai_at);
  selesaiEl.value = toLocalDatetimeInputValue(periode.selesai_at);
  if (mulaiEl._flatpickr && periode.mulai_at) mulaiEl._flatpickr.setDate(new Date(periode.mulai_at), false);
  if (selesaiEl._flatpickr && periode.selesai_at) selesaiEl._flatpickr.setDate(new Date(periode.selesai_at), false);
  document.getElementById('pemiluDeskripsi').value = periode.deskripsi || '';
  document.getElementById('pemiluTampilLive').checked = Boolean(periode.tampil_hasil_live);
  document.getElementById('pemiluAutoPengumuman').checked = periode.auto_pengumuman_h24 !== false;
  document.getElementById('pemiluAutoEvent').checked = periode.auto_event_h24 !== false;

  const h24Parts = [];
  h24Parts.push(periode.h24_pengumuman_published ? 'Pengumuman H-24: Sudah terbit' : 'Pengumuman H-24: Menunggu');
  h24Parts.push(periode.h24_event_published ? 'Acara H-24: Sudah terbit' : 'Acara H-24: Menunggu');
  document.getElementById('pemiluH24Info').textContent = h24Parts.join(' • ');
  updatePemiluToggleUi(periode);
}

function renderAdminPemiluKandidat(periode) {
  const grid = document.getElementById('adminPemiluKandidatGrid');
  if (!grid) return;

  if (!periode) {
    grid.innerHTML = '<div class="empty-state">Simpan periode pemilu terlebih dahulu sebelum menambah kandidat.</div>';
    return;
  }

  if (isAdminPemiluSelesai(periode)) {
    grid.innerHTML = '<div class="empty-state">Pemilu sebelumnya telah selesai dan diarsipkan. Simpan periode baru terlebih dahulu untuk menambah kandidat.</div>';
    return;
  }

  const list = (state.pemiluKandidat || [])
    .filter((k) => Number(k.periode_id) === Number(periode.id))
    .sort((a, b) => Number(a.nomor_urut) - Number(b.nomor_urut));

  if (!list.length) {
    grid.innerHTML = '<div class="empty-state">Belum ada kandidat. Klik "+ Tambah Kandidat" untuk memulai.</div>';
    return;
  }

  grid.innerHTML = list.map((k) => `
    <div class="pemilu-card">
      <div class="pemilu-card-photo">
        <span class="pemilu-nomor-badge">${escapeHtml(String(k.nomor_urut))}</span>
        ${k.foto_url
          ? `<img src="${escapeHtml(k.foto_url)}" alt="${escapeHtml(k.nama_lengkap)}" />`
          : `<div class="pemilu-card-placeholder">${escapeHtml((k.nama_lengkap || '?').slice(0, 2).toUpperCase())}</div>`}
      </div>
      <div class="pemilu-card-body">
        <div class="pemilu-card-name">${escapeHtml(k.nama_lengkap)}</div>
        <div class="pemilu-card-sub">${[k.nama_panggilan, k.usia ? `${k.usia} th` : '', k.alamat].filter(Boolean).map(escapeHtml).join(' • ') || '-'}</div>
        ${k.tagline ? `<div class="pemilu-card-tagline">"${escapeHtml(k.tagline)}"</div>` : ''}
        <div class="pemilu-card-actions">
          <button type="button" class="btn btn-outline btn-sm" onclick="editKandidatPemilu(${k.id})">Edit</button>
          <button type="button" class="btn btn-outline btn-sm" style="color:#dc2626;" onclick="hapusKandidatPemilu(${k.id})">Hapus</button>
        </div>
      </div>
    </div>
  `).join('');
}

function formatTokenLabelWarga(w) {
  const nama = String(w?.nama || '').trim();
  const alamat = String(w?.alamat || '').trim();
  if (nama && alamat) return `${nama} - ${alamat}`;
  return nama || alamat || '';
}

function splitTokenLabelWarga(label) {
  const raw = String(label || '').trim();
  if (!raw) return { nama: '-', alamat: '-' };
  const sepIdx = raw.lastIndexOf(' - ');
  if (sepIdx > 0) {
    return {
      nama: raw.slice(0, sepIdx).trim() || '-',
      alamat: raw.slice(sepIdx + 3).trim() || '-',
    };
  }
  return { nama: raw, alamat: '-' };
}

function renderAdminPemiluTokens(periode) {
  const btnGenWarga = document.getElementById('btnGenerateTokenWarga');
  if (btnGenWarga) {
    const totalWarga = (state.warga || []).filter((w) => String(w?.nama || '').trim()).length;
    btnGenWarga.textContent = `Generate dari Warga (${totalWarga})`;
  }

  const tbody = document.getElementById('tbodyPemiluToken');
  if (!tbody) return;
  if (!periode) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Simpan periode pemilu terlebih dahulu.</td></tr>';
    return;
  }

  if (isAdminPemiluSelesai(periode)) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Pemilu sebelumnya telah selesai dan diarsipkan. Simpan periode baru lalu generate token.</td></tr>';
    return;
  }

  const q = (document.getElementById('searchTokenPemilu')?.value || '').trim().toLowerCase();
  const statusFilter = document.getElementById('filterStatusToken')?.value || 'all';

  let list = (state.pemiluToken || []).filter((t) => Number(t.periode_id) === Number(periode.id));
  if (statusFilter === 'sudah') list = list.filter((t) => Boolean(t.sudah_memilih));
  if (statusFilter === 'belum') list = list.filter((t) => !t.sudah_memilih);
  if (q) {
    list = list.filter((t) =>
      String(t.kode_token || '').toLowerCase().includes(q) ||
      String(t.label_pemilih || '').toLowerCase().includes(q)
    );
  }

  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Belum ada token sesuai filter.</td></tr>';
    return;
  }

  tbody.innerHTML = list.map((t) => `
    <tr>
      <td><span class="pemilu-token-code">${escapeHtml(t.kode_token)}</span></td>
      <td>${escapeHtml(t.label_pemilih || '-')}</td>
      <td><span class="badge ${t.sudah_memilih ? 'badge-green' : 'badge-gray'}">${t.sudah_memilih ? 'Sudah Memilih' : 'Belum Memilih'}</span></td>
      <td>${t.dipilih_at ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(t.dipilih_at)) : '-'}</td>
      <td>
        ${t.sudah_memilih
          ? '<span style="font-size:0.78rem; color:var(--text-muted);">Terkunci</span>'
          : `<button type="button" class="btn btn-outline btn-sm" style="color:#dc2626;" onclick="hapusTokenPemilu(${t.id})">Hapus</button>`}
      </td>
    </tr>
  `).join('');
}

async function fetchAndRenderAdminPemiluHasil(periode) {
  const statsEl = document.getElementById('adminPemiluStats');
  const listEl = document.getElementById('adminPemiluResultList');
  if (!statsEl || !listEl) return;

  if (!periode) {
    adminPemiluHasilCache = null;
    statsEl.innerHTML = '';
    listEl.innerHTML = '<div class="empty-state">Simpan periode pemilu terlebih dahulu.</div>';
    return;
  }

  if (isAdminPemiluSelesai(periode)) {
    adminPemiluHasilCache = null;
    statsEl.innerHTML = '';
    listEl.innerHTML = '<div class="empty-state">Pemilu sebelumnya telah selesai dan diarsipkan. Hasil akhir dapat dilihat pada panel <strong>Arsip Pemilu</strong> di bawah.</div>';
    return;
  }

  const res = await safeQuery(() => sb.rpc('get_hasil_pemilu', { p_periode_id: periode.id }), null);
  if (!res || !res.ok) return;
  adminPemiluHasilCache = res;

  const totalDpt = Number(res.total_dpt || 0);
  const sudah = Number(res.sudah_memilih || 0);
  const belum = Math.max(0, totalDpt - sudah);
  const pct = totalDpt > 0 ? Math.round((sudah / totalDpt) * 100) : 0;

  statsEl.innerHTML = `
    <div class="pemilu-admin-stat"><div class="pemilu-admin-stat-val">${totalDpt}</div><div class="pemilu-admin-stat-lbl">Total Token (DPT)</div></div>
    <div class="pemilu-admin-stat"><div class="pemilu-admin-stat-val">${sudah}</div><div class="pemilu-admin-stat-lbl">Sudah Memilih</div></div>
    <div class="pemilu-admin-stat"><div class="pemilu-admin-stat-val">${belum}</div><div class="pemilu-admin-stat-lbl">Belum Memilih</div></div>
    <div class="pemilu-admin-stat"><div class="pemilu-admin-stat-val">${pct}%</div><div class="pemilu-admin-stat-lbl">Partisipasi</div></div>
  `;

  const kandidat = Array.isArray(res.kandidat) ? res.kandidat : [];
  const totalSuara = kandidat.reduce((s, item) => s + Number(item.jumlah_suara || 0), 0);

  if (!kandidat.length) {
    listEl.innerHTML = '<div class="empty-state">Belum ada kandidat untuk dihitung.</div>';
    return;
  }

  listEl.innerHTML = kandidat.map((k) => {
    const jml = Number(k.jumlah_suara || 0);
    const kPct = totalSuara > 0 ? Math.round((jml / totalSuara) * 100) : 0;
    return `
      <div class="pemilu-result-item">
        <div class="pemilu-result-top">
          <span>#${k.nomor_urut} ${escapeHtml(k.nama_lengkap)}</span>
          <span>${jml} suara (${kPct}%)</span>
        </div>
        <div class="polling-bar-track">
          <div class="polling-bar-fill" style="width:${kPct}%;"></div>
        </div>
      </div>
    `;
  }).join('');
}

const adminPemiluArsipHasilMap = new Map();

function getArsipPemiluList() {
  return (state.pemiluPeriode || [])
    .filter((p) => isAdminPemiluSelesai(p) || p.is_aktif === false)
    .slice()
    .sort((a, b) => {
      const aTime = new Date(a.selesai_at || a.updated_at || a.created_at || 0).getTime() || 0;
      const bTime = new Date(b.selesai_at || b.updated_at || b.created_at || 0).getTime() || 0;
      if (bTime !== aTime) return bTime - aTime;
      return Number(b.id || 0) - Number(a.id || 0);
    });
}

function formatArsipDateTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d) + ' WIB';
}

window.exportArsipHasilExcel = async function (periodeId) {
  const periode = (state.pemiluPeriode || []).find((p) => Number(p.id) === Number(periodeId));
  if (!periode) return;
  let hasil = adminPemiluArsipHasilMap.get(Number(periodeId));
  if (!hasil) {
    hasil = await safeQuery(() => sb.rpc('get_hasil_pemilu', { p_periode_id: Number(periodeId) }), null);
    if (hasil && hasil.ok) adminPemiluArsipHasilMap.set(Number(periodeId), hasil);
  }
  const kandidat = Array.isArray(hasil?.kandidat) ? hasil.kandidat : [];
  if (!kandidat.length) {
    alert('Belum ada data hasil kandidat pada arsip periode ini.');
    return;
  }
  const totalSuara = kandidat.reduce((s, item) => s + Number(item.jumlah_suara || 0), 0);
  const headers = ['No', 'No. Urut', 'Nama Kandidat', 'Jumlah Suara', 'Persentase (%)'];
  const rows = kandidat
    .slice()
    .sort((a, b) => Number(b.jumlah_suara || 0) - Number(a.jumlah_suara || 0))
    .map((k, idx) => {
      const jml = Number(k.jumlah_suara || 0);
      const pct = totalSuara > 0 ? Math.round((jml / totalSuara) * 100) : 0;
      return [idx + 1, k.nomor_urut, k.nama_lengkap, jml, `${pct}%`];
    });
  const slug = String(periode.masa_jabatan || periode.judul || periodeId).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (downloadExcel(`arsip-hasil-pemilu-${slug || periodeId}.xlsx`, 'Hasil Pemilu RT', headers, rows)) {
    showToast('File Excel hasil arsip pemilu berhasil diunduh.');
  }
};

window.exportArsipTokenExcel = function (periodeId) {
  const periode = (state.pemiluPeriode || []).find((p) => Number(p.id) === Number(periodeId));
  if (!periode) return;
  const list = (state.pemiluToken || [])
    .filter((t) => Number(t.periode_id) === Number(periodeId))
    .slice()
    .sort((a, b) => String(a.label_pemilih || '').localeCompare(String(b.label_pemilih || ''), 'id'));
  if (!list.length) {
    alert('Tidak ada data token pada arsip periode ini.');
    return;
  }
  const headers = ['No', 'Nama Warga / Label', 'Alamat / Blok', 'Kode Token', 'Status', 'Waktu Memilih'];
  const rows = list.map((t, idx) => {
    const info = splitTokenLabelWarga(t.label_pemilih);
    return [
      idx + 1,
      info.nama,
      info.alamat,
      t.kode_token,
      t.sudah_memilih ? 'Sudah Memilih' : 'Belum Memilih',
      t.dipilih_at
        ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(t.dipilih_at))
        : '-',
    ];
  });
  const slug = String(periode.masa_jabatan || periode.judul || periodeId).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (downloadExcel(`arsip-token-pemilu-${slug || periodeId}.xlsx`, 'Token Arsip Pemilu', headers, rows)) {
    showToast('File Excel token arsip pemilu berhasil diunduh.');
  }
};

async function fetchAndRenderAdminPemiluArsip(forceRefresh = false) {
  const container = document.getElementById('adminPemiluArsipList');
  if (!container) return;

  const arsipList = getArsipPemiluList();
  if (!arsipList.length) {
    container.innerHTML = '<div class="empty-state">Belum ada arsip pemilu yang selesai.</div>';
    return;
  }

  await Promise.all(
    arsipList.map(async (p) => {
      const pid = Number(p.id);
      if (!forceRefresh && adminPemiluArsipHasilMap.has(pid)) return;
      const res = await safeQuery(() => sb.rpc('get_hasil_pemilu', { p_periode_id: pid }), null);
      if (res && res.ok) adminPemiluArsipHasilMap.set(pid, res);
    })
  );

  container.innerHTML = arsipList.map((p) => {
    const hasil = adminPemiluArsipHasilMap.get(Number(p.id));
    const totalDpt = Number(hasil?.total_dpt || 0);
    const sudah = Number(hasil?.sudah_memilih || 0);
    const pctPartisipasi = totalDpt > 0 ? Math.round((sudah / totalDpt) * 100) : 0;
    const kandidat = Array.isArray(hasil?.kandidat) ? hasil.kandidat.slice().sort((a, b) => Number(b.jumlah_suara || 0) - Number(a.jumlah_suara || 0)) : [];
    const totalSuara = kandidat.reduce((s, item) => s + Number(item.jumlah_suara || 0), 0);

    const rowsHtml = kandidat.length
      ? kandidat.map((k, idx) => {
          const jml = Number(k.jumlah_suara || 0);
          const kPct = totalSuara > 0 ? Math.round((jml / totalSuara) * 100) : 0;
          const isWinner = idx === 0 && jml > 0;
          return `
            <div class="pemilu-result-item">
              <div class="pemilu-result-top">
                <span>#${k.nomor_urut} ${escapeHtml(k.nama_lengkap)}${isWinner ? ' <span class="badge badge-green" style="margin-left:0.3rem;">Suara Terbanyak</span>' : ''}</span>
                <span>${jml} suara (${kPct}%)</span>
              </div>
              <div class="polling-bar-track">
                <div class="polling-bar-fill" style="width:${kPct}%;"></div>
              </div>
            </div>
          `;
        }).join('')
      : '<div style="font-size:0.84rem; color:var(--text-muted);">Tidak ada data kandidat/suara.</div>';

    return `
      <div style="border:1px solid var(--border); border-radius:var(--radius-sm); padding:1rem; margin-bottom:0.9rem; background:var(--surface);">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.75rem; flex-wrap:wrap; margin-bottom:0.65rem;">
          <div>
            <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
              <strong style="font-size:0.98rem; color:var(--text);">${escapeHtml(p.judul || 'Pemilu RT')}</strong>
              <span class="pemilu-status-pill selesai">Selesai</span>
            </div>
            <div style="font-size:0.8rem; color:var(--text-muted); margin-top:0.2rem;">
              ${p.masa_jabatan ? `Masa Jabatan: <strong>${escapeHtml(p.masa_jabatan)}</strong> • ` : ''}
              ${formatArsipDateTime(p.mulai_at)} – ${formatArsipDateTime(p.selesai_at)}
              ${p.lokasi ? ` • ${escapeHtml(p.lokasi)}` : ''}
            </div>
          </div>
          <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="exportArsipHasilExcel(${p.id})">Export Hasil</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="exportArsipTokenExcel(${p.id})">Export Token</button>
          </div>
        </div>
        <div style="font-size:0.82rem; color:var(--text-muted); margin-bottom:0.65rem;">
          Partisipasi: <strong style="color:var(--text);">${sudah} / ${totalDpt}</strong> pemilih (${pctPartisipasi}%) • Total suara masuk: <strong style="color:var(--text);">${totalSuara}</strong>
        </div>
        <div class="pemilu-result-box">${rowsHtml}</div>
      </div>
    `;
  }).join('');
}

function renderPemiluAdmin() {
  const periode = getAdminPemiluPeriode();
  const isSelesai = isAdminPemiluSelesai(periode);
  const liveDot = document.getElementById('navAdminPemiluLiveDot');
  if (liveDot) liveDot.style.display = (!isSelesai && periode?.status === 'berlangsung') ? 'inline-flex' : 'none';

  const statusBadge = document.getElementById('adminPemiluStatusBadge');
  if (statusBadge) {
    const st = isSelesai ? 'selesai' : (periode?.status || 'nonaktif');
    const lblMap = { nonaktif: 'Nonaktif', sosialisasi: 'Sosialisasi', berlangsung: 'Berlangsung', selesai: 'Selesai' };
    statusBadge.className = `pemilu-status-pill ${st}`;
    statusBadge.textContent = lblMap[st] || 'Nonaktif';
  }

  hydratePemiluPeriodeForm(periode);
  renderAdminPemiluKandidat(periode);
  renderAdminPemiluTokens(periode);

  if (currentPage === 'pemilu') {
    fetchAndRenderAdminPemiluHasil(periode);
    fetchAndRenderAdminPemiluArsip();
  }
}

function generateRandomTokenCode(prefix) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  let rand2 = '';
  for (let i = 0; i < 4; i++) {
    rand2 += chars[Math.floor(Math.random() * chars.length)];
  }
  const cleanPrefix = String(prefix || 'RT01').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'RT01';
  return `${cleanPrefix}-${rand}${rand2.slice(0, 2)}`;
}

window.editKandidatPemilu = function (id) {
  const k = (state.pemiluKandidat || []).find((item) => Number(item.id) === Number(id));
  if (!k) return;
  pendingKandidatFotoFile = null;
  document.getElementById('modalPemiluKandidatTitle').textContent = 'Edit Kandidat';
  document.getElementById('kandidatId').value = k.id;
  document.getElementById('kandidatFotoUrl').value = k.foto_url || '';
  document.getElementById('kandidatNomorUrut').value = k.nomor_urut || 1;
  document.getElementById('kandidatNamaLengkap').value = k.nama_lengkap || '';
  document.getElementById('kandidatNamaPanggilan').value = k.nama_panggilan || '';
  document.getElementById('kandidatUsia').value = k.usia || '';
  document.getElementById('kandidatAlamat').value = k.alamat || '';
  document.getElementById('kandidatPekerjaan').value = k.pekerjaan || '';
  document.getElementById('kandidatLamaTinggal').value = k.lama_tinggal || '';
  document.getElementById('kandidatTagline').value = k.tagline || '';
  document.getElementById('kandidatPengalaman').value = k.pengalaman || '';
  document.getElementById('kandidatVisi').value = k.visi || '';
  document.getElementById('kandidatMisi').value = k.misi || '';
  document.getElementById('kandidatProgram').value = k.program_kerja || '';
  document.getElementById('kandidatVideoUrl').value = k.video_url || '';
  document.getElementById('kandidatFotoFile').value = '';

  if (k.foto_url) {
    showKandidatCropper(k.foto_url, true);
  } else {
    showKandidatCropper('', false);
  }
  openModal('modalPemiluKandidat');
  requestAnimationFrame(() => clampKandidatCrop());
};

function openConfirmActionModal({ title, desc, confirmText = 'Ya, Hapus', onConfirm }) {
  const titleEl = document.getElementById('confirmDeleteTitle');
  const descEl = document.getElementById('confirmDeleteDesc');
  const btnEl = document.getElementById('btnConfirmDelete');
  if (titleEl) titleEl.textContent = title || 'Konfirmasi?';
  if (descEl) descEl.textContent = desc || 'Lanjutkan tindakan ini?';
  if (btnEl) btnEl.textContent = confirmText;
  pendingDeleteAction = onConfirm;
  openModal('modalConfirmDelete');
}

window.hapusKandidatPemilu = function (id) {
  const k = (state.pemiluKandidat || []).find((item) => Number(item.id) === Number(id));
  const nama = k?.nama_lengkap ? `"${k.nama_lengkap}"` : 'ini';
  openConfirmActionModal({
    title: 'Hapus Kandidat?',
    desc: `Kandidat ${nama} akan dihapus permanen dari daftar pemilihan.`,
    confirmText: 'Ya, Hapus',
    onConfirm: async () => {
      try {
        const { error } = await sb.from('pemilu_kandidat').delete().eq('id', Number(id));
        if (error) throw error;
        await refreshAdminData();
        showToast('Kandidat berhasil dihapus.');
      } catch (err) {
        alert('Gagal menghapus kandidat: ' + (err.message || 'Terjadi kesalahan.'));
      }
    },
  });
};

window.hapusTokenPemilu = function (id) {
  const t = (state.pemiluToken || []).find((item) => Number(item.id) === Number(id));
  const info = t ? `${t.kode_token}${t.label_pemilih ? ` (${t.label_pemilih})` : ''}` : 'ini';
  openConfirmActionModal({
    title: 'Hapus Token Pemilih?',
    desc: `Token ${info} akan dihapus dari daftar DPT.`,
    confirmText: 'Ya, Hapus',
    onConfirm: async () => {
      try {
        const { error } = await sb.from('pemilu_token').delete().eq('id', Number(id));
        if (error) throw error;
        await refreshAdminData();
        showToast('Token berhasil dihapus.');
      } catch (err) {
        alert('Gagal menghapus token: ' + (err.message || 'Terjadi kesalahan.'));
      }
    },
  });
};

let pemiluAdminHandlersInitialized = false;
function initPemiluAdminHandlers() {
  if (pemiluAdminHandlersInitialized) return;
  pemiluAdminHandlersInitialized = true;

  const masaJabatanEl = document.getElementById('pemiluMasaJabatan');
  if (masaJabatanEl) {
    masaJabatanEl.addEventListener('input', () => {
      const cleaned = masaJabatanEl.value.replace(/[^\d\s-]/g, '');
      if (masaJabatanEl.value !== cleaned) masaJabatanEl.value = cleaned;
    });
  }

  ['pemiluMulaiAt', 'pemiluSelesaiAt'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', () => {
      const cleaned = el.value.replace(/[^\d/: ]/g, '');
      if (el.value !== cleaned) el.value = cleaned;
    });
    if (typeof window.flatpickr === 'function' && !el._flatpickr) {
      window.flatpickr(el, {
        enableTime: true,
        time_24hr: true,
        dateFormat: 'd/m/Y H:i',
        allowInput: true,
        locale: 'id',
      });
    }
  });

  const toggleAktifEl = document.getElementById('pemiluToggleAktif');
  if (toggleAktifEl) {
    toggleAktifEl.addEventListener('change', async () => {
      const periode = getAdminPemiluPeriode();
      const formIdVal = document.getElementById('pemiluPeriodeId')?.value;
      const isCurrentlySelesai = isAdminPemiluSelesai(periode);
      const turningOn = toggleAktifEl.checked;
      const turningOff = !turningOn;

      if (turningOn && (!formIdVal || !periode || !periode.id || periode.is_aktif === false || isCurrentlySelesai)) {
        toggleAktifEl.checked = false;
        updatePemiluToggleUi(periode);
        alert('Simpan pengaturan pemilu terlebih dahulu sebelum mengaktifkan.');
        return;
      }

      if (!periode || !periode.id) {
        toggleAktifEl.checked = false;
        updatePemiluToggleUi(null);
        alert('Simpan pengaturan pemilu terlebih dahulu sebelum mengaktifkan.');
        return;
      }

      const updatePayload = turningOff && isCurrentlySelesai
        ? { status: 'selesai', is_aktif: false, updated_at: new Date().toISOString() }
        : {
            status: turningOn
              ? computeActivePemiluStatus(periode.mulai_at, periode.selesai_at)
              : 'nonaktif',
            ...(turningOn ? { is_aktif: true } : {}),
            updated_at: new Date().toISOString(),
          };
      toggleAktifEl.disabled = true;
      try {
        const { error } = await sb
          .from('pemilu_periode')
          .update(updatePayload)
          .eq('id', Number(periode.id));
        if (error) throw error;
        await refreshAdminData();
        if (turningOff && isCurrentlySelesai) {
          showToast('Pemilu RT dinonaktifkan dan disimpan di Arsip Pemilu.');
        } else {
          showToast(turningOn ? 'Pemilu RT diaktifkan.' : 'Pemilu RT dinonaktifkan.');
        }
      } catch (err) {
        toggleAktifEl.checked = !turningOn;
        alert('Gagal mengubah status pemilu: ' + (err.message || 'Terjadi kesalahan.'));
      } finally {
        updatePemiluToggleUi(getAdminPemiluPeriode());
      }
    });
  }

  document.getElementById('btnResetPemiluForm')?.addEventListener('click', () => {
    openConfirmActionModal({
      title: 'Reset Form Pengaturan Pemilu?',
      desc: 'Semua isian yang sedang ada di form akan dikosongkan. Data periode yang sudah tersimpan di database tidak akan terhapus.',
      confirmText: 'Ya, Reset',
      onConfirm: () => {
        resetPemiluPeriodeForm({
          clearId: true,
          infoText: 'Form direset. Isi pengaturan baru lalu klik Simpan Pengaturan Pemilu.',
        });
        adminPemiluFormHydratedId = 'manual-reset';
        updatePemiluToggleUi(null);
        showToast('Form pengaturan pemilu direset.');
      },
    });
  });

  const formPeriode = document.getElementById('formPemiluPeriode');
  if (formPeriode) {
    formPeriode.addEventListener('submit', async (e) => {
      e.preventDefault();
      const idVal = document.getElementById('pemiluPeriodeId').value;
      const mulaiIso = parseIndoDateTimeToIso(document.getElementById('pemiluMulaiAt').value);
      const selesaiIso = parseIndoDateTimeToIso(document.getElementById('pemiluSelesaiAt').value);
      const isToggleOn = Boolean(document.getElementById('pemiluToggleAktif')?.checked);
      const statusToSave = idVal
        ? (isToggleOn ? computeActivePemiluStatus(mulaiIso, selesaiIso) : 'nonaktif')
        : 'nonaktif';
      const payload = {
        judul: document.getElementById('pemiluJudul').value.trim(),
        masa_jabatan: document.getElementById('pemiluMasaJabatan').value.trim(),
        lokasi: document.getElementById('pemiluLokasi').value.trim(),
        status: statusToSave,
        mode_pemilih: 'warga',
        mulai_at: mulaiIso,
        selesai_at: selesaiIso,
        deskripsi: document.getElementById('pemiluDeskripsi').value.trim(),
        tampil_hasil_live: document.getElementById('pemiluTampilLive').checked,
        auto_pengumuman_h24: document.getElementById('pemiluAutoPengumuman').checked,
        auto_event_h24: document.getElementById('pemiluAutoEvent').checked,
        is_aktif: true,
        updated_at: new Date().toISOString(),
      };
      if (!payload.judul) return;

      const btn = document.getElementById('btnSimpanPemiluPeriode');
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';
      try {
        if (idVal) {
          const { error } = await sb.from('pemilu_periode').update(payload).eq('id', Number(idVal));
          if (error) throw error;
        } else {
          // Nonaktifkan flag is_aktif pada periode sebelumnya agar tetap tersimpan di Arsip Pemilu
          await sb.from('pemilu_periode').update({ is_aktif: false, updated_at: new Date().toISOString() }).eq('is_aktif', true);
          const { error } = await sb.from('pemilu_periode').insert(payload);
          if (error) throw error;
        }
        adminPemiluFormHydratedId = null;
        await refreshAdminData();
        showToast('Pengaturan Pemilu RT berhasil disimpan.');
      } catch (err) {
        alert('Gagal menyimpan periode pemilu: ' + (err.message || 'Terjadi kesalahan.'));
      } finally {
        btn.disabled = false;
        btn.textContent = 'Simpan Pengaturan Pemilu';
      }
    });
  }

  document.getElementById('btnTriggerH24')?.addEventListener('click', async () => {
    try {
      const { data, error } = await sb.rpc('cek_dan_publish_pemilu_h24');
      if (error) throw error;
      await refreshAdminData();
      showToast(`Cek H-24 selesai: ${data?.pengumuman_dibuat || 0} pengumuman, ${data?.event_dibuat || 0} acara dibuat.`);
    } catch (err) {
      alert('Gagal menjalankan cek H-24: ' + (err.message || 'Terjadi kesalahan.'));
    }
  });

  document.getElementById('btnRefreshHasilPemilu')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.classList.add('is-spinning');
    btn.disabled = true;
    try {
      await fetchAndRenderAdminPemiluHasil(getAdminPemiluPeriode());
    } finally {
      setTimeout(() => {
        btn.classList.remove('is-spinning');
        btn.disabled = false;
      }, 300);
    }
  });

  document.getElementById('btnRefreshArsipPemilu')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.classList.add('is-spinning');
    btn.disabled = true;
    try {
      await fetchAndRenderAdminPemiluArsip(true);
    } finally {
      setTimeout(() => {
        btn.classList.remove('is-spinning');
        btn.disabled = false;
      }, 300);
    }
  });

  document.getElementById('btnTambahKandidat')?.addEventListener('click', () => {
    const periode = getAdminPemiluPeriode();
    if (!periode || isAdminPemiluSelesai(periode)) {
      alert('Simpan pengaturan periode pemilu baru terlebih dahulu.');
      return;
    }
    pendingKandidatFotoFile = null;
    document.getElementById('formPemiluKandidat').reset();
    document.getElementById('kandidatId').value = '';
    document.getElementById('kandidatFotoUrl').value = '';
    const existing = (state.pemiluKandidat || []).filter((k) => Number(k.periode_id) === Number(periode.id));
    document.getElementById('kandidatNomorUrut').value = existing.length + 1;
    showKandidatCropper('', false);
    document.getElementById('modalPemiluKandidatTitle').textContent = 'Tambah Kandidat';
    openModal('modalPemiluKandidat');
  });

  document.getElementById('kandidatFotoFile')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    pendingKandidatFotoFile = file;
    showKandidatCropper(URL.createObjectURL(file), false);
    kandidatCropState.dirty = true;
  });

  const cropFrame = document.getElementById('kandidatCropperFrame');
  if (cropFrame) {
    cropFrame.addEventListener('pointerdown', (e) => {
      const img = document.getElementById('kandidatFotoPreview');
      if (!img || !img.naturalWidth) return;
      kandidatCropDragging = true;
      kandidatCropDragStart = {
        x: e.clientX,
        y: e.clientY,
        panX: kandidatCropState.panX,
        panY: kandidatCropState.panY,
      };
      cropFrame.setPointerCapture(e.pointerId);
    });
    cropFrame.addEventListener('pointermove', (e) => {
      if (!kandidatCropDragging) return;
      kandidatCropState.panX = kandidatCropDragStart.panX + (e.clientX - kandidatCropDragStart.x);
      kandidatCropState.panY = kandidatCropDragStart.panY + (e.clientY - kandidatCropDragStart.y);
      kandidatCropState.dirty = true;
      clampKandidatCrop();
    });
    const endDrag = () => { kandidatCropDragging = false; };
    cropFrame.addEventListener('pointerup', endDrag);
    cropFrame.addEventListener('pointercancel', endDrag);
    cropFrame.addEventListener('pointerleave', endDrag);
  }

  document.getElementById('kandidatFotoZoom')?.addEventListener('input', (e) => {
    const z = Math.min(3, Math.max(1, Number(e.target.value) || 1));
    kandidatCropState.zoom = z;
    kandidatCropState.dirty = true;
    const zoomVal = document.getElementById('kandidatFotoZoomVal');
    if (zoomVal) zoomVal.textContent = `${z.toFixed(1)}x`;
    clampKandidatCrop();
  });

  document.getElementById('btnResetKandidatFotoPos')?.addEventListener('click', () => {
    resetKandidatCropView(true);
  });

  document.getElementById('formPemiluKandidat')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const periode = getAdminPemiluPeriode();
    if (!periode) return;

    const btn = document.getElementById('btnSimpanKandidat');
    btn.disabled = true;
    const willUpload = Boolean(pendingKandidatFotoFile || (kandidatCropState.dirty && document.getElementById('kandidatFotoPreview')?.src));
    btn.textContent = willUpload ? 'Memproses & Mengunggah Foto...' : 'Menyimpan...';
    try {
      let fotoUrl = document.getElementById('kandidatFotoUrl').value || '';
      if (pendingKandidatFotoFile || (kandidatCropState.dirty && fotoUrl)) {
        try {
          const croppedFile = await renderAdjustedKandidatPhotoToFile();
          const fileToUpload = croppedFile || pendingKandidatFotoFile;
          if (fileToUpload) {
            const uploaded = await uploadMedia('pemilu', fileToUpload);
            fotoUrl = uploaded.url;
          }
        } catch (cropErr) {
          if (pendingKandidatFotoFile) {
            const uploaded = await uploadMedia('pemilu', pendingKandidatFotoFile);
            fotoUrl = uploaded.url;
          } else {
            alert('Foto lama tidak bisa dipotong otomatis karena kebijakan CORS. Silakan pilih ulang file foto jika ingin mengubah posisinya.');
            return;
          }
        }
      }

      const idVal = document.getElementById('kandidatId').value;
      const usiaVal = document.getElementById('kandidatUsia').value;
      const payload = {
        periode_id: periode.id,
        nomor_urut: Number(document.getElementById('kandidatNomorUrut').value),
        nama_lengkap: document.getElementById('kandidatNamaLengkap').value.trim(),
        nama_panggilan: document.getElementById('kandidatNamaPanggilan').value.trim(),
        foto_url: fotoUrl,
        usia: usiaVal ? Number(usiaVal) : null,
        alamat: document.getElementById('kandidatAlamat').value.trim(),
        pekerjaan: document.getElementById('kandidatPekerjaan').value.trim(),
        lama_tinggal: document.getElementById('kandidatLamaTinggal').value.trim(),
        tagline: document.getElementById('kandidatTagline').value.trim(),
        pengalaman: document.getElementById('kandidatPengalaman').value.trim(),
        visi: document.getElementById('kandidatVisi').value.trim(),
        misi: document.getElementById('kandidatMisi').value.trim(),
        program_kerja: document.getElementById('kandidatProgram').value.trim(),
        video_url: document.getElementById('kandidatVideoUrl').value.trim(),
      };

      if (idVal) {
        const { error } = await sb.from('pemilu_kandidat').update(payload).eq('id', Number(idVal));
        if (error) throw error;
      } else {
        const { error } = await sb.from('pemilu_kandidat').insert(payload);
        if (error) throw error;
      }

      pendingKandidatFotoFile = null;
      closeModal('modalPemiluKandidat');
      await refreshAdminData();
      showToast('Data kandidat berhasil disimpan.');
    } catch (err) {
      alert('Gagal menyimpan kandidat: ' + (err.message || 'Terjadi kesalahan.'));
    } finally {
      btn.disabled = false;
      btn.textContent = 'Simpan Kandidat';
    }
  });

  document.getElementById('formGenerateToken')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const periode = getAdminPemiluPeriode();
    if (!periode || isAdminPemiluSelesai(periode)) {
      alert('Simpan pengaturan periode pemilu baru terlebih dahulu.');
      return;
    }
    const jumlah = Math.min(500, Math.max(1, Number(document.getElementById('tokenJumlah').value) || 1));
    const prefix = document.getElementById('tokenPrefix').value.trim();
    const existingSet = new Set(
      (state.pemiluToken || [])
        .filter((t) => Number(t.periode_id) === Number(periode.id))
        .map((t) => String(t.kode_token).toUpperCase())
    );

    const rows = [];
    let guard = 0;
    while (rows.length < jumlah && guard < jumlah * 10) {
      guard++;
      const kode = generateRandomTokenCode(prefix);
      if (existingSet.has(kode)) continue;
      existingSet.add(kode);
      rows.push({
        periode_id: periode.id,
        kode_token: kode,
        label_pemilih: prefix || '',
        sudah_memilih: false,
      });
    }

    try {
      const { error } = await sb.from('pemilu_token').insert(rows);
      if (error) throw error;
      await refreshAdminData();
      showToast(`${rows.length} token pemilih berhasil dibuat.`);
    } catch (err) {
      alert('Gagal membuat token: ' + (err.message || 'Terjadi kesalahan.'));
    }
  });

  document.getElementById('btnGenerateTokenWarga')?.addEventListener('click', async () => {
    const periode = getAdminPemiluPeriode();
    if (!periode || isAdminPemiluSelesai(periode)) {
      alert('Simpan pengaturan periode pemilu baru terlebih dahulu.');
      return;
    }

    const wargaList = (state.warga || [])
      .filter((w) => String(w?.nama || '').trim())
      .slice()
      .sort((a, b) => {
        const cmpAlamat = String(a.alamat || '').localeCompare(String(b.alamat || ''), 'id');
        if (cmpAlamat !== 0) return cmpAlamat;
        return String(a.nama || '').localeCompare(String(b.nama || ''), 'id');
      });

    if (!wargaList.length) {
      alert('Belum ada data warga terdaftar. Tambahkan data warga terlebih dahulu.');
      return;
    }

    const prefix = (document.getElementById('tokenPrefix')?.value || '').trim();
    const periodeTokens = (state.pemiluToken || []).filter((t) => Number(t.periode_id) === Number(periode.id));
    const existingCodes = new Set(periodeTokens.map((t) => String(t.kode_token || '').toUpperCase()));
    const existingLabels = new Set(periodeTokens.map((t) => String(t.label_pemilih || '').trim().toLowerCase()).filter(Boolean));

    const rows = [];
    let skipped = 0;

    for (const w of wargaList) {
      const label = formatTokenLabelWarga(w);
      const labelKey = label.toLowerCase();
      if (!label || existingLabels.has(labelKey)) {
        skipped++;
        continue;
      }

      let kode = '';
      let guard = 0;
      while (!kode && guard < 30) {
        guard++;
        const candidate = generateRandomTokenCode(prefix);
        if (!existingCodes.has(candidate)) {
          kode = candidate;
          existingCodes.add(candidate);
        }
      }
      if (!kode) continue;

      existingLabels.add(labelKey);
      rows.push({
        periode_id: periode.id,
        kode_token: kode,
        label_pemilih: label,
        sudah_memilih: false,
      });
    }

    if (!rows.length) {
      showToast(`Semua warga terdaftar (${wargaList.length}) sudah memiliki token.`);
      return;
    }

    const btn = document.getElementById('btnGenerateTokenWarga');
    const prevText = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Membuat token...';
    }

    try {
      const chunkSize = 100;
      for (let i = 0; i < rows.length; i += chunkSize) {
        const chunk = rows.slice(i, i + chunkSize);
        const { error } = await sb.from('pemilu_token').insert(chunk);
        if (error) throw error;
      }
      await refreshAdminData();
      showToast(
        skipped > 0
          ? `${rows.length} token warga berhasil dibuat (${skipped} sudah ada).`
          : `${rows.length} token untuk semua warga terdaftar berhasil dibuat.`
      );
    } catch (err) {
      alert('Gagal membuat token dari data warga: ' + (err.message || 'Terjadi kesalahan.'));
    } finally {
      if (btn) {
        btn.disabled = false;
        const totalWarga = (state.warga || []).filter((w) => String(w?.nama || '').trim()).length;
        btn.textContent = prevText.startsWith('Generate dari Warga')
          ? `Generate dari Warga (${totalWarga})`
          : prevText;
      }
    }
  });

  document.getElementById('searchTokenPemilu')?.addEventListener('input', () => renderAdminPemiluTokens(getAdminPemiluPeriode()));
  document.getElementById('filterStatusToken')?.addEventListener('change', () => renderAdminPemiluTokens(getAdminPemiluPeriode()));

  document.getElementById('btnExportTokenCsv')?.addEventListener('click', () => {
    const periode = getAdminPemiluPeriode();
    if (!periode) {
      alert('Belum ada periode pemilu dan data token untuk diekspor.');
      return;
    }
    const list = (state.pemiluToken || [])
      .filter((t) => Number(t.periode_id) === Number(periode.id))
      .slice()
      .sort((a, b) => String(a.label_pemilih || '').localeCompare(String(b.label_pemilih || ''), 'id'));
    if (!list.length) {
      alert('Data token pemilih masih kosong, tidak ada yang bisa diekspor.');
      return;
    }
    const headers = ['No', 'Nama Warga / Label', 'Alamat / Blok', 'Kode Token', 'Status', 'Waktu Memilih'];
    const rows = list.map((t, idx) => {
      const info = splitTokenLabelWarga(t.label_pemilih);
      return [
        idx + 1,
        info.nama,
        info.alamat,
        t.kode_token,
        t.sudah_memilih ? 'Sudah Memilih' : 'Belum Memilih',
        t.dipilih_at
          ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(t.dipilih_at))
          : '-',
      ];
    });
    if (downloadExcel(`token-pemilu-rt01-rw06-tunggorono.xlsx`, 'Token Pemilu RT', headers, rows)) {
      showToast('File Excel (.xlsx) token pemilih berhasil diunduh.');
    }
  });
}