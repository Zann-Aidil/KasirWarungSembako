# Kasir Warung Sembako

Aplikasi kasir harian untuk warung sembako dan makanan ringan yang mendukung penjualan eceran maupun grosir dus atau renteng, pengelolaan daftar barang, pencatatan nota transaksi, serta rekap kas per shift.

## Pola Kode Rak dan Aturan Grosir

Kolom `kode_rak` pada basis data menggunakan format `KATEGORI-ITEM-SATUAN` yang diterjemahkan oleh `src/utils/polaKodeBarang.js`:
1. Kode kategori: `SMB` (Sembako Pokok), `KRP` (Keripik & Makanan Ringan), `MNM` (Minuman Kemasan), `BMB` (Bumbu & Dapur).
2. Kode satuan dan potongan otomatis:
   - `KG`: Kilogram, diskon 6% mulai pembelian 5 kg.
   - `LTR`: Liter, diskon 5% mulai pembelian 6 liter.
   - `PCS`: Bungkus/Pcs, diskon 8% mulai pembelian 10 pcs.
   - `RNT`: Renteng, diskon 7% mulai pembelian 3 renteng.
   - `DUS`: Dus Karton, diskon 10% mulai pembelian 2 dus.

## Menjalankan Aplikasi

Instal dependensi lalu jalankan server Express (secara bawaan menggunakan penyimpanan memori lokal dengan skema siap pakai untuk MySQL di `sql/skema_kasir_warung.sql`):

```bash
npm install
npm start
```

Buka `http://localhost:3000` di peramban.

Jika ingin menjalankan bersama MySQL 8 lewat Docker Compose:

```bash
docker compose up --build
```

## Pengujian dan Dokumentasi API

Jalankan unit test untuk modul penerjemah kode rak, penghitungan nota, dan penyimpanan barang:

```bash
npm test
```

Koleksi endpoint REST API (`/api/health`, `/api/barang`, `/api/transaksi`, `/api/shift/ringkasan`) tersedia pada berkas `postman/kasir_warung.postman_collection.json`.

## Lisensi

Proyek ini menggunakan [BSD 2-Clause License](LICENSE).
