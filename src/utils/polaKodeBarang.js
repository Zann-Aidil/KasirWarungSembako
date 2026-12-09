const PETA_KATEGORI = {
  SMB: 'Sembako Pokok',
  KRP: 'Keripik & Makanan Ringan',
  MNM: 'Minuman Kemasan',
  BMB: 'Bumbu & Dapur',
};

const ATURAN_SATUAN = {
  KG: { namaSatuan: 'Kilogram', jenisJual: 'Eceran / Timbang', minimalGrosir: 5, persenDiskon: 6 },
  LTR: { namaSatuan: 'Liter', jenisJual: 'Eceran Botol/Pouch', minimalGrosir: 6, persenDiskon: 5 },
  PCS: { namaSatuan: 'Bungkus / Pcs', jenisJual: 'Eceran Satuan', minimalGrosir: 10, persenDiskon: 8 },
  RNT: { namaSatuan: 'Renteng', jenisJual: 'Grosir Renteng', minimalGrosir: 3, persenDiskon: 7 },
  DUS: { namaSatuan: 'Dus Karton', jenisJual: 'Grosir Dus', minimalGrosir: 2, persenDiskon: 10 },
};

export function terjemahkanKodeBarang(kodeMentah) {
  const kodeRak = String(kodeMentah || '').trim().toUpperCase();
  const cocok = /^(SMB|KRP|MNM|BMB)-([A-Z0-9]{2,6})-(KG|LTR|PCS|RNT|DUS)$/.exec(kodeRak);
  if (!cocok) {
    throw new Error(
      `Kode rak "${kodeMentah}" tidak sesuai pola. Gunakan format [SMB|KRP|MNM|BMB]-[KODE]-[KG|LTR|PCS|RNT|DUS].`
    );
  }

  const kodeKategori = cocok[1];
  const kodeItem = cocok[2];
  const kodeSatuan = cocok[3];
  const aturan = ATURAN_SATUAN[kodeSatuan];

  return {
    kodeRak,
    kodeKategori,
    namaKategori: PETA_KATEGORI[kodeKategori],
    kodeItem,
    kodeSatuan,
    namaSatuan: aturan.namaSatuan,
    jenisJual: aturan.jenisJual,
    minimalGrosir: aturan.minimalGrosir,
    persenDiskon: aturan.persenDiskon,
    keteranganAturan: `Potongan ${aturan.persenDiskon}% otomatis mulai ${aturan.minimalGrosir} ${aturan.namaSatuan}`,
  };
}

export function lengkapiInfoBarang(barang) {
  const info = terjemahkanKodeBarang(barang.kodeRak);
  return {
    ...barang,
    ...info,
  };
}

export function hitungBarisBelanja(barang, jumlahInput) {
  const info = terjemahkanKodeBarang(barang.kodeRak);
  const jumlah = Math.max(0, Math.floor(Number(jumlahInput)));
  const subtotalKotor = barang.hargaSatuan * jumlah;
  const dapatHargaGrosir = jumlah >= info.minimalGrosir;
  const persenDiskon = dapatHargaGrosir ? info.persenDiskon : 0;
  const potonganGrosir = Math.round((subtotalKotor * persenDiskon) / 100);
  const subtotalBersih = subtotalKotor - potonganGrosir;

  return {
    id: barang.id,
    kodeRak: info.kodeRak,
    namaBarang: barang.namaBarang,
    namaKategori: info.namaKategori,
    namaSatuan: info.namaSatuan,
    jenisJual: info.jenisJual,
    jumlah,
    hargaSatuan: barang.hargaSatuan,
    subtotalKotor,
    persenDiskon,
    potonganGrosir,
    subtotalBersih,
    dapatHargaGrosir,
  };
}

export function hitungNotaTransaksi(barisList, metode, uangDiterimaInput) {
  const rincian = barisList.filter((item) => item.jumlah > 0);
  if (rincian.length === 0) {
    return {
      valid: false,
      pesanError: 'Daftar belanja masih kosong. Pilih barang terlebih dahulu.',
      totalKotor: 0,
      totalDiskon: 0,
      totalTagihan: 0,
      metode,
      uangDiterima: 0,
      kembalian: 0,
      rincian: [],
    };
  }

  const totalKotor = rincian.reduce((sum, item) => sum + item.subtotalKotor, 0);
  const totalDiskon = rincian.reduce((sum, item) => sum + item.potonganGrosir, 0);
  const totalTagihan = totalKotor - totalDiskon;

  if (metode === 'QRIS') {
    return {
      valid: true,
      pesanError: '',
      totalKotor,
      totalDiskon,
      totalTagihan,
      metode: 'QRIS',
      uangDiterima: totalTagihan,
      kembalian: 0,
      rincian,
    };
  }

  const uangDiterima = Number(uangDiterimaInput);
  if (!Number.isFinite(uangDiterima) || uangDiterima <= 0) {
    return {
      valid: false,
      pesanError: 'Masukkan nominal uang tunai yang dibayarkan pembeli.',
      totalKotor,
      totalDiskon,
      totalTagihan,
      metode: 'TUNAI',
      uangDiterima: 0,
      kembalian: 0,
      rincian,
    };
  }

  if (uangDiterima < totalTagihan) {
    const kurang = totalTagihan - uangDiterima;
    return {
      valid: false,
      pesanError: `Uang tunai kurang Rp${kurang.toLocaleString('id-ID')}. Tambah nominal atau pilih QRIS.`,
      totalKotor,
      totalDiskon,
      totalTagihan,
      metode: 'TUNAI',
      uangDiterima,
      kembalian: 0,
      rincian,
    };
  }

  return {
    valid: true,
    pesanError: '',
    totalKotor,
    totalDiskon,
    totalTagihan,
    metode: 'TUNAI',
    uangDiterima,
    kembalian: uangDiterima - totalTagihan,
    rincian,
  };
}
