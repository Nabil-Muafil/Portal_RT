const STORAGE_KEY = 'rt01_rw06_tunggorono_v1';
const ADMINS_KEY = 'rt01_rw06_admins_v1';
const SESSION_KEY = 'rt01_rw06_session_v1';
const MY_SURAT_KEY = 'rt01_rw06_my_surat_ids_v1';
const IURAN_NOMINAL = 30000;

const BULAN_LIST = [
  'Januari 2026', 'Februari 2026', 'Maret 2026', 'April 2026',
  'Mei 2026', 'Juni 2026', 'Juli 2026', 'Agustus 2026',
  'September 2026', 'Oktober 2026', 'November 2026', 'Desember 2026',
];

function getDefaultData() {
  return {
    iuranNominal: IURAN_NOMINAL,
    warga: [
      { id: 1, nama: 'Budi Santoso', nik: '3517091204780001', kk: '3517090101100001', hubungan: 'Kepala Keluarga', gender: 'Laki-laki', status: 'Tetap', hp: '081234567801', alamat: 'Jl. Tunggorono Indah Blok A No. 01' },
      { id: 2, nama: 'Siti Aminah', nik: '3517095508820002', kk: '3517090101100001', hubungan: 'Istri', gender: 'Perempuan', status: 'Tetap', hp: '081234567802', alamat: 'Jl. Tunggorono Indah Blok A No. 01' },
      { id: 3, nama: 'Ahmad Fauzi', nik: '3517091803850003', kk: '3517090101100002', hubungan: 'Kepala Keluarga', gender: 'Laki-laki', status: 'Tetap', hp: '081345678903', alamat: 'Jl. Tunggorono Indah Blok A No. 04' },
      { id: 4, nama: 'Rina Wijaya', nik: '3517096109880004', kk: '3517090101100002', hubungan: 'Istri', gender: 'Perempuan', status: 'Tetap', hp: '081345678904', alamat: 'Jl. Tunggorono Indah Blok A No. 04' },
      { id: 5, nama: 'Hendra Prasetyo', nik: '3517090511900005', kk: '3517090101100003', hubungan: 'Kepala Keluarga', gender: 'Laki-laki', status: 'Kontrak', hp: '085678901205', alamat: 'Jl. Tunggorono Indah Blok B No. 02' },
      { id: 6, nama: 'Dewi Lestari', nik: '3517094207760006', kk: '3517090101100004', hubungan: 'Kepala Keluarga', gender: 'Perempuan', status: 'Tetap', hp: '082134567806', alamat: 'Jl. Tunggorono Indah Blok B No. 07' },
      { id: 7, nama: 'Slamet Riyadi', nik: '3517092202700007', kk: '3517090101100005', hubungan: 'Kepala Keluarga', gender: 'Laki-laki', status: 'Tetap', hp: '081567890107', alamat: 'Jl. Tunggorono Indah Blok C No. 03' },
      { id: 8, nama: 'Nadia Putri', nik: '3517095001030008', kk: '3517090101100001', hubungan: 'Anak', gender: 'Perempuan', status: 'Tetap', hp: '085234567808', alamat: 'Jl. Tunggorono Indah Blok A No. 01' },
    ],
    kas: [
      { id: 1, tanggal: '2026-12-01', keterangan: 'Saldo Awal Kas RT Bulan Desember', kategori: 'Operasional RT', jenis: 'Masuk', nominal: 3450000 },
      { id: 2, tanggal: '2026-12-05', keterangan: 'Iuran Warga Bulanan (4 KK)', kategori: 'Iuran Bulanan', jenis: 'Masuk', nominal: 120000 },
      { id: 3, tanggal: '2026-12-10', keterangan: 'Pembayaran Petugas Pengangkut Sampah', kategori: 'Kebersihan & Sampah', jenis: 'Keluar', nominal: 350000 },
      { id: 4, tanggal: '2026-12-14', keterangan: 'Penggantian 3 Lampu LED Jalan Blok B', kategori: 'Perbaikan Fasilitas', jenis: 'Keluar', nominal: 225000 },
      { id: 5, tanggal: '2026-12-20', keterangan: 'Konsumsi Kerja Bakti & Ronda Malam', kategori: 'Keamanan / Ronda', jenis: 'Keluar', nominal: 150000 },
    ],
    iuran: {
      'Desember 2026': ['3517090101100001', '3517090101100002', '3517090101100004', '3517090101100005'],
      'November 2026': ['3517090101100001', '3517090101100002', '3517090101100003', '3517090101100004', '3517090101100005'],
    },
    surat: [
      { id: 1, nomor: '014/RT01-RW06/XII/2026', tanggal: '2026-12-22', pemohon: 'Hendra Prasetyo', nik: '3517090511900005', alamat: 'Jl. Tunggorono Indah Blok B No. 02', jenis: 'Surat Keterangan Domisili', keperluan: 'Persyaratan administrasi perpanjangan rekening bank', status: 'Selesai' },
      { id: 2, nomor: '015/RT01-RW06/XII/2026', tanggal: '2026-12-25', pemohon: 'Nadia Putri', nik: '3517095001030008', alamat: 'Jl. Tunggorono Indah Blok A No. 01', jenis: 'Surat Pengantar KTP / KK', keperluan: 'Pembuatan KTP baru / pembaruan data kependudukan', status: 'Diproses' },
      { id: 3, nomor: '016/RT01-RW06/XII/2026', tanggal: '2026-12-26', pemohon: 'Dewi Lestari', nik: '3517094207760006', alamat: 'Jl. Tunggorono Indah Blok B No. 07', jenis: 'Surat Keterangan Usaha', keperluan: 'Pengajuan izin usaha mikro rumahan (UMKM)', status: 'Menunggu' },
    ],
    pengumuman: [
      { id: 1, judul: 'Kerja Bakti Pembersihan Saluran Air Menjelang Musim Hujan', kategori: 'Kerja Bakti', tanggal: '2026-12-28', isi: 'Diharapkan kehadiran seluruh warga RT 01 RW 06 pada hari Minggu pukul 07.00 WIB membawa alat kebersihan masing-masing untuk membersihkan selokan di Blok A hingga Blok C.' },
      { id: 2, judul: 'Rapat Koordinasi Akhir Tahun & Laporan Kas RT', kategori: 'Rapat RT', tanggal: '2026-12-30', isi: 'Bertempat di Pos Kamling / Balai Pertemuan RT 01 pukul 19.30 WIB. Agenda membahas laporan keuangan 2026 dan rencana program kerja 2027.' },
      { id: 3, judul: 'Jadwal Posyandu Balita & Lansia Kelurahan Tunggorono', kategori: 'Kesehatan', tanggal: '2027-01-05', isi: 'Pelayanan pemeriksaan kesehatan rutin dan pemberian makanan tambahan dilaksanakan di Balai RW 06 mulai pukul 08.00 - 11.00 WIB.' },
    ],
    events: [
      { id: 1, nama: 'Kerja Bakti Lingkungan RT 01', tanggal: '2026-12-28', waktu: '07.00 - 10.00 WIB', lokasi: 'Sepanjang Jalan Blok A - C', keterangan: 'Membawa sapu, cangkul, atau sabit.' },
      { id: 2, nama: 'Malam Tirakatan & Doa Bersama Tahun Baru', tanggal: '2026-12-31', waktu: '19.30 WIB - Selesai', lokasi: 'Balai Pertemuan RT 01 RW 06', keterangan: 'Ramah tamah warga dan pembagian doorprize.' },
      { id: 3, nama: 'Posyandu Balita & Lansia', tanggal: '2027-01-05', waktu: '08.00 - 11.00 WIB', lokasi: 'Balai RW 06 Tunggorono', keterangan: 'Membawa buku KIA / kartu pemeriksaan.' },
    ],
    laporan: [
      { id: 1, tanggal: '2026-12-24', pelapor: 'Ahmad Fauzi', kategori: 'Infrastruktur', judul: 'Lampu PJU di pertigaan Blok A redup/berkedip', isi: 'Mohon pengecekan lampu penerangan jalan di pertigaan Blok A karena sering mati saat malam hari.', status: 'Ditindaklanjuti' },
      { id: 2, tanggal: '2026-12-26', pelapor: 'Siti Aminah', kategori: 'Kebersihan', judul: 'Penumpukan daun kering di taman ujung Blok C', isi: 'Perlu pengangkutan tambahan atau dibersihkan bersama saat kerja bakti Minggu ini.', status: 'Baru' },
    ],
    ronda: [
      { hari: 'Minggu', petugas: ['Budi Santoso', 'Slamet Riyadi', 'Rudi Hartono'] },
      { hari: 'Senin', petugas: ['Ahmad Fauzi', 'Hendra Prasetyo', 'Agus Salim'] },
      { hari: 'Selasa', petugas: ['Eko Susanto', 'Dwi Cahyo', 'Bambang P.'] },
      { hari: 'Rabu', petugas: ['Wahyu Hidayat', 'Fajar Nugroho', 'Suyono'] },
      { hari: 'Kamis', petugas: ['Teguh Karya', 'Andi Saputra', 'M. Yusuf'] },
      { hari: 'Jumat', petugas: ['Heri Kurniawan', 'Joko Widodo', 'Supriadi'] },
      { hari: 'Sabtu', petugas: ['Arif Rahman', 'Dani Pratama', 'Sugeng R.'] },
    ],
    pengurus: [
      { jabatan: 'Ketua RT 01', nama: 'Budi Santoso', hp: '0812-3456-7801', tugas: 'Koordinasi umum warga & persetujuan surat pengantar' },
      { jabatan: 'Sekretaris RT', nama: 'Ahmad Fauzi', hp: '0813-4567-8903', tugas: 'Administrasi kependudukan, surat-menyurat & notulensi' },
      { jabatan: 'Bendahara RT', nama: 'Dewi Lestari', hp: '0821-3456-7806', tugas: 'Pengelolaan kas RT, iuran bulanan & laporan keuangan' },
      { jabatan: 'Seksi Keamanan', nama: 'Slamet Riyadi', hp: '0815-6789-0107', tugas: 'Pengaturan jadwal ronda malam & ketertiban lingkungan' },
      { jabatan: 'Seksi Kebersihan', nama: 'Hendra Prasetyo', hp: '0856-7890-1205', tugas: 'Koordinasi sampah, drainase & agenda kerja bakti' },
      { jabatan: 'Seksi Sosial & PKK', nama: 'Siti Aminah', hp: '0812-3456-7802', tugas: 'Posyandu, dana sosial, duka cita & kegiatan ibu-ibu' },
    ],
    kontakDarurat: [
      { nama: 'Ketua RW 06 Tunggorono', nomor: '0811-3344-5566', ket: 'Koordinasi tingkat RW' },
      { nama: 'Kantor Kelurahan Tunggorono', nomor: '(0321) 861234', ket: 'Layanan administrasi kelurahan' },
      { nama: 'Polsek / Bhabinkamtibmas', nomor: '110 / 0812-9988-7766', ket: 'Keamanan & ketertiban masyarakat' },
      { nama: 'Pemadam Kebakaran (Damkar)', nomor: '113 / (0321) 861113', ket: 'Kedaruratan kebakaran & evakuasi' },
      { nama: 'Puskesmas / Ambulans', nomor: '119 / (0321) 862345', ket: 'Pertolongan medis darurat' },
      { nama: 'PLN Gangguan Listrik', nomor: '123', ket: 'Laporan pemadaman atau kabel putus' },
    ],
    inventaris: [
      { id: 1, nama: 'Tenda Terop Hajatan (4x6m)', jumlah: 2, kondisi: 'Baik', lokasi: 'Gudang Pos Kamling', keterangan: 'Tersedia terpal dan rangka besi lengkap' },
      { id: 2, nama: 'Kursi Plastik Warga', jumlah: 60, kondisi: 'Baik', lokasi: 'Gudang Pos Kamling', keterangan: 'Dipinjamkan gratis untuk acara warga RT 01' },
      { id: 3, nama: 'Sound System & Mic Wireless', jumlah: 1, kondisi: 'Baik', lokasi: 'Rumah Ketua RT', keterangan: 'Untuk rapat RT, pengajian, dan kerja bakti' },
      { id: 4, nama: 'Gerobak Sampah Lingkungan', jumlah: 2, kondisi: 'Rusak Ringan', lokasi: 'Pos Kebersihan Blok B', keterangan: 'Satu unit perlu penggantian ban dalam' },
      { id: 5, nama: 'Peralatan Kerja Bakti (Cangkul & Sabit)', jumlah: 10, kondisi: 'Baik', lokasi: 'Gudang Pos Kamling', keterangan: 'Inventaris rutin kegiatan bersih lingkungan' },
    ],
    kematian: [
      { id: 1, nama: 'H. Soekarno', alamat: 'Jl. Tunggorono Indah Blok A No. 08', tanggal: '2026-10-14', pemakaman: 'TPU Kelurahan Tunggorono' },
      { id: 2, nama: 'Hj. Sumiyati', alamat: 'Jl. Tunggorono Indah Blok C No. 05', tanggal: '2026-11-22', pemakaman: 'TPU Islam Tunggorono' },
    ],
  };
}

function getDefaultAdmins() {
  return [
    {
      id: 1,
      username: 'admin',
      password: 'admin123',
      nama: 'Budi Santoso',
      jabatan: 'Ketua RT 01',
      isPrimary: true,
      createdAt: '2026-01-01',
    },
  ];
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!parsed.events) parsed.events = getDefaultData().events;
      if (!parsed.iuranNominal) parsed.iuranNominal = IURAN_NOMINAL;
      if (!parsed.inventaris) parsed.inventaris = getDefaultData().inventaris;
      if (!parsed.kematian) parsed.kematian = getDefaultData().kematian;
      return parsed;
    }
  } catch (e) {
    console.warn('Gagal membaca localStorage, menggunakan data default.', e);
  }
  const def = getDefaultData();
  saveState(def);
  return def;
}

function saveState(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getAdmins() {
  try {
    const raw = localStorage.getItem(ADMINS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Gagal membaca data admin.', e);
  }
  const def = getDefaultAdmins();
  saveAdmins(def);
  return def;
}

function saveAdmins(admins) {
  localStorage.setItem(ADMINS_KEY, JSON.stringify(admins));
}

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

function getMySuratIds() {
  try {
    const raw = localStorage.getItem(MY_SURAT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function addMySuratId(id) {
  const ids = getMySuratIds();
  if (!ids.includes(id)) {
    ids.push(id);
    localStorage.setItem(MY_SURAT_KEY, JSON.stringify(ids));
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatRupiah(num) {
  return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
}

function formatTanggal(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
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
  return dateStr >= getTodayLocalISO();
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
    showToast('Data berhasil dikembalikan.');
  });

  el.appendChild(text);
  el.appendChild(btn);
  container.appendChild(el);
}

function downloadExcel(filename, sheetName, headers, rows) {
  if (typeof XLSX === 'undefined') {
    alert('Library Excel belum termuat. Pastikan koneksi internet aktif.');
    return;
  }
  const worksheetData = [headers, ...rows.map((r) => r.map((c) => (c == null ? '' : String(c))))];
  const ws = XLSX.utils.aoa_to_sheet(worksheetData);

  // Atur lebar kolom otomatis agar semua tulisan terbaca rapi
  ws['!cols'] = headers.map((header, colIdx) => {
    const maxLen = worksheetData.reduce((max, row) => {
      const val = row[colIdx] ? String(row[colIdx]) : '';
      return Math.max(max, val.length);
    }, String(header).length);
    return { wch: Math.max(12, maxLen + 4) };
  });

  // Beri tinggi baris header sedikit lebih lega
  ws['!rows'] = [{ hpt: 22 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, filename);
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

function previewLampiran(dataUrl, fileName, title) {
  const titleEl = document.getElementById('modalLampiranTitle');
  const bodyEl = document.getElementById('modalLampiranBody');
  const downloadBtn = document.getElementById('btnDownloadLampiran');
  if (!titleEl || !bodyEl || !downloadBtn) return;

  titleEl.textContent = title || 'Pratinjau Surat';

  const isPdf = dataUrl.startsWith('data:application/pdf') || (fileName || '').toLowerCase().endsWith('.pdf');
  const viewUrl = isPdf ? dataUrlToBlobUrl(dataUrl) : dataUrl;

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
  state.warga.forEach((w) => {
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

function getSaldoKas(state) {
  let masuk = 0;
  let keluar = 0;
  state.kas.forEach((k) => {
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
