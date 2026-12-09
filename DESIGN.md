# Arah Desain Antarmuka: Kasir Warung Sembako

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1

## Pembacaan Produk (Design Read)
Reading this as: aplikasi kasir harian warung sembako dan makanan ringan, dalam bahasa visual buku kasir toko kelontong yang bersih dan mudah dipindai, dial ENERGY 2 / RHYTHM 2 / MOTION 1. Penjaga warung harus membedakan barang eceran timbang dengan paket grosir dus/renteng dalam hitungan detik saat melayani pembeli.

## Palet Warna dan Kontras WCAG AA
- Latar halaman hijau kertas sangat muda (`#F6F8F6`) dan kartu putih (`#FFFFFF`) memberi pemisahan bidang kerja yang tenang untuk transaksi beruntun.
- Tinta utama hijau pinus gelap (`#141E17`) dipakai pada judul dan angka transaksi, sementara teks sekunder (`#4B584E`) dipakai untuk keterangan satuan dan kategori.
- Warna inti hijau warung (`#14532D`) dipakai pada bilah atas aplikasi, harga barang, dan tombol aksi tambah atau simpan barang.
- Warna aksen oranye bata hangat (`#9A3412`) dipakai terbatas pada tombol simpan nota akhir, garis batas kepala halaman, penanda tab aktif, dan cincin fokus papan ketik.
- Garis batas input dan kartu memakai abu-abu lumut (`#6C7A6F`) agar tepi kolom input tetap jelas.

Hasil pemeriksaan rasio kontras (`contrast-check.py`):
- `#141E17` di atas `#F6F8F6`: 16.03:1 (PASS AA normal & besar)
- `#141E17` di atas `#FFFFFF`: 17.10:1 (PASS AA normal & besar)
- `#4B584E` di atas `#F6F8F6`: 7.01:1 (PASS AA normal & besar)
- `#4B584E` di atas `#FFFFFF`: 7.49:1 (PASS AA normal & besar)
- `#FFFFFF` di atas `#14532D`: 9.11:1 (PASS AA normal & besar)
- `#FFFFFF` di atas `#9A3412`: 7.31:1 (PASS AA normal & besar)
- `#9A3412` di atas `#FFFFFF`: 7.31:1 (PASS AA normal & besar)
- `#6C7A6F` di atas `#FFFFFF`: 4.52:1 (PASS non-teks >= 3.0:1 dan teks normal >= 4.5:1)
- Lencana stok (`#14532D` di `#DCFCE7` = 8.30:1, `#78350F` di `#FEF3C7` = 8.15:1, `#7F1D1D` di `#FEE2E2` = 8.20:1) selalu menyertakan kata status dan jumlah stok.

## Alasan Keputusan Tipografi, Tata Letak, dan Gerak
- Tipografi memakai `Segoe UI` / system sans-serif agar nama barang sembako terbaca cepat, dipadukan `ui-monospace` pada kode rak (`SMB-BRS-KG`) dan nominal nota agar angka lurus saat dibandingkan.
- Komposisi mengikuti `RHYTHM 2`: bagian meja kasir memakai rasio dua kolom `7:5` (katalog di kiri, nota di kanan), bagian kelola barang membalik rasio menjadi `5:7` (formulir input di kiri, tabel stok di kanan), dan bagian ringkasan shift membentang penuh di bawahnya.
- Gerak dibatasi pada `MOTION 1` dengan transisi sorot tombol ringan yang berhenti saat `prefers-reduced-motion: reduce` aktif.
- Modal nota belanja dapat ditutup dengan tombol Tutup atau tombol `Escape`, serta semua tombol memiliki ukuran target sentuh minimal 44 px.
