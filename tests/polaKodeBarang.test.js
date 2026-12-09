import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hitungBarisBelanja,
  hitungNotaTransaksi,
  terjemahkanKodeBarang,
} from '../src/utils/polaKodeBarang.js';
import { KasirWarungStore } from '../src/store/kasirStore.js';

test('menerjemahkan kode SMB-BRS-KG menjadi Sembako Pokok eceran kilogram', () => {
  const info = terjemahkanKodeBarang('smb-brs-kg');
  assert.equal(info.kodeRak, 'SMB-BRS-KG');
  assert.equal(info.namaKategori, 'Sembako Pokok');
  assert.equal(info.namaSatuan, 'Kilogram');
  assert.equal(info.minimalGrosir, 5);
  assert.equal(info.persenDiskon, 6);
});

test('menerjemahkan kode MNM-AIR-DUS menjadi Minuman Kemasan grosir dus 10%', () => {
  const info = terjemahkanKodeBarang('MNM-AIR-DUS');
  assert.equal(info.namaKategori, 'Minuman Kemasan');
  assert.equal(info.jenisJual, 'Grosir Dus');
  assert.equal(info.minimalGrosir, 2);
  assert.equal(info.persenDiskon, 10);
});

test('menolak kode rak yang tidak sesuai pola kategori atau satuan', () => {
  assert.throws(() => terjemahkanKodeBarang('ELK-LMP-PCS'), /Kode rak/);
  assert.throws(() => terjemahkanKodeBarang('SMB-BRS-BOX'), /Kode rak/);
});

test('memberikan potongan 8% pada keripik KRP-BAL-PCS saat membeli 10 bungkus', () => {
  const barang = {
    id: 4,
    kodeRak: 'KRP-BAL-PCS',
    namaBarang: 'Keripik Kentang Balado 100g',
    hargaSatuan: 12000,
    stok: 40,
  };
  const baris = hitungBarisBelanja(barang, 10);
  assert.equal(baris.dapatHargaGrosir, true);
  assert.equal(baris.subtotalKotor, 120000);
  assert.equal(baris.potonganGrosir, 9600);
  assert.equal(baris.subtotalBersih, 110400);
});

test('menghitung nota tunai dan menolak pembayaran jika uang kurang', () => {
  const baris = hitungBarisBelanja(
    {
      id: 6,
      kodeRak: 'MNM-AIR-DUS',
      namaBarang: 'Air Mineral Gelas Isi 48 Cup',
      hargaSatuan: 24000,
      stok: 16,
    },
    2
  );

  const gagal = hitungNotaTransaksi([baris], 'TUNAI', 40000);
  assert.equal(gagal.valid, false);
  assert.match(gagal.pesanError, /Uang tunai kurang/);

  const berhasil = hitungNotaTransaksi([baris], 'TUNAI', 50000);
  assert.equal(berhasil.valid, true);
  assert.equal(berhasil.totalTagihan, 43200);
  assert.equal(berhasil.kembalian, 6800);
});

test('menambah, memperbarui stok, dan menghapus barang di KasirWarungStore', () => {
  const store = new KasirWarungStore([]);
  const baru = store.tambahBarang({
    kodeRak: 'SMB-TLR-KG',
    namaBarang: 'Telur Ayam Ras',
    hargaSatuan: 28000,
    stok: 30,
  });
  assert.equal(baru.kodeRak, 'SMB-TLR-KG');

  const diperbarui = store.perbaruiBarang(baru.id, { stok: 45, hargaSatuan: 29000 });
  assert.equal(diperbarui.stok, 45);
  assert.equal(diperbarui.hargaSatuan, 29000);

  store.hapusBarang(baru.id);
  assert.equal(store.semuaBarang().length, 0);
});

test('mencatat nota transaksi mengurangi stok dan menghitung ringkasan kas shift', () => {
  const store = new KasirWarungStore([
    {
      id: 1,
      kodeRak: 'SMB-BRS-KG',
      namaBarang: 'Beras Medium Pulen',
      hargaSatuan: 15000,
      stok: 20,
    },
  ]);

  const baris = hitungBarisBelanja(store.cariBarangById(1), 5);
  const hasil = hitungNotaTransaksi([baris], 'QRIS', 0);
  const nota = store.catatTransaksi(hasil);

  assert.equal(nota.nomorNota, 'WRG-0001');
  assert.equal(store.cariBarangById(1).stok, 15);

  const shift = store.ringkasanShift();
  assert.equal(shift.jumlahNota, 1);
  assert.equal(shift.totalQris, 70500);
  assert.equal(shift.totalPotongan, 4500);
});

test('menolak transaksi jika jumlah beli melebihi stok tersisa', () => {
  const store = new KasirWarungStore([
    {
      id: 8,
      kodeRak: 'BMB-KCP-PCS',
      namaBarang: 'Kecap Manis Refill',
      hargaSatuan: 11500,
      stok: 2,
    },
  ]);

  const baris = hitungBarisBelanja(store.cariBarangById(8), 4);
  const hasil = hitungNotaTransaksi([baris], 'TUNAI', 50000);
  assert.throws(() => store.catatTransaksi(hasil), /tersisa 2/);
});
