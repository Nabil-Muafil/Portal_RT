const PAGE_META = {
  dashboard: {
    title: 'Beranda',
    subtitle: 'Portal Informasi Warga RT 01 RW 06 Kelurahan Tunggorono',
  },
  warga: {
    title: 'Direktori Warga',
    subtitle: 'Daftar penduduk RT 01 RW 06 Kelurahan Tunggorono',
  },
  keuangan: {
    title: 'Transparansi Kas & Iuran',
    subtitle: 'Laporan buku kas RT dan status iuran bulanan per KK',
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
  const meta = PAGE_META[page] || PAGE_META.dashboard;
  document.getElementById('pageTitle').textContent = meta.title;
  document.getElementById('pageSubtitle').textContent = meta.subtitle;

  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('open');
  renderAll();
}

function updateBadges() {
  document.getElementById('badgeWarga').textContent = state.warga.length;
  const myIds = getMySuratIds();
  const pendingSurat = state.surat.filter((s) => myIds.includes(s.id) && s.status !== 'Selesai').length;
  document.getElementById('badgeSurat').textContent = pendingSurat;
  const openLaporan = state.laporan.filter((l) => l.status !== 'Selesai').length;
  document.getElementById('badgeLaporan').textContent = openLaporan;
}

function renderDashboard() {
  const kkList = getUniqueKKList(state);
  const { saldo } = getSaldoKas(state);
  const pendingSurat = state.surat.filter((s) => s.status !== 'Selesai').length;
  const laki = state.warga.filter((w) => w.gender === 'Laki-laki').length;
  const perempuan = state.warga.length - laki;
  const tetap = state.warga.filter((w) => w.status === 'Tetap').length;
  const kontrak = state.warga.length - tetap;

  document.getElementById('dashboardStats').innerHTML = `
    <div class="stat-card">
      <div>
        <div class="stat-label">Total Warga Terdata</div>
        <div class="stat-value">${state.warga.length} Jiwa</div>
        <div class="stat-sub">${laki} Laki-laki • ${perempuan} Perempuan</div>
      </div>
      <div class="stat-icon teal">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
      </div>
    </div>
    <div class="stat-card">
      <div>
        <div class="stat-label">Kepala Keluarga (KK)</div>
        <div class="stat-value">${kkList.length} KK</div>
        <div class="stat-sub">${tetap} Tetap • ${kontrak} Kontrak</div>
      </div>
      <div class="stat-icon blue">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
      </div>
    </div>
    <div class="stat-card">
      <div>
        <div class="stat-label">Saldo Kas RT 01</div>
        <div class="stat-value">${formatRupiah(saldo)}</div>
        <div class="stat-sub">Transparansi keuangan RT</div>
      </div>
      <div class="stat-icon green">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
      </div>
    </div>
    <div class="stat-card">
      <div>
        <div class="stat-label">Antrean Surat</div>
        <div class="stat-value">${pendingSurat} Berkas</div>
        <div class="stat-sub">Total ${state.surat.length} pengajuan surat</div>
      </div>
      <div class="stat-icon amber">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/></svg>
      </div>
    </div>
  `;

  // Pengumuman (simple: judul saja + tombol Lihat Pengumuman)
  const activePengumuman = state.pengumuman.filter((p) => isUpcomingOrToday(p.tanggal));
  document.getElementById('dashboardPengumuman').innerHTML = activePengumuman.slice(0, 3).map((p) => `
    <div class="feed-item" style="flex-direction:row; align-items:center; justify-content:space-between; gap:0.75rem;">
      <span class="feed-item-title">${escapeHtml(p.judul)}</span>
      <button class="btn btn-outline btn-sm" onclick="showDetailPengumuman(${p.id})">Lihat Pengumuman</button>
    </div>
  `).join('') || '<div class="empty-state">Belum ada pengumuman aktif.</div>';

  // Acara Terdekat (simple: judul saja + tombol Lihat Acara)
  const sortedEvents = [...(state.events || [])]
    .filter((ev) => isUpcomingOrToday(ev.tanggal))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  document.getElementById('dashboardEvents').innerHTML = sortedEvents.slice(0, 3).map((ev) => `
    <div class="feed-item" style="flex-direction:row; align-items:center; justify-content:space-between; gap:0.75rem;">
      <span class="feed-item-title">${escapeHtml(ev.nama)}</span>
      <button class="btn btn-outline btn-sm" onclick="showDetailEvent(${ev.id})">Lihat Acara</button>
    </div>
  `).join('') || '<div class="empty-state">Belum ada acara terdekat.</div>';

  // Demografi & Iuran
  const activeMonth = 'Desember 2026';
  const paidKK = (state.iuran[activeMonth] || []).length;
  const totalKK = kkList.length || 1;
  const pctIuran = Math.round((paidKK / totalKK) * 100);
  const pctLaki = state.warga.length ? Math.round((laki / state.warga.length) * 100) : 0;
  const pctTetap = state.warga.length ? Math.round((tetap / state.warga.length) * 100) : 0;

  document.getElementById('dashboardDemografi').innerHTML = `
    <div style="display:flex; flex-direction:column; gap:1.1rem;">
      <div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem; font-weight:600;">
          <span>Kepatuhan Iuran (${activeMonth})</span>
          <span>${paidKK}/${kkList.length} KK (${pctIuran}%)</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${pctIuran}%"></div></div>
      </div>
      <div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem; font-weight:600;">
          <span>Komposisi Gender (Laki-laki vs Perempuan)</span>
          <span>${pctLaki}% / ${100 - pctLaki}%</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${pctLaki}%; background:#2563eb;"></div></div>
      </div>
      <div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem; font-weight:600;">
          <span>Status Warga Tetap</span>
          <span>${tetap} dari ${state.warga.length} jiwa (${pctTetap}%)</span>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${pctTetap}%; background:#16a34a;"></div></div>
      </div>
    </div>
  `;

  // Ronda hari ini
  const hariNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const todayName = hariNames[new Date().getDay()];
  document.getElementById('rondaTodayLabel').textContent = `Jadwal Malam ${todayName} (22.00 - 04.00 WIB)`;
  const todayRonda = state.ronda.find((r) => r.hari === todayName) || state.ronda[0];
  document.getElementById('dashboardRonda').innerHTML = `
    <div class="ronda-card today">
      <div class="ronda-day">
        <span>Malam ${escapeHtml(todayRonda.hari)}</span>
        <span class="badge badge-teal">Hari Ini</span>
      </div>
      <ul class="ronda-members">
        ${todayRonda.petugas.map((p) => `<li>• ${escapeHtml(p)}</li>`).join('')}
      </ul>
    </div>
  `;
}

function renderWarga() {
  const q = document.getElementById('searchWarga').value.trim().toLowerCase();
  const statusFilter = document.getElementById('filterStatusWarga').value;
  const genderFilter = document.getElementById('filterGenderWarga').value;

  const filtered = state.warga.filter((w) => {
    if (w.hubungan !== 'Kepala Keluarga') return false;
    const matchQ = !q || [w.nama, w.alamat].some((v) => v.toLowerCase().includes(q));
    const matchStatus = !statusFilter || w.status === statusFilter;
    const matchGender = !genderFilter || w.gender === genderFilter;
    return matchQ && matchStatus && matchGender;
  });

  const tbody = document.getElementById('tbodyWarga');
  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-state">Tidak ada data kepala keluarga yang cocok.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map((w) => {
    const jumlahAnggota = state.warga.filter((a) => a.kk === w.kk).length;
    return `
      <tr style="cursor:pointer;" onclick="showAnggotaKeluarga('${escapeHtml(w.kk)}')" title="Klik untuk melihat anggota keluarga">
        <td style="font-weight:700;">${escapeHtml(w.nama)}</td>
        <td>${w.gender === 'Laki-laki' ? 'L' : 'P'}</td>
        <td>${escapeHtml(w.alamat)}</td>
        <td><span class="badge ${w.status === 'Tetap' ? 'badge-teal' : 'badge-warning'}">${escapeHtml(w.status)}</span></td>
        <td><span class="badge badge-info">${jumlahAnggota} Orang</span></td>
      </tr>
    `;
  }).join('');
}

window.showAnggotaKeluarga = function (kk) {
  const anggota = state.warga.filter((w) => w.kk === kk);
  if (!anggota.length) return;
  const kepala = anggota.find((w) => w.hubungan === 'Kepala Keluarga') || anggota[0];

  document.getElementById('modalKeluargaTitle').textContent = `Keluarga ${kepala.nama}`;
  document.getElementById('modalKeluargaBody').innerHTML = `
    <div style="margin-bottom:1rem; font-size:0.86rem; color:var(--text-muted);">
      <div><strong>No. KK:</strong> ${escapeHtml(kk)}</div>
      <div><strong>Alamat:</strong> ${escapeHtml(kepala.alamat)}</div>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Nama Lengkap</th>
            <th>NIK</th>
            <th>Hubungan</th>
            <th>L/P</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${anggota.map((a) => `
            <tr>
              <td style="font-weight:700;">${escapeHtml(a.nama)}</td>
              <td><code>${escapeHtml(a.nik)}</code></td>
              <td>${escapeHtml(getHubunganLabel(a, state.warga))}</td>
              <td>${a.gender === 'Laki-laki' ? 'L' : 'P'}</td>
              <td><span class="badge ${a.status === 'Tetap' ? 'badge-teal' : 'badge-warning'}">${escapeHtml(a.status)}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
  openModal('modalAnggotaKeluarga');
};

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
        <td style="font-weight:600;">${escapeHtml(item.kepala)}</td>
        <td>${escapeHtml(item.alamat)}</td>
        <td>${renderStatusBadge(isPaid ? 'Lunas' : 'Belum Lunas')}</td>
      </tr>
    `;
  }).join('') || '<tr><td colspan="3" class="empty-state">Belum ada data KK.</td></tr>';
}

function renderSurat() {
  const statusFilter = document.getElementById('filterStatusSurat').value;
  const myIds = getMySuratIds();
  const rows = state.surat.filter(
    (s) => myIds.includes(s.id) && (!statusFilter || s.status === statusFilter)
  );

  document.getElementById('tbodySurat').innerHTML = rows.map((s) => `
    <tr>
      <td>
        <div style="font-weight:700;">${escapeHtml(s.nomor)}</div>
        <div style="font-size:0.78rem; color:var(--text-muted);">${formatTanggal(s.tanggal)}</div>
      </td>
      <td style="font-weight:600;">${escapeHtml(s.pemohon)}</td>
      <td>${escapeHtml(s.jenis)}</td>
      <td style="max-width:260px;">${escapeHtml(s.keperluan)}</td>
      <td>${renderStatusBadge(s.status)}</td>
      <td>
        ${s.status === 'Selesai'
          ? `<button class="btn btn-outline btn-sm" onclick="previewSurat(${s.id})">Cetak</button>`
          : '<span style="font-size:0.78rem; color:var(--text-muted);">Menunggu Admin</span>'}
      </td>
    </tr>
  `).join('') || '<tr><td colspan="6" class="empty-state">Belum ada riwayat pengajuan surat dari perangkat ini.</td></tr>';
}

function renderKegiatan() {
  const activePengumuman = state.pengumuman.filter((p) => isUpcomingOrToday(p.tanggal));
  document.getElementById('listPengumuman').innerHTML = activePengumuman.map((p) => `
    <div class="feed-item">
      <div class="feed-item-header">
        <span class="feed-item-title">${escapeHtml(p.judul)}</span>
        <span class="badge badge-teal">${escapeHtml(p.kategori)}</span>
      </div>
      <div class="feed-item-meta">Jadwal: ${formatTanggal(p.tanggal)}</div>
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
        <span class="feed-item-title">${escapeHtml(ev.nama)}</span>
        <span class="badge badge-info">${formatTanggal(ev.tanggal)}</span>
      </div>
      <div class="feed-item-meta">${escapeHtml(ev.waktu)} • ${escapeHtml(ev.lokasi)}</div>
      <div style="font-size:0.9rem; color:#334155;">${escapeHtml(ev.keterangan)}</div>
      ${ev.lampiran ? `<div style="margin-top:0.5rem;"><button type="button" class="btn btn-primary btn-sm" onclick="previewEventLampiran(${ev.id})">Lihat Surat Acara</button></div>` : ''}
    </div>
  `).join('') || '<div class="empty-state">Belum ada acara terdekat.</div>';

  const hariNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const todayName = hariNames[new Date().getDay()];
  document.getElementById('gridRonda').innerHTML = state.ronda.map((r) => `
    <div class="ronda-card ${r.hari === todayName ? 'today' : ''}">
      <div class="ronda-day">
        <span>${escapeHtml(r.hari)}</span>
        ${r.hari === todayName ? '<span class="badge badge-teal">Malam Ini</span>' : ''}
      </div>
      <ul class="ronda-members">
        ${r.petugas.map((pt) => `<li>• ${escapeHtml(pt)}</li>`).join('')}
      </ul>
    </div>
  `).join('');
}

function renderLaporan() {
  document.getElementById('listLaporan').innerHTML = state.laporan.map((l) => `
    <div class="feed-item">
      <div class="feed-item-header">
        <div>
          <span class="feed-item-title">${escapeHtml(l.judul)}</span>
          <span class="badge badge-neutral" style="margin-left:0.4rem;">${escapeHtml(l.kategori)}</span>
        </div>
        ${renderStatusBadge(l.status)}
      </div>
      <div class="feed-item-meta">Pelapor: ${escapeHtml(l.pelapor)} • ${formatTanggal(l.tanggal)}</div>
      <div style="font-size:0.9rem; color:#334155;">${escapeHtml(l.isi)}</div>
      ${l.foto ? `<div style="margin-top:0.5rem;"><img src="${l.foto}" alt="Foto laporan" style="max-width:240px; max-height:180px; border-radius:8px; border:1px solid var(--border); object-fit:cover;" /></div>` : ''}
    </div>
  `).join('') || '<div class="empty-state">Belum ada laporan warga.</div>';
}

function renderPengurus() {
  document.getElementById('gridPengurus').innerHTML = state.pengurus.map((p) => {
    const initials = p.nama.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();
    return `
      <div class="pengurus-card">
        <div class="avatar-circle">${escapeHtml(initials)}</div>
        <div>
          <div style="font-size:0.78rem; font-weight:700; color:var(--primary); text-transform:uppercase;">${escapeHtml(p.jabatan)}</div>
          <div style="font-weight:700; font-size:1rem;">${escapeHtml(p.nama)}</div>
          <div style="font-size:0.82rem; color:var(--text-muted); margin-top:0.15rem;">${escapeHtml(p.tugas)}</div>
          <div style="font-size:0.82rem; font-weight:600; margin-top:0.3rem;">HP/WA: ${escapeHtml(p.hp)}</div>
        </div>
      </div>
    `;
  }).join('');

  document.getElementById('gridKontakDarurat').innerHTML = state.kontakDarurat.map((c) => `
    <div class="feed-item" style="background:var(--surface);">
      <div class="feed-item-title">${escapeHtml(c.nama)}</div>
      <div style="font-size:1.05rem; font-weight:800; color:var(--primary);">${escapeHtml(c.nomor)}</div>
      <div class="feed-item-meta">${escapeHtml(c.ket)}</div>
    </div>
  `).join('');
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

function renderAll() {
  state = loadState();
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
}

window.showDetailPengumuman = function (id) {
  const p = state.pengumuman.find((item) => item.id === id);
  if (!p) return;
  document.getElementById('modalDetailTitle').textContent = 'Detail Pengumuman';
  document.getElementById('modalDetailBody').innerHTML = `
    <div style="display:flex; flex-direction:column; gap:0.75rem;">
      <div>
        <span class="badge badge-teal">${escapeHtml(p.kategori)}</span>
        <span style="font-size:0.82rem; color:var(--text-muted); margin-left:0.5rem;">${formatTanggal(p.tanggal)}</span>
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

document.addEventListener('DOMContentLoaded', () => {
  const session = getSession();
  const linkAdmin = document.getElementById('linkPanelAdmin');
  if (session) {
    linkAdmin.href = 'admin.html';
    linkAdmin.querySelector('span').textContent = 'Panel Admin (Aktif)';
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
  document.getElementById('filterJenisKas').addEventListener('change', renderKeuangan);
  document.getElementById('selectBulanIuran').addEventListener('change', renderIuranChecklist);
  document.getElementById('filterStatusSurat').addEventListener('change', renderSurat);

  document.getElementById('btnTambahSurat').addEventListener('click', () => {
    document.getElementById('formSurat').reset();
    openModal('modalSurat');
  });

  document.getElementById('btnTambahLaporan').addEventListener('click', () => {
    document.getElementById('formLaporan').reset();
    document.getElementById('laporanFotoPreview').style.display = 'none';
    document.getElementById('laporanFotoImg').src = '';
    openModal('modalLaporan');
  });

  let pendingLaporanFoto = '';
  async function handleLaporanFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const result = await compressMediaFile(file);
      pendingLaporanFoto = result.dataUrl;
      document.getElementById('laporanFotoImg').src = pendingLaporanFoto;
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

  document.getElementById('formSurat').addEventListener('submit', (e) => {
    e.preventDefault();
    const newId = Date.now();
    const nextNum = String(state.surat.length + 14).padStart(3, '0');
    state.surat.unshift({
      id: newId,
      nomor: `${nextNum}/RT01-RW06/XII/2026`,
      tanggal: new Date().toISOString().slice(0, 10),
      pemohon: document.getElementById('suratPemohon').value.trim(),
      nik: document.getElementById('suratNik').value.trim(),
      jenis: document.getElementById('suratJenis').value,
      alamat: document.getElementById('suratAlamat').value.trim(),
      keperluan: document.getElementById('suratKeperluan').value.trim(),
      status: 'Menunggu',
    });
    addMySuratId(newId);
    saveState(state);
    closeModal('modalSurat');
    renderAll();
    showToast('Pengajuan surat berhasil dikirim ke Admin RT.');
  });

  document.getElementById('formLaporan').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!pendingLaporanFoto) {
      alert('Foto bukti wajib diunggah.');
      return;
    }
    state.laporan.unshift({
      id: Date.now(),
      tanggal: new Date().toISOString().slice(0, 10),
      pelapor: document.getElementById('laporanPelapor').value.trim(),
      kategori: document.getElementById('laporanKategori').value,
      judul: document.getElementById('laporanJudul').value.trim(),
      isi: document.getElementById('laporanIsi').value.trim(),
      foto: pendingLaporanFoto,
      status: 'Baru',
    });
    pendingLaporanFoto = '';
    saveState(state);
    closeModal('modalLaporan');
    renderAll();
    showToast('Laporan warga berhasil dikirim.');
  });

  renderAll();
});
