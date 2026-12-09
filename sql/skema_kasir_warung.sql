CREATE DATABASE IF NOT EXISTS kasir_warung
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE kasir_warung;

CREATE TABLE IF NOT EXISTS barang_warung (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kode_rak VARCHAR(32) NOT NULL UNIQUE,
  nama_barang VARCHAR(120) NOT NULL,
  harga_satuan INT NOT NULL,
  stok INT NOT NULL DEFAULT 0,
  dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  diperbarui_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transaksi_nota (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nomor_nota VARCHAR(32) NOT NULL UNIQUE,
  metode_bayar ENUM('TUNAI', 'QRIS') NOT NULL,
  total_kotor INT NOT NULL,
  total_diskon INT NOT NULL DEFAULT 0,
  total_tagihan INT NOT NULL,
  uang_diterima INT NOT NULL,
  kembalian INT NOT NULL DEFAULT 0,
  waktu_transaksi TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS detail_nota (
  id INT AUTO_INCREMENT PRIMARY KEY,
  transaksi_id INT NOT NULL,
  kode_rak VARCHAR(32) NOT NULL,
  nama_barang VARCHAR(120) NOT NULL,
  jumlah INT NOT NULL,
  harga_satuan INT NOT NULL,
  persen_diskon INT NOT NULL DEFAULT 0,
  subtotal_bersih INT NOT NULL,
  FOREIGN KEY (transaksi_id) REFERENCES transaksi_nota(id) ON DELETE CASCADE
);

INSERT INTO barang_warung (kode_rak, nama_barang, harga_satuan, stok) VALUES
  ('SMB-BRS-KG', 'Beras Medium Pulen Cap Panda', 14500, 85),
  ('SMB-MYK-LTR', 'Minyak Goreng Kemasan 1 Liter', 17500, 42),
  ('SMB-GUL-KG', 'Gula Pasir Putih Curah', 17000, 36),
  ('KRP-BAL-PCS', 'Keripik Kentang Balado 100g', 12000, 40),
  ('KRP-ORI-PCS', 'Keripik Singkong Gurih 150g', 10000, 28),
  ('MNM-AIR-DUS', 'Air Mineral Gelas Isi 48 Cup', 24000, 16),
  ('MNM-TEH-RNT', 'Teh Celup Renteng Isi 10', 9500, 22),
  ('BMB-KCP-PCS', 'Kecap Manis Refill 220ml', 11500, 3);
