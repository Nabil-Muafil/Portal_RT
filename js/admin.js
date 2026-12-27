const session = getSession();
if (!session) {
  window.location.href = 'login.html';
}

const ADMIN_META = {
  dashboard: { title: 'Ringkasan Admin', subtitle: 'Pusat kendali pengurus RT 01 RW 06 Kelurahan Tunggorono' },
  keuangan: { title: 'Kelola Kas & Iuran', subtitle: 'Catat transaksi kas dan kelola iuran bulanan per KK' },
  pengumuman: { title: 'Kelola Pengumuman', subtitle: 'Publikasikan informasi resmi ke Portal Warga' },
  event: { title: 'Kelola Acara Terdekat', subtitle: 'Atur agenda kegiatan dan acara terdekat warga' },
  ronda: { title: 'Atur Jadwal Ronda', subtitle: 'Kelola daftar petugas Siskamling Senin sampai Minggu' },
  surat: { title: 'Surat Menyurat', subtitle: 'Proses permohonan surat warga, ubah status, dan cetak surat' },
  warga: { title: 'Kelola Data Warga', subtitle: 'Tambah, edit, hapus, dan ekspor database warga RT 01 RW 06' },
  laporan: { title: 'Tindak Lanjut Aduan', subtitle: 'Kelola aspirasi dan laporan lingkungan dari warga' },
  inventaris: { title: 'Kelola Data Inventaris', subtitle: 'Catat, ubah, dan pantau kondisi aset barang milik RT 01 RW 06' },
  kematian: { title: 'Rukun Kematian', subtitle: 'Kelola data warga yang meninggal dunia beserta lokasi pemakaman' },
  admins: { title: 'Kelola Akun Admin', subtitle: 'Daftarkan admin baru dan kelola akses pengurus' },
};

let state = loadState();
let currentPage = 'dashboard';

function navigateTo(page) {
  currentPage = page;
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.page === page);
  });
  document.querySelectorAll('.page-section').forEach((sec) => {
    sec.classList.toggle('active', sec.id === `page-${page}`);
  });
  const meta = ADMIN_META[page] || ADMIN_META.dashboard;
  document.getElementById('pageTitle').textContent = meta.title;
  document.getElementById('pageSubtitle').textContent = meta.subtitle;

  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('open');
  renderAll();
}

function updateBadges() {
  document.getElementById('badgeWarga').textContent = state.warga.length;
  document.getElementById('badgeSurat').textContent = state.surat.filter((s) => s.status !== 'Selesai').length;
  document.getElementById('badgeLaporan').textContent = state.laporan.filter((l) => l.status !== 'Selesai').length;
}

function renderDashboard() {
  const kkList = getUniqueKKList(state);
  const { saldo } = getSaldoKas(state);
  const pendingSurat = state.surat.filter((s) => s.status !== 'Selesai').length;
  const openLaporan = state.laporan.filter((l) => l.status !== 'Selesai').length;

  document.getElementById('adminStats').innerHTML = `
    <div class="stat-card">
      <div><div class="stat-label">Total Warga & KK</div><div class="stat-value">${state.warga.length} Jiwa</div><div class="stat-sub">${kkList.length} Kepala Keluarga</div></div>
      <div class="stat-icon teal">KK</div>
    </div>
    <div class="stat-card">
      <div><div class="stat-label">Saldo Kas RT</div><div class="stat-value">${formatRupiah(saldo)}</div><div class="stat-sub">${state.kas.length} transaksi tercatat</div></div>
      <div class="stat-icon green">Rp</div>
    </div>
    <div class="stat-card">
      <div><div class="stat-label">Surat Perlu Diproses</div><div class="stat-value">${pendingSurat} Berkas</div><div class="stat-sub">Dari ${state.surat.length} total surat</div></div>
      <div class="stat-icon amber">SRT</div>
    </div>
    <div class="stat-card">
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
      <div class="feed-item-meta">${escapeHtml(s.nomor)} • ${formatTanggal(s.tanggal)}</div>
    </div>
  `).join('') || '<div class="empty-state">Semua surat sudah selesai diproses.</div>';

  const openLaporanList = state.laporan.filter((l) => l.status !== 'Selesai');
  document.getElementById('adminPendingLaporan').innerHTML = openLaporanList.slice(0, 4).map((l) => `
    <div class="feed-item">
      <div class="feed-item-header">
        <span class="feed-item-title">${escapeHtml(l.judul)}</span>
        ${renderStatusBadge(l.status)}
      </div>
      <div class="feed-item-meta">Pelapor: ${escapeHtml(l.pelapor)} • ${formatTanggal(l.tanggal)}</div>
    </div>
  `).join('') || '<div class="empty-state">Tidak ada aduan yang tertunda.</div>';
}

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
  const activePengumuman = state.pengumuman.filter((p) => isUpcomingOrToday(p.tanggal));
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
      <div class="feed-item-meta">Tanggal: ${formatTanggal(p.tanggal)}</div>
      <div style="font-size:0.9rem; color:#334155;">${escapeHtml(p.isi)}</div>
      ${p.lampiran ? `<div style="margin-top:0.5rem;"><button type="button" class="btn btn-primary btn-sm" onclick="previewPengumumanLampiran(${p.id})">Lihat Surat Pemberitahuan</button></div>` : ''}
    </div>
  `).join('') || '<div class="empty-state">Belum ada pengumuman aktif.</div>';

  const sortedEvents = [...(state.events || [])]
    .filter((ev) => isUpcomingOrToday(ev.tanggal))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  document.getElementById('listEvents').innerHTML = sortedEvents.map((ev) => `
    <div class="feed-item">
      <div class="feed-item-header">
        <div>
          <span class="feed-item-title">${escapeHtml(ev.nama)}</span>
          <span class="badge badge-info" style="margin-left:0.5rem;">${formatTanggal(ev.tanggal)}</span>
        </div>
        <div style="display:flex; gap:0.35rem;">
          <button class="btn btn-outline btn-sm" onclick="editEvent(${ev.id})">Edit</button>
          <button class="btn btn-danger-outline btn-sm" onclick="deleteEvent(${ev.id})">Hapus</button>
        </div>
      </div>
      <div class="feed-item-meta">${escapeHtml(ev.waktu)} • ${escapeHtml(ev.lokasi)}</div>
      <div style="font-size:0.9rem; color:#334155;">${escapeHtml(ev.keterangan)}</div>
      ${ev.lampiran ? `<div style="margin-top:0.5rem;"><button type="button" class="btn btn-primary btn-sm" onclick="previewEventLampiran(${ev.id})">Lihat Surat Acara</button></div>` : ''}
    </div>
  `).join('') || '<div class="empty-state">Belum ada acara terdekat aktif.</div>';
}

function renderRonda() {
  const hariNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const todayName = hariNames[new Date().getDay()];
  document.getElementById('gridRonda').innerHTML = state.ronda.map((r) => `
    <div class="ronda-card ${r.hari === todayName ? 'today' : ''}">
      <div class="ronda-day">
        <span>${escapeHtml(r.hari)}</span>
        <button class="btn btn-outline btn-sm" onclick="editRonda('${escapeHtml(r.hari)}')">Edit</button>
      </div>
      <ul class="ronda-members">
        ${r.petugas.map((pt) => `<li>• ${escapeHtml(pt)}</li>`).join('')}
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
        <div style="font-weight:700;">${escapeHtml(s.nomor)}</div>
        <div style="font-size:0.78rem; color:var(--text-muted);">${formatTanggal(s.tanggal)}</div>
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
        <div style="display:flex; gap:0.35rem;">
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

  document.getElementById('tbodyWarga').innerHTML = filtered.map((w) => `
    <tr>
      <td><div style="font-weight:700;">${escapeHtml(w.nama)}</div><div style="font-size:0.78rem; color:var(--text-muted);">NIK: ${escapeHtml(w.nik)}</div></td>
      <td><div>${escapeHtml(w.kk)}</div><div style="font-size:0.78rem; color:var(--text-muted);">${escapeHtml(getHubunganLabel(w, state.warga))}</div></td>
      <td>${w.gender === 'Laki-laki' ? 'L' : 'P'}</td>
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
  `).join('') || '<tr><td colspan="7" class="empty-state">Tidak ada data warga.</td></tr>';
}

function renderLaporan() {
  document.getElementById('listLaporan').innerHTML = state.laporan.map((l) => `
    <div class="feed-item">
      <div class="feed-item-header">
        <div>
          <span class="feed-item-title">${escapeHtml(l.judul)}</span>
          <span class="badge badge-neutral" style="margin-left:0.4rem;">${escapeHtml(l.kategori)}</span>
        </div>
        <div style="display:flex; gap:0.5rem; align-items:center;">
          <select class="select-control" style="padding:0.28rem 0.5rem; font-size:0.8rem;" onchange="updateStatusLaporan(${l.id}, this.value)">
            <option value="Baru" ${l.status === 'Baru' ? 'selected' : ''}>Baru</option>
            <option value="Ditindaklanjuti" ${l.status === 'Ditindaklanjuti' ? 'selected' : ''}>Ditindaklanjuti</option>
            <option value="Selesai" ${l.status === 'Selesai' ? 'selected' : ''}>Selesai</option>
          </select>
          <button class="btn btn-danger-outline btn-sm" onclick="deleteLaporan(${l.id})">Hapus</button>
        </div>
      </div>
      <div class="feed-item-meta">Pelapor: ${escapeHtml(l.pelapor)} • ${formatTanggal(l.tanggal)}</div>
      <div style="font-size:0.9rem; color:#334155;">${escapeHtml(l.isi)}</div>
      ${l.foto ? `<div style="margin-top:0.5rem;"><img src="${l.foto}" alt="Foto laporan" style="max-width:240px; max-height:180px; border-radius:8px; border:1px solid var(--border); object-fit:cover;" /></div>` : ''}
    </div>
  `).join('') || '<div class="empty-state">Belum ada laporan warga.</div>';
}

function renderAdmins() {
  const admins = getAdmins();
  document.getElementById('tbodyAdmins').innerHTML = admins.map((a) => {
    const isSelf = session && a.username === session.username;
    return `
      <tr>
        <td style="font-weight:700;">${escapeHtml(a.nama)} ${isSelf ? '<span class="badge badge-teal">Anda</span>' : ''}</td>
        <td><code>${escapeHtml(a.username)}</code></td>
        <td>${escapeHtml(a.jabatan)}</td>
        <td>${formatTanggal(a.createdAt)}</td>
        <td>
          ${a.isPrimary || isSelf
            ? '<span style="font-size:0.78rem; color:var(--text-muted);">Terlindungi</span>'
            : `<button class="btn btn-danger-outline btn-sm" onclick="deleteAdmin(${a.id})">Hapus</button>`}
        </td>
      </tr>
    `;
  }).join('');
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

function renderAll() {
  updateBadges();
  renderDashboard();
  renderKeuangan();
  renderPengumumanDanEvent();
  renderRonda();
  renderSurat();
  renderWarga();
  renderLaporan();
  renderInventaris();
  renderKematian();
  renderAdmins();
}

let pendingDeleteAction = null;

function deleteWithUndo(list, id, label, onAfter) {
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) return;
  const item = list[idx];
  const itemName = item.nama || item.judul || item.keterangan || item.nomor || item.username || '';

  document.getElementById('confirmDeleteTitle').textContent = `Hapus ${label}?`;
  document.getElementById('confirmDeleteDesc').innerHTML = itemName
    ? `${escapeHtml(label)} <strong>${escapeHtml(itemName)}</strong> akan dihapus.`
    : `${escapeHtml(label)} yang dipilih akan dihapus.`;

  pendingDeleteAction = () => {
    const currentIdx = list.findIndex((x) => x.id === id);
    if (currentIdx === -1) return;
    const [removed] = list.splice(currentIdx, 1);
    onAfter();
    showUndoToast(`${label} dihapus.`, () => {
      list.splice(currentIdx, 0, removed);
      onAfter();
    });
  };

  openModal('modalConfirmDelete');
}

/* --- GLOBAL ACTIONS --- */
window.deleteKas = function (id) {
  deleteWithUndo(state.kas, id, 'Transaksi kas', () => {
    saveState(state);
    renderAll();
  });
};

window.toggleIuran = function (bulan, kk, kepala) {
  if (!state.iuran[bulan]) state.iuran[bulan] = [];
  const idx = state.iuran[bulan].indexOf(kk);
  const nominalIuran = state.iuranNominal || IURAN_NOMINAL;
  const kasKeterangan = `Iuran ${bulan} - KK ${kepala}`;

  if (idx === -1) {
    state.iuran[bulan].push(kk);
    state.kas.push({
      id: Date.now(),
      tanggal: getTodayLocalISO(),
      keterangan: kasKeterangan,
      kategori: 'Iuran Bulanan',
      jenis: 'Masuk',
      nominal: nominalIuran,
    });
    showToast(`Iuran ${kepala} (${bulan}) ditandai lunas & dicatat ke kas.`);
  } else {
    state.iuran[bulan].splice(idx, 1);
    const kasIdx = state.kas.findIndex(
      (k) => k.jenis === 'Masuk' && k.kategori === 'Iuran Bulanan' && k.keterangan === kasKeterangan
    );
    if (kasIdx !== -1) {
      state.kas.splice(kasIdx, 1);
    } else {
      // Jika berasal dari data awal gabungan, catat pengurangan kas
      state.kas.push({
        id: Date.now(),
        tanggal: getTodayLocalISO(),
        keterangan: `Pembatalan Iuran ${bulan} - KK ${kepala}`,
        kategori: 'Iuran Bulanan',
        jenis: 'Keluar',
        nominal: nominalIuran,
      });
    }
    showToast(`Status lunas ${kepala} (${bulan}) dibatalkan & pemasukan kas dikurangi.`);
  }
  saveState(state);
  renderAll();
};

let pendingPengumumanLampiran = null;
let pendingEventLampiran = null;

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
  pendingPengumumanLampiran = p.lampiran ? { data: p.lampiran, nama: p.lampiranNama } : null;
  document.getElementById('pengumumanLampiranInfo').textContent = p.lampiranNama ? `File saat ini: ${p.lampiranNama}` : '';
  document.getElementById('btnHapusPengumumanLampiran').style.display = p.lampiran ? 'inline-flex' : 'none';
  openModal('modalPengumuman');
};

window.deletePengumuman = function (id) {
  deleteWithUndo(state.pengumuman, id, 'Pengumuman', () => {
    saveState(state);
    renderAll();
  });
};

window.editEvent = function (id) {
  const ev = (state.events || []).find((item) => item.id === id);
  if (!ev) return;
  document.getElementById('modalEventTitle').textContent = 'Edit Acara Terdekat';
  document.getElementById('eventId').value = ev.id;
  document.getElementById('eventNama').value = ev.nama;
  document.getElementById('eventTanggal').value = ev.tanggal;
  document.getElementById('eventWaktu').value = ev.waktu;
  document.getElementById('eventLokasi').value = ev.lokasi;
  document.getElementById('eventKeterangan').value = ev.keterangan;
  document.getElementById('eventLampiran').value = '';
  pendingEventLampiran = ev.lampiran ? { data: ev.lampiran, nama: ev.lampiranNama } : null;
  document.getElementById('eventLampiranInfo').textContent = ev.lampiranNama ? `File saat ini: ${ev.lampiranNama}` : '';
  document.getElementById('btnHapusEventLampiran').style.display = ev.lampiran ? 'inline-flex' : 'none';
  openModal('modalEvent');
};

window.deleteEvent = function (id) {
  if (!state.events) return;
  deleteWithUndo(state.events, id, 'Acara', () => {
    saveState(state);
    renderAll();
  });
};

window.editRonda = function (hari) {
  const item = state.ronda.find((r) => r.hari === hari);
  if (!item) return;
  document.getElementById('modalRondaTitle').textContent = `Edit Petugas Ronda - ${hari}`;
  document.getElementById('rondaHari').value = hari;
  document.getElementById('rondaPetugas').value = item.petugas.join(', ');
  openModal('modalRonda');
};

window.updateStatusSurat = function (id, status) {
  const item = state.surat.find((s) => s.id === id);
  if (item) {
    item.status = status;
    saveState(state);
    renderAll();
    showToast(`Status surat diubah menjadi "${status}".`);
  }
};

window.deleteSurat = function (id) {
  deleteWithUndo(state.surat, id, 'Surat', () => {
    saveState(state);
    renderAll();
  });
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
      <tr><td>Alamat</td><td>:</td><td>${escapeHtml(s.alamat)}, RT 01 RW 06 Kel. Tunggorono</td></tr>
      <tr><td>Keperluan</td><td>:</td><td>${escapeHtml(s.keperluan)}</td></tr>
    </table>
    <p>Demikian surat pengantar/keterangan ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.</p>
    <div class="surat-sign">
      <div class="surat-sign-box">
        <div>Jombang, ${formatTanggalPanjang(s.tanggal)}</div>
        <div>Ketua RT 01 RW 06</div>
        <div style="height:64px;"></div>
        <div><strong><u>Budi Santoso</u></strong></div>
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
  document.getElementById('wargaAlamat').value = w.alamat;
  openModal('modalWarga');
};

window.deleteWarga = function (id) {
  deleteWithUndo(state.warga, id, 'Data warga', () => {
    saveState(state);
    renderAll();
  });
};

window.updateStatusLaporan = function (id, status) {
  const item = state.laporan.find((l) => l.id === id);
  if (item) {
    item.status = status;
    saveState(state);
    renderAll();
    showToast(`Status laporan diubah menjadi "${status}".`);
  }
};

window.deleteLaporan = function (id) {
  deleteWithUndo(state.laporan, id, 'Laporan', () => {
    saveState(state);
    renderAll();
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
  if (!state.inventaris) return;
  deleteWithUndo(state.inventaris, id, 'Barang inventaris', () => {
    saveState(state);
    renderAll();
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
  if (!state.kematian) return;
  deleteWithUndo(state.kematian, id, 'Data rukun kematian', () => {
    saveState(state);
    renderAll();
  });
};

window.deleteAdmin = function (id) {
  const admins = getAdmins();
  deleteWithUndo(admins, id, 'Akun admin', () => {
    saveAdmins(admins);
    renderAdmins();
  });
};

/* --- INIT --- */
document.addEventListener('DOMContentLoaded', () => {
  if (session) {
    document.getElementById('adminSessionBadge').textContent = `${session.nama} (${session.jabatan})`;
  }

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.page));
  });

  document.getElementById('menuToggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('sidebarOverlay').classList.toggle('open');
  });
  document.getElementById('sidebarOverlay').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('open');
  });
  document.getElementById('sidebarCloseBtn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('open');
  });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  document.getElementById('btnConfirmDelete').addEventListener('click', () => {
    closeModal('modalConfirmDelete');
    if (typeof pendingDeleteAction === 'function') {
      const action = pendingDeleteAction;
      pendingDeleteAction = null;
      action();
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
  document.getElementById('selectBulanIuran').addEventListener('change', renderIuranChecklist);
  document.getElementById('tbodyIuran').addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-toggle-iuran');
    if (!btn) return;
    toggleIuran(btn.dataset.bulan, btn.dataset.kk, btn.dataset.kepala);
  });
  document.getElementById('filterStatusSurat').addEventListener('change', renderSurat);
  document.getElementById('searchWarga').addEventListener('input', renderWarga);
  document.getElementById('filterStatusWarga').addEventListener('change', renderWarga);

  // Open Modals
  document.getElementById('btnEditIuranNominal').addEventListener('click', () => {
    document.getElementById('inputIuranNominal').value = state.iuranNominal || IURAN_NOMINAL;
    openModal('modalIuranNominal');
  });

  document.getElementById('formIuranNominal').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = Number(document.getElementById('inputIuranNominal').value);
    if (val >= 1000) {
      state.iuranNominal = val;
      saveState(state);
      closeModal('modalIuranNominal');
      renderAll();
      showToast(`Nominal iuran wajib diubah menjadi ${formatRupiah(val)} / bulan.`);
    }
  });

  document.getElementById('btnTambahKas').addEventListener('click', () => {
    document.getElementById('formKas').reset();
    document.getElementById('kasTanggal').value = new Date().toISOString().slice(0, 10);
    openModal('modalKas');
  });

  document.getElementById('btnTambahPengumuman').addEventListener('click', () => {
    document.getElementById('formPengumuman').reset();
    document.getElementById('pengumumanId').value = '';
    pendingPengumumanLampiran = null;
    document.getElementById('pengumumanLampiranInfo').textContent = '';
    document.getElementById('btnHapusPengumumanLampiran').style.display = 'none';
    document.getElementById('modalPengumumanTitle').textContent = 'Buat Pengumuman Warga';
    document.getElementById('pengumumanTanggal').value = getTodayLocalISO();
    openModal('modalPengumuman');
  });

  document.getElementById('btnHapusPengumumanLampiran').addEventListener('click', () => {
    pendingPengumumanLampiran = null;
    document.getElementById('pengumumanLampiran').value = '';
    document.getElementById('pengumumanLampiranInfo').textContent = 'Surat dihapus (klik Publikasikan/Simpan untuk menyimpan perubahan).';
    document.getElementById('btnHapusPengumumanLampiran').style.display = 'none';
  });

  document.getElementById('pengumumanLampiran').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const result = await compressMediaFile(file);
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

  document.getElementById('btnTambahEvent').addEventListener('click', () => {
    document.getElementById('formEvent').reset();
    document.getElementById('eventId').value = '';
    pendingEventLampiran = null;
    document.getElementById('eventLampiranInfo').textContent = '';
    document.getElementById('btnHapusEventLampiran').style.display = 'none';
    document.getElementById('modalEventTitle').textContent = 'Tambah Acara Terdekat';
    document.getElementById('eventTanggal').value = getTodayLocalISO();
    openModal('modalEvent');
  });

  document.getElementById('btnHapusEventLampiran').addEventListener('click', () => {
    pendingEventLampiran = null;
    document.getElementById('eventLampiran').value = '';
    document.getElementById('eventLampiranInfo').textContent = 'Surat dihapus (klik Simpan Acara untuk menyimpan perubahan).';
    document.getElementById('btnHapusEventLampiran').style.display = 'none';
  });

  document.getElementById('eventLampiran').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const result = await compressMediaFile(file);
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

  document.getElementById('btnTambahSurat').addEventListener('click', () => {
    document.getElementById('formSurat').reset();
    openModal('modalSurat');
  });

  document.getElementById('btnTambahWarga').addEventListener('click', () => {
    document.getElementById('formWarga').reset();
    document.getElementById('wargaId').value = '';
    document.getElementById('modalWargaTitle').textContent = 'Tambah Data Warga';
    openModal('modalWarga');
  });

  document.getElementById('btnExportInventaris').addEventListener('click', () => {
    const headers = ['Nama Barang', 'Jumlah (Unit)', 'Kondisi', 'Lokasi Penyimpanan', 'Keterangan'];
    const rows = (state.inventaris || []).map((item) => [
      item.nama,
      item.jumlah,
      item.kondisi,
      item.lokasi,
      item.keterangan || '-',
    ]);
    downloadExcel('data-inventaris-rt01-rw06-tunggorono.xlsx', 'Data Inventaris', headers, rows);
    showToast('File Excel (.xlsx) data inventaris berhasil diunduh.');
  });

  document.getElementById('btnTambahInventaris').addEventListener('click', () => {
    document.getElementById('formInventaris').reset();
    document.getElementById('inventarisId').value = '';
    document.getElementById('modalInventarisTitle').textContent = 'Tambah Barang Inventaris';
    openModal('modalInventaris');
  });

  document.getElementById('formInventaris').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!state.inventaris) state.inventaris = [];
    const idVal = document.getElementById('inventarisId').value;
    const payload = {
      id: idVal ? Number(idVal) : Date.now(),
      nama: document.getElementById('inventarisNama').value.trim(),
      jumlah: Number(document.getElementById('inventarisJumlah').value),
      kondisi: document.getElementById('inventarisKondisi').value,
      lokasi: document.getElementById('inventarisLokasi').value.trim(),
      keterangan: document.getElementById('inventarisKeterangan').value.trim(),
    };
    if (idVal) {
      const idx = state.inventaris.findIndex((x) => x.id === Number(idVal));
      if (idx !== -1) state.inventaris[idx] = payload;
      showToast('Data inventaris berhasil diperbarui.');
    } else {
      state.inventaris.unshift(payload);
      showToast('Barang inventaris baru berhasil ditambahkan.');
    }
    saveState(state);
    closeModal('modalInventaris');
    renderAll();
  });

  document.getElementById('btnTambahKematian').addEventListener('click', () => {
    document.getElementById('formKematian').reset();
    document.getElementById('kematianId').value = '';
    document.getElementById('modalKematianTitle').textContent = 'Tambah Data Rukun Kematian';
    document.getElementById('kematianTanggal').value = getTodayLocalISO();
    openModal('modalKematian');
  });

  document.getElementById('formKematian').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!state.kematian) state.kematian = [];
    const idVal = document.getElementById('kematianId').value;
    const payload = {
      id: idVal ? Number(idVal) : Date.now(),
      nama: document.getElementById('kematianNama').value.trim(),
      alamat: document.getElementById('kematianAlamat').value.trim(),
      tanggal: document.getElementById('kematianTanggal').value,
      pemakaman: document.getElementById('kematianPemakaman').value.trim(),
    };
    if (idVal) {
      const idx = state.kematian.findIndex((x) => x.id === Number(idVal));
      if (idx !== -1) state.kematian[idx] = payload;
      showToast('Data rukun kematian berhasil diperbarui.');
    } else {
      state.kematian.unshift(payload);
      showToast('Data rukun kematian baru berhasil ditambahkan.');
    }
    saveState(state);
    closeModal('modalKematian');
    renderAll();
  });

  document.getElementById('btnTambahAdmin').addEventListener('click', () => {
    document.getElementById('formAdmin').reset();
    openModal('modalAdmin');
  });

  // Form Submits
  document.getElementById('formKas').addEventListener('submit', (e) => {
    e.preventDefault();
    state.kas.unshift({
      id: Date.now(),
      tanggal: document.getElementById('kasTanggal').value,
      jenis: document.getElementById('kasJenis').value,
      kategori: document.getElementById('kasKategori').value,
      nominal: Number(document.getElementById('kasNominal').value),
      keterangan: document.getElementById('kasKeterangan').value.trim(),
    });
    saveState(state);
    closeModal('modalKas');
    renderAll();
    showToast('Transaksi kas berhasil dicatat.');
  });

  document.getElementById('formPengumuman').addEventListener('submit', (e) => {
    e.preventDefault();
    const idVal = document.getElementById('pengumumanId').value;
    const payload = {
      id: idVal ? Number(idVal) : Date.now(),
      judul: document.getElementById('pengumumanJudul').value.trim(),
      kategori: document.getElementById('pengumumanKategori').value,
      tanggal: document.getElementById('pengumumanTanggal').value,
      isi: document.getElementById('pengumumanIsi').value.trim(),
      lampiran: pendingPengumumanLampiran ? pendingPengumumanLampiran.data : '',
      lampiranNama: pendingPengumumanLampiran ? pendingPengumumanLampiran.nama : '',
    };
    if (idVal) {
      const idx = state.pengumuman.findIndex((p) => p.id === Number(idVal));
      if (idx !== -1) state.pengumuman[idx] = payload;
      showToast('Pengumuman berhasil diperbarui.');
    } else {
      state.pengumuman.unshift(payload);
      showToast('Pengumuman berhasil dipublikasikan.');
    }
    saveState(state);
    closeModal('modalPengumuman');
    renderAll();
  });

  document.getElementById('formEvent').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!state.events) state.events = [];
    const idVal = document.getElementById('eventId').value;
    const payload = {
      id: idVal ? Number(idVal) : Date.now(),
      nama: document.getElementById('eventNama').value.trim(),
      tanggal: document.getElementById('eventTanggal').value,
      waktu: document.getElementById('eventWaktu').value.trim(),
      lokasi: document.getElementById('eventLokasi').value.trim(),
      keterangan: document.getElementById('eventKeterangan').value.trim(),
      lampiran: pendingEventLampiran ? pendingEventLampiran.data : '',
      lampiranNama: pendingEventLampiran ? pendingEventLampiran.nama : '',
    };
    if (idVal) {
      const idx = state.events.findIndex((ev) => ev.id === Number(idVal));
      if (idx !== -1) state.events[idx] = payload;
      showToast('Acara terdekat berhasil diperbarui.');
    } else {
      state.events.push(payload);
      showToast('Acara terdekat berhasil ditambahkan.');
    }
    saveState(state);
    closeModal('modalEvent');
    renderAll();
  });

  document.getElementById('formRonda').addEventListener('submit', (e) => {
    e.preventDefault();
    const hari = document.getElementById('rondaHari').value;
    const petugas = document.getElementById('rondaPetugas').value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const target = state.ronda.find((r) => r.hari === hari);
    if (target) {
      target.petugas = petugas;
      saveState(state);
      closeModal('modalRonda');
      renderRonda();
      showToast(`Jadwal ronda hari ${hari} diperbarui.`);
    }
  });

  document.getElementById('formSurat').addEventListener('submit', (e) => {
    e.preventDefault();
    const nextNum = String(state.surat.length + 14).padStart(3, '0');
    state.surat.unshift({
      id: Date.now(),
      nomor: `${nextNum}/RT01-RW06/XII/2026`,
      tanggal: new Date().toISOString().slice(0, 10),
      pemohon: document.getElementById('suratPemohon').value.trim(),
      nik: document.getElementById('suratNik').value.trim(),
      jenis: document.getElementById('suratJenis').value,
      alamat: document.getElementById('suratAlamat').value.trim(),
      keperluan: document.getElementById('suratKeperluan').value.trim(),
      status: 'Menunggu',
    });
    saveState(state);
    closeModal('modalSurat');
    renderAll();
    showToast('Surat baru berhasil dibuat.');
  });

  document.getElementById('formWarga').addEventListener('submit', (e) => {
    e.preventDefault();
    const idVal = document.getElementById('wargaId').value;
    const payload = {
      id: idVal ? Number(idVal) : Date.now(),
      nama: document.getElementById('wargaNama').value.trim(),
      nik: document.getElementById('wargaNik').value.trim(),
      kk: document.getElementById('wargaKk').value.trim(),
      hubungan: document.getElementById('wargaHubungan').value,
      gender: document.getElementById('wargaGender').value,
      status: document.getElementById('wargaStatus').value,
      hp: document.getElementById('wargaHp').value.trim(),
      alamat: document.getElementById('wargaAlamat').value.trim(),
    };
    if (idVal) {
      const idx = state.warga.findIndex((w) => w.id === Number(idVal));
      if (idx !== -1) state.warga[idx] = payload;
      showToast('Data warga diperbarui.');
    } else {
      state.warga.unshift(payload);
      showToast('Warga baru ditambahkan.');
    }
    saveState(state);
    closeModal('modalWarga');
    renderAll();
  });

  document.getElementById('formAdmin').addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('adminUsername').value.trim();
    const admins = getAdmins();
    if (admins.some((a) => a.username.toLowerCase() === username.toLowerCase())) {
      alert('Username sudah digunakan. Pilih username lain.');
      return;
    }
    admins.push({
      id: Date.now(),
      nama: document.getElementById('adminNama').value.trim(),
      username,
      jabatan: document.getElementById('adminJabatan').value.trim(),
      password: document.getElementById('adminPassword').value,
      isPrimary: false,
      createdAt: new Date().toISOString().slice(0, 10),
    });
    saveAdmins(admins);
    closeModal('modalAdmin');
    renderAdmins();
    showToast(`Admin baru "${username}" berhasil didaftarkan.`);
  });

  document.getElementById('btnExportWarga').addEventListener('click', () => {
    const headers = ['Nama Lengkap', 'NIK', 'No. KK', 'Hubungan Keluarga', 'Jenis Kelamin', 'Status Tinggal', 'No. HP', 'Alamat'];
    const rows = state.warga.map((w) => [w.nama, w.nik, w.kk, w.hubungan, w.gender, w.status, w.hp || '-', w.alamat]);
    downloadExcel('data-warga-rt01-rw06-tunggorono.xlsx', 'Data Warga', headers, rows);
    showToast('File Excel (.xlsx) data warga berhasil diunduh.');
  });

  document.getElementById('btnExportKas').addEventListener('click', () => {
    const headers = ['Tanggal', 'Keterangan', 'Kategori', 'Jenis', 'Nominal (Rp)'];
    const rows = [...state.kas]
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || Number(b.id) - Number(a.id))
      .map((k) => [k.tanggal, k.keterangan, k.kategori, k.jenis === 'Masuk' ? 'Pemasukan' : 'Pengeluaran', k.nominal]);
    downloadExcel('laporan-kas-rt01-rw06-tunggorono.xlsx', 'Buku Kas RT', headers, rows);
    showToast('File Excel (.xlsx) laporan kas berhasil diunduh.');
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

  renderAll();
});
