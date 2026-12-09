const DATA_AWAL_BARANG = [
  { id: 1, kodeRak: 'SMB-BRS-KG', namaBarang: 'Beras Medium Pulen Cap Panda', hargaSatuan: 14500, stok: 85 },
  { id: 2, kodeRak: 'SMB-MYK-LTR', namaBarang: 'Minyak Goreng Kemasan 1 Liter', hargaSatuan: 17500, stok: 42 },
  { id: 3, kodeRak: 'SMB-GUL-KG', namaBarang: 'Gula Pasir Putih Curah', hargaSatuan: 17000, stok: 36 },
  { id: 4, kodeRak: 'KRP-BAL-PCS', namaBarang: 'Keripik Kentang Balado 100g', hargaSatuan: 12000, stok: 40 },
  { id: 5, kodeRak: 'KRP-ORI-PCS', namaBarang: 'Keripik Singkong Gurih 150g', hargaSatuan: 10000, stok: 28 },
  { id: 6, kodeRak: 'MNM-AIR-DUS', namaBarang: 'Air Mineral Gelas Isi 48 Cup', hargaSatuan: 24000, stok: 16 },
  { id: 7, kodeRak: 'MNM-TEH-RNT', namaBarang: 'Teh Celup Renteng Isi 10', hargaSatuan: 9500, stok: 22 },
  { id: 8, kodeRak: 'BMB-KCP-PCS', namaBarang: 'Kecap Manis Refill 220ml', hargaSatuan: 11500, stok: 3 },
];

export class KasirWarungStore {
  constructor(dataAwal = DATA_AWAL_BARANG) {
    this.barangList = dataAwal.map((item) => ({ ...item }));
    this.transaksiList = [];
    this.nextBarangId = this.barangList.reduce((max, b) => Math.max(max, b.id), 0) + 1;
    this.nextNotaUrut = 1;
  }

  semuaBarang() {
    return this.barangList.map((item) => ({ ...item }));
  }

  cariBarangById(id) {
    const ditemukan = this.barangList.find((b) => b.id === Number(id));
    return ditemukan ? { ...ditemukan } : null;
  }

  tambahBarang({ kodeRak, namaBarang, hargaSatuan, stok }) {
    const kodeNormal = String(kodeRak || '').trim().toUpperCase();
    const namaNormal = String(namaBarang || '').trim();
    const harga = Number(hargaSatuan);
    const jumlahStok = Number(stok);

    if (!kodeNormal || namaNormal.length < 2) {
      throw new Error('Kode rak dan nama barang wajib diisi dengan benar.');
    }
    if (!Number.isFinite(harga) || harga < 500) {
      throw new Error('Harga satuan barang minimal Rp500.');
    }
    if (!Number.isInteger(jumlahStok) || jumlahStok < 0) {
      throw new Error('Stok barang harus bilangan bulat minimal 0.');
    }
    if (this.barangList.some((b) => b.kodeRak === kodeNormal)) {
      throw new Error(`Kode rak ${kodeNormal} sudah terdaftar di daftar barang.`);
    }

    const baru = {
      id: this.nextBarangId++,
      kodeRak: kodeNormal,
      namaBarang: namaNormal,
      hargaSatuan: harga,
      stok: jumlahStok,
    };
    this.barangList.unshift(baru);
    return { ...baru };
  }

  perbaruiBarang(id, { namaBarang, hargaSatuan, stok }) {
    const index = this.barangList.findIndex((b) => b.id === Number(id));
    if (index === -1) {
      throw new Error('Data barang tidak ditemukan.');
    }
    const target = this.barangList[index];
    const namaBaru = namaBarang !== undefined ? String(namaBarang).trim() : target.namaBarang;
    const hargaBaru = hargaSatuan !== undefined ? Number(hargaSatuan) : target.hargaSatuan;
    const stokBaru = stok !== undefined ? Number(stok) : target.stok;

    if (namaBaru.length < 2) {
      throw new Error('Nama barang minimal 2 karakter.');
    }
    if (!Number.isFinite(hargaBaru) || hargaBaru < 500) {
      throw new Error('Harga satuan barang minimal Rp500.');
    }
    if (!Number.isInteger(stokBaru) || stokBaru < 0) {
      throw new Error('Stok barang harus bilangan bulat minimal 0.');
    }

    this.barangList[index] = {
      ...target,
      namaBarang: namaBaru,
      hargaSatuan: hargaBaru,
      stok: stokBaru,
    };
    return { ...this.barangList[index] };
  }

  hapusBarang(id) {
    const index = this.barangList.findIndex((b) => b.id === Number(id));
    if (index === -1) {
      throw new Error('Data barang tidak ditemukan.');
    }
    const [terhapus] = this.barangList.splice(index, 1);
    return terhapus;
  }

  catatTransaksi({ metode, uangDiterima, rincian, totalKotor, totalDiskon, totalTagihan, kembalian }) {
    for (const baris of rincian) {
      const barang = this.barangList.find((b) => b.id === Number(baris.id));
      if (!barang) {
        throw new Error(`Barang ${baris.kodeRak} tidak ditemukan di stok.`);
      }
      if (barang.stok < baris.jumlah) {
        throw new Error(`Stok ${barang.namaBarang} tersisa ${barang.stok}, tidak cukup untuk ${baris.jumlah}.`);
      }
    }

    for (const baris of rincian) {
      const barang = this.barangList.find((b) => b.id === Number(baris.id));
      barang.stok -= baris.jumlah;
    }

    const nomorNota = `WRG-${String(this.nextNotaUrut++).padStart(4, '0')}`;
    const nota = {
      nomorNota,
      waktuIso: new Date().toISOString(),
      metode,
      totalKotor,
      totalDiskon,
      totalTagihan,
      uangDiterima,
      kembalian,
      items: rincian.map((r) => ({ ...r })),
    };
    this.transaksiList.unshift(nota);
    return nota;
  }

  ringkasanShift() {
    let totalTunai = 0;
    let totalQris = 0;
    let totalPotongan = 0;

    for (const trx of this.transaksiList) {
      if (trx.metode === 'TUNAI') {
        totalTunai += trx.totalTagihan;
      } else {
        totalQris += trx.totalTagihan;
      }
      totalPotongan += trx.totalDiskon;
    }

    return {
      jumlahNota: this.transaksiList.length,
      totalTunai,
      totalQris,
      totalOmzet: totalTunai + totalQris,
      totalPotongan,
      riwayatTerbaru: this.transaksiList.slice(0, 10),
    };
  }
}
