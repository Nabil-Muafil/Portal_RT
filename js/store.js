const SESSION_KEY = 'rt01_rw06_session_v1';
const MY_SURAT_KEY = 'rt01_rw06_my_surat_history_v1';
const DELETED_SURAT_KEY = 'rt01_rw06_deleted_surat_v1';
const MY_LAPORAN_KEY = 'rt01_rw06_my_laporan_ids_v1';
const IURAN_NOMINAL = 30000;

const BULAN_LIST = [
  'Januari 2026', 'Februari 2026', 'Maret 2026', 'April 2026',
  'Mei 2026', 'Juni 2026', 'Juli 2026', 'Agustus 2026',
  'September 2026', 'Oktober 2026', 'November 2026', 'Desember 2026',
];

const RONDA_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function getRondaWithPlaceholders(rondaList) {
  return RONDA_DAYS.map((hari) => {
    const found = (rondaList || []).find((r) => r.hari === hari);
    return found || { id: null, hari, petugas: [] };
  });
}

function getEmptyState() {
  return {
    iuranNominal: IURAN_NOMINAL,
    suratNextNumber: 1,
    warga: [],
    pendaftaranWarga: [],
    kas: [],
    iuran: {},
    surat: [],
    pengumuman: [],
    events: [],
    laporan: [],
    laporanPesan: [],
    ronda: [],
    pengurus: [],
    kontakDarurat: [],
    inventaris: [],
    kematian: [],
    faq: [],
    polling: [],
    pollingSuara: [],
    pemiluPeriode: [],
    pemiluKandidat: [],
    pemiluToken: [],
    admins: [],
    statistikWarga: {
      total_warga: 0,
      total_kk: 0,
      laki: 0,
      perempuan: 0,
      tetap: 0,
      kontrak: 0,
    },
    direktoriWarga: [],
  };
}

/* --- MAPPING SNAKE_CASE SUPABASE <-> CAMELCASE FRONTEND --- */
function mapWargaFromDb(r) {
  return {
    id: r.id,
    nama: r.nama || '',
    nik: r.nik || '',
    kk: r.kk || '',
    hubungan: r.hubungan || 'Lainnya',
    gender: r.gender || 'Laki-laki',
    status: r.status || 'Tetap',
    hp: r.hp || '',
    alamat: r.alamat || '',
    tgl_lahir: r.tgl_lahir || '',
  };
}

function mapWargaToDb(w) {
  return {
    nama: w.nama,
    nik: w.nik,
    kk: w.kk,
    hubungan: w.hubungan,
    gender: w.gender,
    status: w.status,
    hp: w.hp || '',
    alamat: w.alamat,
    tgl_lahir: w.tgl_lahir || null,
  };
}

function hitungUmur(tglLahir) {
  if (!tglLahir) return null;
  const parts = String(tglLahir).split('-');
  if (parts.length !== 3) return null;
  const birth = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  if (birth > today) return null;
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

function mapPengumumanFromDb(r) {
  return {
    id: r.id,
    judul: r.judul || '',
    kategori: r.kategori || 'Umum',
    tanggal: r.tanggal || '',
    isi: r.isi || '',
    lampiran: r.lampiran_url || '',
    lampiranNama: r.lampiran_nama || '',
    createdAt: r.created_at || '',
  };
}

function mapPengumumanToDb(p) {
  return {
    judul: p.judul,
    kategori: p.kategori,
    tanggal: p.tanggal,
    isi: p.isi,
    lampiran_url: p.lampiran || '',
    lampiran_nama: p.lampiranNama || '',
  };
}

function mapEventFromDb(r) {
  return {
    id: r.id,
    nama: r.nama || '',
    tanggal: r.tanggal || '',
    waktu: r.waktu || '',
    lokasi: r.lokasi || '',
    keterangan: r.keterangan || '',
    lampiran: r.lampiran_url || '',
    lampiranNama: r.lampiran_nama || '',
    selesai: Boolean(r.selesai),
    createdAt: r.created_at || '',
  };
}

function mapEventToDb(ev) {
  return {
    nama: ev.nama,
    tanggal: ev.tanggal,
    waktu: ev.waktu,
    lokasi: ev.lokasi,
    keterangan: ev.keterangan,
    lampiran_url: ev.lampiran || '',
    lampiran_nama: ev.lampiranNama || '',
    selesai: Boolean(ev.selesai),
  };
}

function mapLaporanFromDb(r) {
  return {
    id: r.id,
    tanggal: r.tanggal || '',
    pelapor: r.pelapor || '',
    kategori: r.kategori || 'Umum',
    judul: r.judul || '',
    isi: r.isi || '',
    foto: r.foto_url || '',
    status: r.status || 'Baru',
    tanggapan: r.tanggapan || '',
    tanggapanAt: r.tanggapan_at || '',
    createdAt: r.created_at || '',
  };
}

function mapLaporanPesanFromDb(r) {
  return {
    id: r.id,
    laporanId: r.laporan_id,
    pengirimRole: r.pengirim_role || 'warga',
    pengirimNama: r.pengirim_nama || '',
    isi: r.isi || '',
    fotoUrl: r.foto_url || '',
    createdAt: r.created_at || '',
  };
}

function mapRondaFromDb(r) {
  let petugas = [];
  if (Array.isArray(r.petugas)) {
    petugas = r.petugas;
  } else if (typeof r.petugas === 'string' && r.petugas.trim()) {
    petugas = r.petugas.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return {
    id: r.id,
    hari: r.hari || '',
    petugas,
  };
}

function mapIuranFromRows(rows) {
  const grouped = {};
  (rows || []).forEach((row) => {
    const bulan = row.bulan;
    const kk = row.no_kk;
    if (!bulan || !kk) return;
    if (!grouped[bulan]) grouped[bulan] = [];
    if (!grouped[bulan].includes(kk)) grouped[bulan].push(kk);
  });
  return grouped;
}

function mapFaqFromDb(r) {
  return {
    id: r.id,
    kategori: r.kategori || 'Umum',
    pertanyaan: r.pertanyaan || '',
    jawaban: r.jawaban || '',
    urutan: Number(r.urutan || 0),
    aktif: r.aktif !== false,
    createdAt: r.created_at ? String(r.created_at).slice(0, 10) : '',
  };
}

function mapFaqToDb(f) {
  return {
    kategori: f.kategori || 'Umum',
    pertanyaan: f.pertanyaan || '',
    jawaban: f.jawaban || '',
    urutan: Number(f.urutan || 0),
    aktif: f.aktif !== false,
  };
}

function mapAdminFromDb(r) {
  return {
    id: r.id,
    nama: r.nama || '',
    username: r.username || '',
    jabatan: r.jabatan || 'Pengurus RT',
    isPrimary: Boolean(r.is_primary),
    createdAt: r.created_at ? String(r.created_at).slice(0, 10) : '',
  };
}

async function safeQuery(promiseFactory, fallback = []) {
  try {
    const { data, error } = await promiseFactory();
    if (error) {
      console.warn('Supabase query warning:', error.message || error);
      return fallback;
    }
    return data ?? fallback;
  } catch (err) {
    console.warn('Supabase query error:', err);
    return fallback;
  }
}

async function fetchPublicState() {
  const next = getEmptyState();
  if (typeof sb === 'undefined') return next;

  // Trigger otomatis pengumuman & acara H-24 jam sebelum mulai pemilu
  await safeQuery(() => sb.rpc('cek_dan_publish_pemilu_h24'), null);

  const [
    pengaturanRows,
    kasRows,
    iuranRows,
    pengumumanRows,
    eventRows,
    laporanRows,
    laporanPesanRows,
    rondaRows,
    pengurusRows,
    kontakRows,
    inventarisRows,
    kematianRows,
    faqRows,
    pollingRows,
    pollingSuaraRows,
    pemiluPeriodeRows,
    pemiluKandidatRows,
    statistikWargaRes,
    direktoriWargaRows,
  ] = await Promise.all([
    safeQuery(() => sb.from('pengaturan').select('*').in('key', ['iuran_nominal', 'surat_next_number']), []),
    safeQuery(() => sb.from('kas').select('*').order('tanggal', { ascending: false }).order('id', { ascending: false }), []),
    safeQuery(() => sb.from('iuran').select('*'), []),
    safeQuery(() => sb.from('pengumuman').select('*').order('tanggal', { ascending: false }), []),
    safeQuery(() => sb.from('events').select('*').order('tanggal', { ascending: true }), []),
    safeQuery(() => sb.from('laporan').select('*').order('tanggal', { ascending: false }).order('id', { ascending: false }), []),
    safeQuery(() => sb.from('laporan_pesan').select('*').order('created_at', { ascending: true }).order('id', { ascending: true }), []),
    safeQuery(() => sb.from('ronda').select('*').order('id', { ascending: true }), []),
    safeQuery(() => sb.from('pengurus').select('*').order('id', { ascending: true }), []),
    safeQuery(() => sb.from('kontak_darurat').select('*').order('id', { ascending: true }), []),
    safeQuery(() => sb.from('inventaris').select('*').order('id', { ascending: false }), []),
    safeQuery(() => sb.from('kematian').select('*').order('tanggal', { ascending: false }), []),
    safeQuery(() => sb.from('faq').select('*').eq('aktif', true).order('urutan', { ascending: true }).order('id', { ascending: true }), []),
    safeQuery(() => sb.from('polling').select('*').order('created_at', { ascending: false }).order('id', { ascending: false }), []),
    safeQuery(() => sb.from('polling_suara').select('*').order('created_at', { ascending: true }).order('id', { ascending: true }), []),
    safeQuery(() => sb.from('pemilu_periode').select('*').eq('is_aktif', true).order('id', { ascending: false }), []),
    safeQuery(() => sb.from('pemilu_kandidat').select('*').order('nomor_urut', { ascending: true }), []),
    safeQuery(() => sb.rpc('get_statistik_warga'), null),
    safeQuery(() => sb.rpc('get_direktori_warga'), []),
  ]);

  (pengaturanRows || []).forEach((row) => {
    if (row.key === 'iuran_nominal' && row.value) {
      next.iuranNominal = Number(row.value) || IURAN_NOMINAL;
    }
    if (row.key === 'surat_next_number' && row.value) {
      next.suratNextNumber = Number(row.value) || 1;
    }
  });
  next.kas = kasRows;
  next.iuran = mapIuranFromRows(iuranRows);
  next.pengumuman = pengumumanRows.map(mapPengumumanFromDb);
  next.events = eventRows.map(mapEventFromDb);
  next.laporan = laporanRows.map(mapLaporanFromDb);
  next.laporanPesan = (laporanPesanRows || []).map(mapLaporanPesanFromDb);
  next.ronda = rondaRows.map(mapRondaFromDb);
  next.pengurus = pengurusRows;
  next.kontakDarurat = kontakRows;
  next.inventaris = inventarisRows;
  next.kematian = kematianRows;
  next.faq = (faqRows || []).map(mapFaqFromDb);
  next.polling = pollingRows || [];
  next.pollingSuara = pollingSuaraRows || [];
  next.pemiluPeriode = pemiluPeriodeRows || [];
  next.pemiluKandidat = pemiluKandidatRows || [];
  if (statistikWargaRes && typeof statistikWargaRes === 'object') {
    next.statistikWarga = {
      total_warga: Number(statistikWargaRes.total_warga || 0),
      total_kk: Number(statistikWargaRes.total_kk || 0),
      laki: Number(statistikWargaRes.laki || 0),
      perempuan: Number(statistikWargaRes.perempuan || 0),
      tetap: Number(statistikWargaRes.tetap || 0),
      kontrak: Number(statistikWargaRes.kontrak || 0),
    };
  }
  next.direktoriWarga = Array.isArray(direktoriWargaRows) ? direktoriWargaRows : [];

  return next;
}

async function fetchAdminState() {
  const next = getEmptyState();
  if (typeof sb === 'undefined') return next;

  await safeQuery(() => sb.rpc('cek_dan_publish_pemilu_h24'), null);

  const [
    pengaturanRows,
    wargaRows,
    kasRows,
    iuranRows,
    suratRows,
    pengumumanRows,
    eventRows,
    laporanRows,
    laporanPesanRows,
    rondaRows,
    pengurusRows,
    kontakRows,
    inventarisRows,
    kematianRows,
    faqRows,
    pollingRows,
    pollingSuaraRows,
    pemiluPeriodeRows,
    pemiluKandidatRows,
    pemiluTokenRows,
    adminRows,
    pendaftaranWargaRows,
  ] = await Promise.all([
    safeQuery(() => sb.from('pengaturan').select('*').in('key', ['iuran_nominal', 'surat_next_number']), []),
    safeQuery(() => sb.from('warga').select('*').order('id', { ascending: false }), []),
    safeQuery(() => sb.from('kas').select('*').order('tanggal', { ascending: false }).order('id', { ascending: false }), []),
    safeQuery(() => sb.from('iuran').select('*'), []),
    safeQuery(() => sb.from('surat').select('*').order('tanggal', { ascending: false }).order('id', { ascending: false }), []),
    safeQuery(() => sb.from('pengumuman').select('*').order('tanggal', { ascending: false }), []),
    safeQuery(() => sb.from('events').select('*').order('tanggal', { ascending: true }), []),
    safeQuery(() => sb.from('laporan').select('*').order('tanggal', { ascending: false }).order('id', { ascending: false }), []),
    safeQuery(() => sb.from('laporan_pesan').select('*').order('created_at', { ascending: true }).order('id', { ascending: true }), []),
    safeQuery(() => sb.from('ronda').select('*').order('id', { ascending: true }), []),
    safeQuery(() => sb.from('pengurus').select('*').order('id', { ascending: true }), []),
    safeQuery(() => sb.from('kontak_darurat').select('*').order('id', { ascending: true }), []),
    safeQuery(() => sb.from('inventaris').select('*').order('id', { ascending: false }), []),
    safeQuery(() => sb.from('kematian').select('*').order('tanggal', { ascending: false }), []),
    safeQuery(() => sb.from('faq').select('*').order('urutan', { ascending: true }).order('id', { ascending: true }), []),
    safeQuery(() => sb.from('polling').select('*').order('created_at', { ascending: false }).order('id', { ascending: false }), []),
    safeQuery(() => sb.from('polling_suara').select('*').order('created_at', { ascending: true }).order('id', { ascending: true }), []),
    safeQuery(() => sb.from('pemilu_periode').select('*').order('id', { ascending: false }), []),
    safeQuery(() => sb.from('pemilu_kandidat').select('*').order('nomor_urut', { ascending: true }), []),
    safeQuery(() => sb.from('pemilu_token').select('*').order('id', { ascending: false }), []),
    safeQuery(() => sb.from('admin_profiles').select('*').order('id', { ascending: true }), []),
    safeQuery(() => sb.from('pendaftaran_warga').select('*').order('created_at', { ascending: false }).order('id', { ascending: false }), []),
  ]);

  (pengaturanRows || []).forEach((row) => {
    if (row.key === 'iuran_nominal' && row.value) {
      next.iuranNominal = Number(row.value) || IURAN_NOMINAL;
    }
    if (row.key === 'surat_next_number' && row.value) {
      next.suratNextNumber = Number(row.value) || 1;
    }
  });
  next.warga = wargaRows.map(mapWargaFromDb);
  next.pendaftaranWarga = pendaftaranWargaRows || [];
  next.kas = kasRows;
  next.iuran = mapIuranFromRows(iuranRows);
  next.surat = suratRows;
  next.pengumuman = pengumumanRows.map(mapPengumumanFromDb);
  next.events = eventRows.map(mapEventFromDb);
  next.laporan = laporanRows.map(mapLaporanFromDb);
  next.laporanPesan = (laporanPesanRows || []).map(mapLaporanPesanFromDb);
  next.ronda = rondaRows.map(mapRondaFromDb);
  next.pengurus = pengurusRows;
  next.kontakDarurat = kontakRows;
  next.inventaris = inventarisRows;
  next.kematian = kematianRows;
  next.faq = (faqRows || []).map(mapFaqFromDb);
  next.polling = pollingRows || [];
  next.pollingSuara = pollingSuaraRows || [];
  next.pemiluPeriode = pemiluPeriodeRows || [];
  next.pemiluKandidat = pemiluKandidatRows || [];
  next.pemiluToken = pemiluTokenRows || [];
  next.admins = adminRows.map(mapAdminFromDb);

  return next;
}

/* --- SESSION & LOCAL SURAT HISTORY --- */
function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function setSession(admin) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({
    id: admin.id,
    username: admin.username,
    nama: admin.nama,
    jabatan: admin.jabatan,
    loginAt: new Date().toISOString(),
  }));
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

function getMySuratHistory() {
  try {
    const raw = localStorage.getItem(MY_SURAT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveMySuratHistoryItem(suratItem) {
  const list = getMySuratHistory();
  list.unshift(suratItem);
  localStorage.setItem(MY_SURAT_KEY, JSON.stringify(list));
}

function syncMySuratHistoryFromRows(remoteRows) {
  if (!Array.isArray(remoteRows) || remoteRows.length === 0) return;
  const list = getMySuratHistory();
  let changed = false;
  const updated = list.map((localItem) => {
    const match = remoteRows.find(
      (r) =>
        (r.id && localItem.id && r.id === localItem.id) ||
        (r.nomor === localItem.nomor && r.nik === localItem.nik)
    );
    if (match && (match.status !== localItem.status || match.id !== localItem.id)) {
      changed = true;
      return { ...localItem, id: match.id || localItem.id, status: match.status };
    }
    return localItem;
  });
  if (changed) {
    localStorage.setItem(MY_SURAT_KEY, JSON.stringify(updated));
  }
}

function getMyLaporanIds() {
  try {
    const raw = localStorage.getItem(MY_LAPORAN_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map((id) => Number(id)).filter((n) => !Number.isNaN(n)) : [];
  } catch (e) {
    return [];
  }
}

function saveMyLaporanId(id) {
  const numId = Number(id);
  if (!numId || Number.isNaN(numId)) return;
  const list = getMyLaporanIds();
  if (!list.includes(numId)) {
    list.unshift(numId);
    localStorage.setItem(MY_LAPORAN_KEY, JSON.stringify(list));
  }
}

function isMyLaporan(id) {
  return getMyLaporanIds().includes(Number(id));
}

function formatChatTanggalSingkat(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
  }).format(d);
}

function formatChatWaktu(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

function getLaporanMessages(stateObj, laporanItem) {
  if (!laporanItem) return [];
  const rows = (stateObj?.laporanPesan || [])
    .filter((m) => Number(m.laporanId) === Number(laporanItem.id))
    .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0) || Number(a.id || 0) - Number(b.id || 0));

  if (rows.length > 0) return rows;

  // Fallback untuk data lama yang hanya punya kolom tanggapan
  if (laporanItem.tanggapan && String(laporanItem.tanggapan).trim()) {
    return [{
      id: `legacy-${laporanItem.id}`,
      laporanId: laporanItem.id,
      pengirimRole: 'admin',
      pengirimNama: 'Pengurus RT',
      isi: laporanItem.tanggapan,
      fotoUrl: '',
      createdAt: laporanItem.tanggapanAt || laporanItem.tanggal || '',
    }];
  }
  return [];
}

function renderLaporanStatusDotBadge(status) {
  const normalized = status === 'Ditindaklanjuti' ? 'Diproses' : (status || 'Baru');
  let cls = 'badge-warning';
  if (normalized === 'Selesai') cls = 'badge-success';
  else if (normalized === 'Diproses') cls = 'badge-info';
  return `<span class="badge ${cls} badge-status-dot"><span class="status-dot"></span>${escapeHtml(normalized)}</span>`;
}

function buildLaporanCardHtml(stateObj, l, { isAdmin = false } = {}) {
  const msgs = getLaporanMessages(stateObj, l);
  const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : null;
  const normalizedStatus = l.status === 'Ditindaklanjuti' ? 'Diproses' : (l.status || 'Baru');

  let previewHtml = '';
  if (lastMsg) {
    const labelPengirim = lastMsg.pengirimRole === 'admin'
      ? `Balasan ${lastMsg.pengirimNama || 'Pengurus RT'}`
      : `Pesan ${lastMsg.pengirimNama || l.pelapor || 'Warga'}`;
    const tgl = formatChatTanggalSingkat(lastMsg.createdAt);
    const previewText = lastMsg.isi
      ? escapeHtml(lastMsg.isi)
      : (lastMsg.fotoUrl ? '<em>Mengirim foto detail</em>' : '');
    previewHtml = `
      <div class="aduan-reply-preview">
        <div class="aduan-reply-meta">${escapeHtml(labelPengirim)}${tgl ? `, ${escapeHtml(tgl)}` : ''}</div>
        <div class="aduan-reply-text">${previewText}</div>
      </div>
    `;
  } else {
    previewHtml = `
      <div class="aduan-reply-preview aduan-reply-preview--empty">
        <div class="aduan-reply-text">Belum ada balasan di percakapan ini.</div>
      </div>
    `;
  }

  const adminControls = isAdmin ? `
    <div class="aduan-admin-controls">
      <select class="select-control aduan-status-select" onchange="updateStatusLaporan(${l.id}, this.value)">
        <option value="Baru" ${normalizedStatus === 'Baru' ? 'selected' : ''}>Baru</option>
        <option value="Diproses" ${normalizedStatus === 'Diproses' ? 'selected' : ''}>Diproses</option>
        <option value="Selesai" ${normalizedStatus === 'Selesai' ? 'selected' : ''}>Selesai</option>
      </select>
      <button type="button" class="btn btn-danger-outline btn-sm" onclick="deleteLaporan(${l.id})">Hapus</button>
    </div>
  ` : '';

  const myTag = (!isAdmin && isMyLaporan(l.id))
    ? ' <span class="badge badge-teal" style="margin-left:0.25rem;">Aduan Anda</span>'
    : '';

  return `
    <div class="aduan-card">
      <div class="aduan-card-top">
        <div class="aduan-card-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
        </div>
        <div class="aduan-card-heading">
          <div class="aduan-card-title">${escapeHtml(l.judul)}${myTag}</div>
          <div class="aduan-card-meta">${escapeHtml(l.kategori)} • ${formatChatTanggalSingkat(l.tanggal)}${l.createdAt ? `, ${formatJam24(l.createdAt)} WIB` : ''} • Pelapor: ${escapeHtml(l.pelapor)}</div>
        </div>
        <div class="aduan-card-badge">
          ${renderLaporanStatusDotBadge(l.status)}
        </div>
      </div>
      ${previewHtml}
      <div class="aduan-card-actions">
        <button type="button" class="btn aduan-open-btn" onclick="openChatLaporan(${l.id})">
          Buka percakapan${msgs.length > 0 ? ` (${msgs.length})` : ''}
        </button>
        ${adminControls}
      </div>
    </div>
  `;
}

function buildLaporanGroupedHtml(stateObj, { isAdmin = false } = {}) {
  const all = stateObj?.laporan || [];
  if (!all.length) {
    return '<div class="empty-state">Belum ada laporan atau aduan warga.</div>';
  }
  const berjalan = all.filter((l) => l.status !== 'Selesai');
  const selesai = all.filter((l) => l.status === 'Selesai');

  const parts = [];
  if (berjalan.length > 0) {
    parts.push(`
      <div class="aduan-group">
        <div class="aduan-group-label">BERJALAN</div>
        <div class="aduan-list">
          ${berjalan.map((l) => buildLaporanCardHtml(stateObj, l, { isAdmin })).join('')}
        </div>
      </div>
    `);
  }
  if (selesai.length > 0) {
    parts.push(`
      <div class="aduan-group">
        <div class="aduan-group-label">SELESAI</div>
        <div class="aduan-list">
          ${selesai.map((l) => buildLaporanCardHtml(stateObj, l, { isAdmin })).join('')}
        </div>
      </div>
    `);
  }
  return parts.join('');
}

const ARCHIVE_TTL_MS = 24 * 60 * 60 * 1000; // 24 jam

function getDeletedSurat() {
  try {
    const raw = localStorage.getItem(DELETED_SURAT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    const valid = parsed.filter((item) => {
      if (!item.deletedAt) return true;
      const deletedTime = new Date(item.deletedAt).getTime();
      return Number.isNaN(deletedTime) || now - deletedTime < ARCHIVE_TTL_MS;
    });
    if (valid.length !== parsed.length) {
      localStorage.setItem(DELETED_SURAT_KEY, JSON.stringify(valid));
    }
    return valid;
  } catch (e) {
    return [];
  }
}

function addDeletedSurat(suratItem) {
  const list = getDeletedSurat().filter((x) => x.id !== suratItem.id);
  list.unshift({
    ...suratItem,
    deletedAt: new Date().toISOString(),
  });
  localStorage.setItem(DELETED_SURAT_KEY, JSON.stringify(list));
}

function removeDeletedSurat(id) {
  const list = getDeletedSurat().filter((x) => x.id !== id);
  localStorage.setItem(DELETED_SURAT_KEY, JSON.stringify(list));
}

/* --- UTILITIES --- */
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function maskLeadingDigits(str, visibleTail = 4) {
  const s = String(str ?? '').trim();
  if (!s) return '-';
  if (s.length <= visibleTail) return s;
  return '•'.repeat(s.length - visibleTail) + s.slice(-visibleTail);
}

function toWhatsAppUrl(phone) {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('08')) return `https://wa.me/62${digits.slice(1)}`;
  if (digits.startsWith('628')) return `https://wa.me/${digits}`;
  return '';
}

function enforceNumericInputs(ids) {
  (ids || []).forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.setAttribute('inputmode', 'numeric');
    el.addEventListener('input', () => {
      const cleaned = el.value.replace(/\D/g, '');
      if (el.value !== cleaned) el.value = cleaned;
    });
  });
}

function initIndonesianDatePickers() {
  if (typeof window === 'undefined' || typeof window.flatpickr !== 'function') return;
  const inputs = document.querySelectorAll('input[type="date"]');
  if (!inputs.length) return;
  const nativeValueDesc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');

  inputs.forEach((el) => {
    if (el._flatpickr) return;
    const fp = window.flatpickr(el, {
      altInput: true,
      altFormat: 'd/m/Y',
      dateFormat: 'Y-m-d',
      allowInput: true,
      disableMobile: true,
      locale: (window.flatpickr.l10ns && window.flatpickr.l10ns.id) ? window.flatpickr.l10ns.id : 'default',
      altInputClass: el.className,
      onReady: (_, __, inst) => {
        if (inst.altInput) {
          inst.altInput.placeholder = 'dd/mm/yyyy';
          inst.altInput.style.minWidth = '0';
          inst.altInput.style.width = '100%';
          if (el.id) inst.altInput.setAttribute('aria-label', el.id);
        }
      },
    });

    // Sinkronkan saat kode lain mengubah el.value = 'YYYY-MM-DD' atau ''
    if (nativeValueDesc && nativeValueDesc.get && nativeValueDesc.set) {
      let syncing = false;
      Object.defineProperty(el, 'value', {
        configurable: true,
        get() {
          return nativeValueDesc.get.call(this);
        },
        set(val) {
          nativeValueDesc.set.call(this, val);
          if (syncing) return;
          syncing = true;
          try {
            if (val) fp.setDate(val, false, 'Y-m-d');
            else fp.clear(false);
          } catch (e) {}
          syncing = false;
        },
      });
    }

    const parentForm = el.closest('form');
    if (parentForm && !parentForm._fpResetHooked) {
      parentForm._fpResetHooked = true;
      parentForm.addEventListener('reset', () => {
        setTimeout(() => {
          parentForm.querySelectorAll('input[type="date"]').forEach((di) => {
            if (di._flatpickr && !di.value) di._flatpickr.clear(false);
          });
        }, 0);
      });
    }
  });
}

document.addEventListener('DOMContentLoaded', initIndonesianDatePickers);

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('Service worker gagal didaftarkan:', err);
    });
  });
}

function isRunningAsPwa() {
  return (
    (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    (typeof window !== 'undefined' && window.navigator && window.navigator.standalone === true)
  );
}

let deferredInstallPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const btn = document.getElementById('btnInstallPwa');
  if (btn && !isRunningAsPwa()) btn.style.display = 'inline-flex';
});

function hidePwaFooterActions() {
  const actionsEl = document.getElementById('pwaFooterActions');
  if (actionsEl) actionsEl.style.display = 'none';
  const btn = document.getElementById('btnInstallPwa');
  if (btn) btn.style.display = 'none';
}

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  hidePwaFooterActions();
});

document.addEventListener('DOMContentLoaded', () => {
  const btnInstall = document.getElementById('btnInstallPwa');
  if (isRunningAsPwa()) {
    hidePwaFooterActions();
    return;
  }
  if (!btnInstall) return;
  btnInstall.addEventListener('click', async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (choice && choice.outcome === 'accepted') {
        hidePwaFooterActions();
      }
      return;
    }
    window.location.href = 'panduan.html';
  });
});

function formatRupiah(num) {
  return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
}

function formatNomorSurat(seqNum) {
  const numStr = String(Math.max(1, Number(seqNum) || 1)).padStart(3, '0');
  const now = new Date();
  const romanMonths = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const roman = romanMonths[now.getMonth()] || 'XII';
  return `${numStr}/RT01-RW06/${roman}/${now.getFullYear()}`;
}

async function allocateNextSuratNomor(fallbackSeq = 1) {
  let currentSeq = Number(fallbackSeq) || 1;
  try {
    const { data } = await sb
      .from('pengaturan')
      .select('value')
      .eq('key', 'surat_next_number')
      .maybeSingle();
    if (data && data.value) {
      currentSeq = Number(data.value) || currentSeq;
    }
    await sb
      .from('pengaturan')
      .upsert({ key: 'surat_next_number', value: String(currentSeq + 1) }, { onConflict: 'key' });
  } catch (err) {
    console.warn('Gagal memperbarui nomor urut surat:', err);
  }
  return { nomor: formatNomorSurat(currentSeq), nextSeq: currentSeq + 1 };
}

function formatTanggal(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatJam24(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).replace('.', ':');
}

function formatTanggalDenganJam(tanggalIso, createdAtIso) {
  const tgl = formatTanggal(tanggalIso);
  const jam = formatJam24(createdAtIso);
  return jam ? `${tgl}, ${jam} WIB` : tgl;
}

function formatTanggalPanjang(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function getTodayLocalISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isUpcomingOrToday(dateStr) {
  if (!dateStr) return false;
  const normalized = String(dateStr).trim().slice(0, 10);
  return normalized >= getTodayLocalISO();
}

function isEventTimePassedToday(ev) {
  if (!ev || !ev.tanggal || !ev.waktu) return false;
  const eventDate = String(ev.tanggal).trim().slice(0, 10);
  if (eventDate !== getTodayLocalISO()) return false;

  // Cari format jam seperti 10.00 atau 10:00 (ambil jam terakhir sebagai waktu selesai)
  const matches = String(ev.waktu).match(/(\d{1,2})[:.](\d{2})/g);
  if (!matches || matches.length === 0) return false;

  const lastTime = matches[matches.length - 1];
  const [hh, mm] = lastTime.split(/[:.]/).map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return false;

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const endMinutes = hh * 60 + mm;
  return nowMinutes > endMinutes;
}

function isEventArchived(ev) {
  if (!ev) return false;
  return Boolean(ev.selesai) || !isUpcomingOrToday(ev.tanggal) || isEventTimePassedToday(ev);
}

function isPengumumanArchived(p) {
  if (!p) return false;
  const createdMs = p.createdAt ? new Date(p.createdAt).getTime() : NaN;
  if (!Number.isNaN(createdMs)) {
    return (Date.now() - createdMs) >= 24 * 60 * 60 * 1000;
  }
  return !isUpcomingOrToday(p.tanggal);
}

function isEventOngoing(ev) {
  if (!ev || ev.selesai || !ev.tanggal || !ev.waktu) return false;
  const eventDate = String(ev.tanggal).trim().slice(0, 10);
  if (eventDate !== getTodayLocalISO()) return false;

  const matches = String(ev.waktu).match(/(\d{1,2})[:.](\d{2})/g);
  if (!matches || matches.length === 0) return false;

  const [sh, sm] = matches[0].split(/[:.]/).map(Number);
  if (Number.isNaN(sh) || Number.isNaN(sm)) return false;

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const startMinutes = sh * 60 + sm;

  if (nowMinutes < startMinutes) return false;

  if (matches.length >= 2) {
    const [eh, em] = matches[matches.length - 1].split(/[:.]/).map(Number);
    if (!Number.isNaN(eh) && !Number.isNaN(em)) {
      const endMinutes = eh * 60 + em;
      if (nowMinutes > endMinutes) return false;
    }
  }
  return true;
}

function showToast(msg) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

function showUndoToast(msg, onUndo) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';

  const text = document.createElement('span');
  text.textContent = msg;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'toast-undo-btn';
  btn.textContent = 'Undo (5d)';

  let undone = false;
  const timer = setTimeout(() => {
    if (!undone) el.remove();
  }, 5000);

  btn.addEventListener('click', () => {
    if (undone) return;
    undone = true;
    clearTimeout(timer);
    el.remove();
    onUndo();
  });

  el.appendChild(text);
  el.appendChild(btn);
  container.appendChild(el);
}

function downloadExcel(filename, sheetName, headers, rows) {
  if (!rows || rows.length === 0) {
    showToast('Tidak ada data yang tersedia untuk diunduh.');
    return false;
  }
  if (typeof XLSX === 'undefined') {
    alert('Library Excel belum termuat. Pastikan koneksi internet aktif.');
    return false;
  }
  const worksheetData = [headers, ...rows.map((r) => r.map((c) => (c == null ? '' : String(c))))];
  const ws = XLSX.utils.aoa_to_sheet(worksheetData);

  ws['!cols'] = headers.map((header, colIdx) => {
    const maxLen = worksheetData.reduce((max, row) => {
      const val = row[colIdx] ? String(row[colIdx]) : '';
      return Math.max(max, val.length);
    }, String(header).length);
    return { wch: Math.max(12, maxLen + 4) };
  });

  ws['!rows'] = [{ hpt: 22 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename);
  return true;
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

let activeLampiranBlobUrl = null;

function dataUrlToBlobUrl(dataUrl) {
  if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl;
  const parts = dataUrl.split(',');
  if (parts.length < 2) return dataUrl;
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(parts[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mime });
  if (activeLampiranBlobUrl) {
    URL.revokeObjectURL(activeLampiranBlobUrl);
  }
  activeLampiranBlobUrl = URL.createObjectURL(blob);
  return activeLampiranBlobUrl;
}

function previewLampiran(urlOrDataUrl, fileName, title) {
  const titleEl = document.getElementById('modalLampiranTitle');
  const bodyEl = document.getElementById('modalLampiranBody');
  const downloadBtn = document.getElementById('btnDownloadLampiran');
  if (!titleEl || !bodyEl || !downloadBtn || !urlOrDataUrl) return;

  titleEl.textContent = title || 'Pratinjau Surat';

  const cleanUrl = urlOrDataUrl.split('?')[0].toLowerCase();
  const isPdf =
    urlOrDataUrl.startsWith('data:application/pdf') ||
    cleanUrl.endsWith('.pdf') ||
    (fileName || '').toLowerCase().endsWith('.pdf');

  const viewUrl = urlOrDataUrl.startsWith('data:') && isPdf
    ? dataUrlToBlobUrl(urlOrDataUrl)
    : urlOrDataUrl;

  downloadBtn.href = viewUrl;
  downloadBtn.download = fileName || (isPdf ? 'lampiran-surat.pdf' : 'lampiran-surat.jpg');

  if (isPdf) {
    const iframeSrc = `${viewUrl}#navpanes=0&view=FitH`;
    bodyEl.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:0.75rem;">
        <iframe src="${iframeSrc}" style="width:100%; height:62vh; border:1px solid var(--border); border-radius:8px; background:#fff;"></iframe>
        <div style="font-size:0.82rem; color:var(--text-muted); text-align:center;">
          Jika pratinjau PDF tidak tampil di browser Anda, silakan tekan <a href="${viewUrl}" target="_blank" rel="noopener" style="color:var(--primary); font-weight:700; text-decoration:underline;">Buka di Tab Baru</a> atau tombol <strong>Download</strong>.
        </div>
      </div>
    `;
  } else {
    bodyEl.innerHTML = `<div style="text-align:center;"><img src="${viewUrl}" alt="${escapeHtml(fileName || 'Surat')}" style="max-width:100%; max-height:65vh; border-radius:8px; border:1px solid var(--border);" /></div>`;
  }
  openModal('modalLampiran');
}

function getUniqueKKList(state) {
  const map = new Map();
  (state.warga || []).forEach((w) => {
    if (!map.has(w.kk)) {
      map.set(w.kk, { kk: w.kk, kepala: w.nama, alamat: w.alamat });
    } else if (w.hubungan === 'Kepala Keluarga') {
      map.set(w.kk, { kk: w.kk, kepala: w.nama, alamat: w.alamat });
    }
  });
  return Array.from(map.values());
}

function getHubunganLabel(warga, allWarga) {
  if (warga.hubungan === 'Anak') {
    const kepala = (allWarga || []).find(
      (w) => w.kk === warga.kk && w.hubungan === 'Kepala Keluarga'
    );
    return kepala ? `Anak dari ${kepala.nama}` : 'Anak';
  }
  return warga.hubungan;
}

function getKetuaRtName(state) {
  const list = (state && state.pengurus) || [];
  const ketua = list.find((p) => /ketua\s*rt/i.test(p.jabatan || ''));
  return ketua && ketua.nama ? ketua.nama : '........................';
}

function getSaldoKas(state) {
  let masuk = 0;
  let keluar = 0;
  (state.kas || []).forEach((k) => {
    if (k.jenis === 'Masuk') masuk += Number(k.nominal);
    else keluar += Number(k.nominal);
  });
  return { masuk, keluar, saldo: masuk - keluar };
}

function renderStatusBadge(status) {
  const map = {
    Selesai: 'badge-success',
    Lunas: 'badge-success',
    Diproses: 'badge-info',
    Ditindaklanjuti: 'badge-info',
    Menunggu: 'badge-warning',
    Baru: 'badge-warning',
    'Belum Lunas': 'badge-danger',
  };
  return `<span class="badge ${map[status] || 'badge-neutral'}">${escapeHtml(status)}</span>`;
}

function populateKasMonthFilter(selectEl, kasList) {
  if (!selectEl) return '';
  const prevVal = selectEl.value;
  const months = Array.from(
    new Set((kasList || []).map((k) => String(k.tanggal || '').slice(0, 7)).filter((m) => /^\d{4}-\d{2}$/.test(m)))
  ).sort((a, b) => b.localeCompare(a));

  const currentMonth = getTodayLocalISO().slice(0, 7);
  if (!months.includes(currentMonth)) months.unshift(currentMonth);

  selectEl.innerHTML = `<option value="">Semua Bulan</option>` + months.map((m) => {
    const [y, mo] = m.split('-');
    const label = new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    return `<option value="${m}">${escapeHtml(label)}</option>`;
  }).join('');

  if (prevVal && (prevVal === '' || months.includes(prevVal))) {
    selectEl.value = prevVal;
  } else {
    selectEl.value = months[0] || '';
  }
  return selectEl.value;
}

function renderKasCharts(kasList, selectedMonth, chartRegistry) {
  if (typeof Chart === 'undefined') return;
  const filtered = (kasList || []).filter((k) => !selectedMonth || String(k.tanggal || '').startsWith(selectedMonth));

  const buildDailySeries = (jenis) => {
    const map = new Map();
    filtered
      .filter((k) => k.jenis === jenis)
      .sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal)))
      .forEach((k) => {
        const key = formatTanggal(k.tanggal);
        map.set(key, (map.get(key) || 0) + Number(k.nominal || 0));
      });
    return { labels: Array.from(map.keys()), values: Array.from(map.values()) };
  };

  const buildCategorySeries = (jenis) => {
    const map = new Map();
    filtered
      .filter((k) => k.jenis === jenis)
      .forEach((k) => {
        const cat = k.kategori || 'Lain-lain';
        map.set(cat, (map.get(cat) || 0) + Number(k.nominal || 0));
      });
    return { labels: Array.from(map.keys()), values: Array.from(map.values()) };
  };

  const drawChart = (canvasId, type, labels, values, colors, labelText) => {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    if (chartRegistry[canvasId]) {
      chartRegistry[canvasId].destroy();
    }
    const hasData = labels.length > 0;
    chartRegistry[canvasId] = new Chart(canvas, {
      type,
      data: {
        labels: hasData ? labels : ['Belum ada data'],
        datasets: [{
          label: labelText,
          data: hasData ? values : [0],
          backgroundColor: hasData ? colors : ['#e2e8f0'],
          borderRadius: type === 'bar' ? 6 : 0,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: type === 'pie', position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.label}: ${formatRupiah(ctx.raw)}`,
            },
          },
        },
        scales: type === 'bar' ? {
          y: { beginAtZero: true, ticks: { callback: (v) => 'Rp ' + Number(v).toLocaleString('id-ID') } },
        } : undefined,
      },
    });
  };

  const masukBar = buildDailySeries('Masuk');
  const keluarBar = buildDailySeries('Keluar');
  const masukPie = buildCategorySeries('Masuk');
  const keluarPie = buildCategorySeries('Keluar');

  const piePaletteIn = ['#0f766e', '#14b8a6', '#16a34a', '#22c55e', '#0284c7', '#6366f1'];
  const piePaletteOut = ['#dc2626', '#f97316', '#eab308', '#e11d48', '#8b5cf6', '#64748b'];

  drawChart('chartPemasukanBar', 'bar', masukBar.labels, masukBar.values, '#16a34a', 'Pemasukan');
  drawChart('chartPengeluaranBar', 'bar', keluarBar.labels, keluarBar.values, '#dc2626', 'Pengeluaran');
  drawChart('chartPemasukanPie', 'pie', masukPie.labels, masukPie.values, piePaletteIn, 'Kategori Pemasukan');
  drawChart('chartPengeluaranPie', 'pie', keluarPie.labels, keluarPie.values, piePaletteOut, 'Kategori Pengeluaran');
}

function extractBlokInfo(alamat) {
  const str = String(alamat || '').trim();
  if (!str) return { blok: 'Lainnya', nomor: '-' };
  const blokMatch = str.match(/Blok\s+([A-Za-z0-9]+)/i);
  if (blokMatch) {
    const noMatch = str.match(/No\.?\s*([A-Za-z0-9-]+)/i);
    return {
      blok: `Blok ${blokMatch[1].toUpperCase()}`,
      nomor: noMatch ? `No ${noMatch[1]}` : str,
    };
  }
  const dashMatch = str.match(/^([A-Za-z]+)[-\s]+(\d+[A-Za-z]?)/);
  if (dashMatch) {
    return {
      blok: `Blok ${dashMatch[1].toUpperCase()}`,
      nomor: `${dashMatch[1].toUpperCase()}-${dashMatch[2]}`,
    };
  }
  return { blok: 'Umum', nomor: str };
}

function renderPetaBlok(houses, containerEl, onCardClick) {
  if (!containerEl) return;
  if (!houses || houses.length === 0) {
    containerEl.innerHTML = '<div class="empty-state">Belum ada rumah yang terdaftar.</div>';
    return;
  }

  const groups = new Map();
  houses.forEach((h) => {
    const info = extractBlokInfo(h.alamat);
    if (!groups.has(info.blok)) groups.set(info.blok, []);
    groups.get(info.blok).push({ ...h, _nomor: info.nomor });
  });

  const sortedBloks = Array.from(groups.keys()).sort((a, b) => a.localeCompare(b));
  containerEl.innerHTML = sortedBloks.map((blokName) => {
    const list = groups.get(blokName);
    const tetapCount = list.filter((x) => x.status === 'Tetap').length;
    const kontrakCount = list.length - tetapCount;
    return `
      <div class="blok-section">
        <div class="blok-header">
          <div>
            <div class="blok-title">${escapeHtml(blokName)}</div>
            <div class="blok-sub">${list.length} rumah terdaftar • ${tetapCount} Tetap • ${kontrakCount} Kontrak</div>
          </div>
          <div style="display:flex; gap:0.75rem; font-size:0.76rem; color:var(--text-muted); align-items:center;">
            <span style="display:inline-flex; align-items:center; gap:0.3rem;"><span class="house-dot tetap"></span> Tetap</span>
            <span style="display:inline-flex; align-items:center; gap:0.3rem;"><span class="house-dot kontrak"></span> Kontrak</span>
          </div>
        </div>
        <div class="blok-grid">
          ${list.map((h) => `
            <div class="house-card" data-house-id="${escapeHtml(h.id)}" data-house-kk="${escapeHtml(h.kk || '')}">
              <div class="house-top">
                <span class="house-no">${escapeHtml(h._nomor)}</span>
                <span class="house-dot ${h.status === 'Tetap' ? 'tetap' : 'kontrak'}" title="${escapeHtml(h.status)}"></span>
              </div>
              <div class="house-owner">${escapeHtml(h.nama)} • ${Number(h.jumlah_anggota || 1)} org</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');

  containerEl.querySelectorAll('.house-card').forEach((card) => {
    card.addEventListener('click', () => {
      if (typeof onCardClick === 'function') {
        onCardClick(card.dataset.houseId, card.dataset.houseKk);
      }
    });
  });
}

/* =========================================================
   CUSTOM APP ALERT MODAL (menggantikan alert bawaan browser)
   ========================================================= */
function ensureAppAlertModal() {
  let backdrop = document.getElementById('modalAppAlert');
  if (backdrop) return backdrop;

  backdrop = document.createElement('div');
  backdrop.id = 'modalAppAlert';
  backdrop.className = 'app-alert-backdrop';
  backdrop.setAttribute('role', 'alertdialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'appAlertTitle');
  backdrop.setAttribute('aria-describedby', 'appAlertMessage');
  backdrop.innerHTML = `
    <div class="app-alert-card">
      <div class="app-alert-icon" id="appAlertIcon">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
          <line x1="12" y1="9" x2="12" y2="13"/>
          <line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
      </div>
      <h3 class="app-alert-title" id="appAlertTitle">Peringatan</h3>
      <p class="app-alert-message" id="appAlertMessage"></p>
      <div class="app-alert-actions">
        <button type="button" class="btn btn-primary" id="appAlertOkBtn">Mengerti</button>
      </div>
    </div>
  `;

  const closeAlert = () => backdrop.classList.remove('open');
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeAlert();
  });
  backdrop.querySelector('#appAlertOkBtn').addEventListener('click', closeAlert);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && backdrop.classList.contains('open')) {
      closeAlert();
    }
  });

  document.body.appendChild(backdrop);
  return backdrop;
}

function showAppAlertModal(message, customTitle) {
  if (typeof document === 'undefined' || !document.body) return;
  const text = String(message ?? '').trim() || 'Terjadi kesalahan.';
  const lower = text.toLowerCase();
  const isError = /gagal|error|tidak valid|tidak tersedia|tidak bisa/.test(lower);
  const isWarning = /kosong|belum|wajib|minimal|simpan|pilih file|masukkan|isi |lebih akhir|sudah terdaftar/.test(lower);

  const backdrop = ensureAppAlertModal();
  const iconEl = backdrop.querySelector('#appAlertIcon');
  const titleEl = backdrop.querySelector('#appAlertTitle');
  const msgEl = backdrop.querySelector('#appAlertMessage');

  iconEl.classList.remove('is-error', 'is-info');
  if (isError) {
    iconEl.classList.add('is-error');
    iconEl.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;
    titleEl.textContent = customTitle || 'Terjadi Kesalahan';
  } else if (isWarning) {
    iconEl.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
    titleEl.textContent = customTitle || 'Peringatan';
  } else {
    iconEl.classList.add('is-info');
    iconEl.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
    titleEl.textContent = customTitle || 'Informasi';
  }

  msgEl.textContent = text;
  backdrop.classList.add('open');
  backdrop.querySelector('#appAlertOkBtn')?.focus();
}

window.showAppAlertModal = showAppAlertModal;
window.alert = function (msg) {
  showAppAlertModal(msg);
};