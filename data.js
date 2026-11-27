const APP = {
  name: 'SkalaIde', sub: 'XI PPLG 3 · Validasi UMKM', kelas: 'XI PPLG 3',
  semester: 'Semester Ganjil 2026–2027',
  members: ['Andini Novriani', 'Reisya Auliaul Jannah', 'Nursyifa Fauziah', 'Oktavia Indriani'],
  key: 'skalaide_xipplg3_v1'
};

/* Warna dasar antarmuka (dipakai grafik di app.js agar sama dengan style.css) */
const THEME = {
  ink: '#151A3D', paper: '#F5F6FA', line: '#D9DCEB', hl: '#FFE14D', red: '#D7263D',
  muted: '#5A5F7A', head: '"Bricolage Grotesque", "Figtree", sans-serif', body: '"Figtree", sans-serif'
};

/* c = warna utama · t = warna latar badge · fill = warna latar area grafik */
const QUAD = {
  utama: { n: 'Prioritas Utama', c: '#0F8A4F', t: '#D9F4E4', fill: 'rgba(15,138,79,.12)', rule: 'F ≥ 4 & I ≥ 4', ic: 'bi-star-fill' },
  potensi: { n: 'Potensi', c: '#E8710A', t: '#FDE8D0', fill: 'rgba(232,113,10,.11)', rule: 'F < 4 & I ≥ 4', ic: 'bi-lightning-charge-fill' },
  pertimbangkan: { n: 'Pertimbangkan', c: '#2F5BEA', t: '#DDE5FD', fill: 'rgba(47,91,234,.10)', rule: 'F ≥ 4 & I < 4', ic: 'bi-question-circle-fill' },
  tunda: { n: 'Tunda', c: '#6B7280', t: '#ECEEF2', fill: 'rgba(107,114,128,.08)', rule: 'F < 4 & I < 4', ic: 'bi-pause-circle-fill' }
};
const SCALE = { 1: 'Sangat Rendah', 2: 'Rendah', 3: 'Sedang', 4: 'Tinggi', 5: 'Sangat Tinggi' };
const SCAMPER = ['Substitute', 'Combine', 'Adapt', 'Modify/Magnify', 'Put to another use', 'Eliminate', 'Reverse'];
const TARGETS = ['Penjual', 'Pembeli', 'Penjual & Pembeli'];
function quadOf(f, i) {
  if (f >= 4 && i >= 4) return 'utama';
  if (f < 4 && i >= 4) return 'potensi';
  if (f >= 4 && i < 4) return 'pertimbangkan';
  return 'tunda';
}
const RAW = [
  ['Formulir Pemesanan Otomatis', 'Substitute', 'Penjual & Pembeli', 5, 5, 'Mengganti pencatatan pesanan manual di WA dengan formulir pemesanan otomatis di web agar rekap lebih mudah.'],
  ['Pembayaran DP via QRIS', 'Combine', 'Penjual & Pembeli', 4, 5, 'Menggabungkan proses pemesanan dengan pembayaran DP QRIS agar verifikasi lebih cepat dan praktis.'],
  ['Fitur Pre-Order', 'Adapt', 'Penjual', 4, 4, 'Mengadaptasi fitur keranjang belanja menjadi sistem Pre-Order/Booking untuk pesanan jumlah besar agar terencana.'],
  ['Notifikasi Pesanan Diterima', 'Modify/Magnify', 'Pembeli', 3, 4, 'Memperbesar transparansi lewat notifikasi otomatis pesanan diterima jika DP sudah masuk sebagai bukti kuat.'],
  ['Diskon Loyalitas Pelanggan', 'Put to another use', 'Pembeli', 4, 3, 'Memanfaatkan riwayat pelanggan yang tidak pernah membatalkan pesanan untuk diberikan diskon loyalitas.'],
  ['Sistem Wajib Minimum DP 50%', 'Eliminate', 'Penjual', 5, 5, 'Menghilangkan proses tawar-menawar DP dengan aturan wajib minimal DP 50% di awal sebelum checkout untuk menghindari rugi.'],
  ['Upload Bukti Transfer DP', 'Reverse', 'Penjual & Pembeli', 5, 4, 'Membalik alur pemesanan: pembeli harus mengunggah bukti transfer DP sebelum pesanan diproses agar aman dari PHP.'],
  ['Syarat & Ketentuan (T&C) DP', 'Eliminate', 'Penjual', 5, 4, 'Menegaskan aturan DP dan pembatalan secara tertulis sebelum checkout agar tidak terjadi kesalahpahaman.'],
  ['Pengingat Stok Bahan Baku', 'Modify/Magnify', 'Penjual', 2, 3, 'Notifikasi otomatis untuk mengingatkan penjual ketika stok bahan baku produksi mulai menipis.'],
  ['Lacak Proses Produksi', 'Adapt', 'Pembeli', 2, 3, 'Menampilkan status pengerjaan pesanan secara bertahap agar pembeli mengetahui progres produksi.']
];
const PRESET = RAW.map((r, k) => ({ id: 'p' + (k + 1), name: r[0], scamper: r[1], target: r[2], f: r[3], i: r[4], desc: r[5] }));
const DEFAULT_CHOSEN = 'p1';
const DEFAULT_NOTE = 'Dari 10 ide yang divalidasi, terdapat dua ide dengan skor maksimal 10/10 (Formulir Pemesanan Otomatis dan Sistem Wajib Minimum DP 50%). Kelompok memilih Formulir Pemesanan Otomatis sebagai 1 ide prioritas utama untuk dikembangkan lebih dulu karena memperoleh skor maksimal di Feasibility (5) dan Impact (5), menjadi fondasi utama menggantikan pencatatan manual di WhatsApp, sekaligus siap diintegrasikan dengan aturan DP 50% dan QRIS pada tahap selanjutnya.';