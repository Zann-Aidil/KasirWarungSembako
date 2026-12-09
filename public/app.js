const state = {
  barang: [],
  totalAsli: 0,
  keranjang: [],
  metode: 'TUNAI',
  uangDiterima: '',
  sedangMemuat: false,
  errorMuat: '',
};

const el = {
  tabKasir: document.getElementById('tab-kasir'),
  tabStok: document.getElementById('tab-stok'),
  panelKasir: document.getElementById('panel-kasir'),
  panelStok: document.getElementById('panel-stok'),
  cariBarang: document.getElementById('cari-barang'),
  filterKategori: document.getElementById('filter-kategori'),
  btnMuatUlang: document.getElementById('btn-muat-ulang'),
  statusKatalog: document.getElementById('status-katalog'),
  daftarBarang: document.getElementById('daftar-barang'),
  wadahKeranjang: document.getElementById('wadah-keranjang'),
  btnKosongkan: document.getElementById('btn-kosongkan'),
  nilaiKotor: document.getElementById('nilai-kotor'),
  nilaiDiskon: document.getElementById('nilai-diskon'),
  nilaiTotal: document.getElementById('nilai-total'),
  formBayar: document.getElementById('form-bayar'),
  grupUangTunai: document.getElementById('grup-uang-tunai'),
  inputUangTunai: document.getElementById('input-uang-tunai'),
  btnUangPas: document.getElementById('btn-uang-pas'),
  pesanBayar: document.getElementById('pesan-bayar'),
  btnSimpanNota: document.getElementById('btn-simpan-nota'),
  formTambahBarang: document.getElementById('form-tambah-barang'),
  kodeRakBaru: document.getElementById('kode-rak-baru'),
  pratinjauKodeRak: document.getElementById('pratinjau-kode-rak'),
  namaBarangBaru: document.getElementById('nama-barang-baru'),
  hargaBarangBaru: document.getElementById('harga-barang-baru'),
  stokBarangBaru: document.getElementById('stok-barang-baru'),
  pesanCrud: document.getElementById('pesan-crud'),
  tabelStokBody: document.getElementById('tabel-stok-body'),
  omzetShift: document.getElementById('omzet-shift'),
  detailShift: document.getElementById('detail-shift'),
  riwayatNotaList: document.getElementById('riwayat-nota-list'),
  modalStruk: document.getElementById('modal-struk'),
  isiStruk: document.getElementById('isi-struk'),
  btnCetakStruk: document.getElementById('btn-cetak-struk'),
  btnTutupStruk: document.getElementById('btn-tutup-struk'),
};

function formatRp(angka) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(angka);
}

function escapeHtml(teks) {
  return String(teks)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function terjemahkanPolaKlien(kodeMentah) {
  const kode = String(kodeMentah || '').trim().toUpperCase();
  const cocok = /^(SMB|KRP|MNM|BMB)-([A-Z0-9]{2,6})-(KG|LTR|PCS|RNT|DUS)$/.exec(kode);
  if (!cocok) {
    return {
      valid: false,
      teks: 'Format belum valid. Pakai pola [SMB|KRP|MNM|BMB]-[KODE]-[KG|LTR|PCS|RNT|DUS].',
    };
  }
  const kategori = {
    SMB: 'Sembako Pokok',
    KRP: 'Keripik & Makanan Ringan',
    MNM: 'Minuman Kemasan',
    BMB: 'Bumbu & Dapur',
  }[cocok[1]];
  const satuan = {
    KG: 'Kilogram (diskon 6% min 5 kg)',
    LTR: 'Liter (diskon 5% min 6 liter)',
    PCS: 'Bungkus/Pcs (diskon 8% min 10 pcs)',
    RNT: 'Renteng (diskon 7% min 3 renteng)',
    DUS: 'Dus Karton (diskon 10% min 2 dus)',
  }[cocok[3]];
  return { valid: true, teks: `${kategori}, satuan ${satuan}` };
}

function updatePratinjauKode() {
  const hasil = terjemahkanPolaKlien(el.kodeRakBaru.value);
  el.pratinjauKodeRak.textContent = hasil.teks;
  el.pratinjauKodeRak.className = `helper-text ${hasil.valid ? 'helper-ok' : 'helper-err'}`;
}

async function muatBarang() {
  state.sedangMemuat = true;
  state.errorMuat = '';
  renderKatalog();

  const params = new URLSearchParams({
    q: el.cariBarang.value.trim(),
    kategori: el.filterKategori.value,
  });

  try {
    const res = await fetch(`/api/barang?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`Server merespons status ${res.status}`);
    }
    const json = await res.json();
    state.barang = json.data;
    state.totalAsli = json.totalAsli;
  } catch (err) {
    state.errorMuat = `Gagal mengambil data barang dari server (${err.message}). Periksa koneksi lalu klik Coba Muat Ulang.`;
  } finally {
    state.sedangMemuat = false;
    renderKatalog();
    renderTabelStok();
  }
}

async function muatRingkasanShift() {
  try {
    const res = await fetch('/api/shift/ringkasan');
    if (!res.ok) return;
    const { data } = await res.json();
    el.omzetShift.textContent = `Omzet: ${formatRp(data.totalOmzet)}`;
    el.detailShift.innerHTML = `
      <div class="shift-stat"><span>Jumlah Nota</span><strong class="mono">${data.jumlahNota}</strong></div>
      <div class="shift-stat"><span>Masuk Tunai</span><strong class="mono">${formatRp(data.totalTunai)}</strong></div>
      <div class="shift-stat"><span>Masuk QRIS</span><strong class="mono">${formatRp(data.totalQris)}</strong></div>
      <div class="shift-stat"><span>Total Diskon Grosir</span><strong class="mono">${formatRp(data.totalPotongan)}</strong></div>
    `;
    if (data.riwayatTerbaru.length === 0) {
      el.riwayatNotaList.innerHTML = '<li class="muted">Belum ada nota transaksi pada shift ini.</li>';
    } else {
      el.riwayatNotaList.innerHTML = data.riwayatTerbaru
        .map(
          (n) => `
          <li class="history-item">
            <span><strong class="mono">${escapeHtml(n.nomorNota)}</strong> (${escapeHtml(n.metode)})</span>
            <span class="mono"><strong>${formatRp(n.totalTagihan)}</strong></span>
          </li>`
        )
        .join('');
    }
  } catch {
    el.riwayatNotaList.innerHTML = '<li class="muted">Gagal memuat ringkasan shift.</li>';
  }
}

function renderKatalog() {
  if (state.sedangMemuat) {
    el.statusKatalog.innerHTML =
      '<div class="alert-box alert-info">Memuat daftar barang warung dan aturan harga grosir...</div>';
    el.daftarBarang.innerHTML = '';
    return;
  }

  if (state.errorMuat) {
    el.statusKatalog.innerHTML = `
      <div class="alert-box alert-err" role="alert">
        <p style="margin:0 0 8px;">${escapeHtml(state.errorMuat)}</p>
        <button type="button" id="btn-retry-muat" class="btn-danger">Coba Muat Ulang</button>
      </div>`;
    document.getElementById('btn-retry-muat')?.addEventListener('click', muatBarang);
    el.daftarBarang.innerHTML = '';
    return;
  }

  if (state.totalAsli === 0) {
    el.statusKatalog.innerHTML = `
      <div class="empty-box">
        <p style="margin:0 0 8px;font-weight:700;">Belum ada barang terdaftar di warung</p>
        <p class="muted">Tambahkan barang pertama melalui menu Kelola Barang.</p>
      </div>`;
    el.daftarBarang.innerHTML = '';
    return;
  }

  if (state.barang.length === 0) {
    el.statusKatalog.innerHTML = `
      <div class="empty-box">
        <p style="margin:0 0 8px;font-weight:700;">Barang tidak ditemukan</p>
        <p class="muted">Tidak ada barang yang sesuai dengan filter atau kata kunci.</p>
        <button type="button" id="btn-reset-filter" class="btn-secondary" style="margin-top:10px;">Reset Filter</button>
      </div>`;
    document.getElementById('btn-reset-filter')?.addEventListener('click', () => {
      el.cariBarang.value = '';
      el.filterKategori.value = 'SEMUA';
      muatBarang();
    });
    el.daftarBarang.innerHTML = '';
    return;
  }

  el.statusKatalog.innerHTML = '';
  el.daftarBarang.innerHTML = state.barang
    .map((item) => {
      const diKeranjang = state.keranjang.find((k) => k.id === item.id)?.jumlah || 0;
      const sisa = item.stok - diKeranjang;
      let statusKelas = 'status-ok';
      let statusTeks = `Tersedia (${item.stok})`;
      if (item.stok <= 0) {
        statusKelas = 'status-err';
        statusTeks = 'Habis (0)';
      } else if (item.stok <= 5) {
        statusKelas = 'status-warn';
        statusTeks = `Menipis (${item.stok})`;
      }

      return `
        <li class="product-item">
          <div>
            <div class="product-top">
              <span class="sku-tag">${escapeHtml(item.kodeRak)}</span>
              <span class="status-badge ${statusKelas}">${statusTeks}</span>
            </div>
            <p class="product-name">${escapeHtml(item.namaBarang)}</p>
            <p class="product-meta">${escapeHtml(item.namaKategori)} | ${escapeHtml(item.keteranganAturan)}</p>
          </div>
          <div class="product-bottom">
            <div>
              <p class="price-text">${formatRp(item.hargaSatuan)} / ${escapeHtml(item.namaSatuan)}</p>
              ${diKeranjang > 0 ? `<p class="product-meta">Di nota: ${diKeranjang}</p>` : ''}
            </div>
            <button type="button" class="btn-primary btn-tambah" data-id="${item.id}" ${
        sisa <= 0 ? 'disabled' : ''
      }>
              ${sisa <= 0 ? 'Stok Penuh' : 'Tambah'}
            </button>
          </div>
        </li>`;
    })
    .join('');

  el.daftarBarang.querySelectorAll('.btn-tambah').forEach((btn) => {
    btn.addEventListener('click', () => tambahKeKeranjang(Number(btn.dataset.id)));
  });
}

function tambahKeKeranjang(id) {
  const barang = state.barang.find((b) => b.id === id);
  if (!barang || barang.stok <= 0) return;

  const ada = state.keranjang.find((k) => k.id === id);
  if (ada) {
    if (ada.jumlah >= barang.stok) return;
    ada.jumlah += 1;
  } else {
    state.keranjang.push({ ...barang, jumlah: 1 });
  }
  renderKatalog();
  renderKeranjang();
}

function hitungRingkasanKeranjang() {
  let totalKotor = 0;
  let totalDiskon = 0;
  const baris = state.keranjang.map((item) => {
    const kotor = item.hargaSatuan * item.jumlah;
    const dapatGrosir = item.jumlah >= item.minimalGrosir;
    const diskon = dapatGrosir ? Math.round((kotor * item.persenDiskon) / 100) : 0;
    const bersih = kotor - diskon;
    totalKotor += kotor;
    totalDiskon += diskon;
    return { ...item, kotor, diskon, bersih, dapatGrosir };
  });
  return {
    baris,
    totalKotor,
    totalDiskon,
    totalTagihan: totalKotor - totalDiskon,
  };
}

function renderKeranjang() {
  const { baris, totalKotor, totalDiskon, totalTagihan } = hitungRingkasanKeranjang();

  if (baris.length === 0) {
    el.wadahKeranjang.innerHTML = `
      <div class="empty-box">
        <p style="margin:0 0 6px;font-weight:700;">Nota belanja masih kosong</p>
        <p class="muted">Pilih barang dari daftar warung untuk mulai menghitung belanja.</p>
      </div>`;
  } else {
    el.wadahKeranjang.innerHTML = `
      <ul class="cart-list">
        ${baris
          .map(
            (b) => `
            <li class="cart-item">
              <div class="cart-row">
                <div>
                  <strong>${escapeHtml(b.namaBarang)}</strong>
                  <div class="product-meta">${escapeHtml(b.kodeRak)} | ${formatRp(b.hargaSatuan)}</div>
                </div>
                <button type="button" class="btn-secondary btn-small btn-hapus-item" data-id="${b.id}" aria-label="Hapus ${escapeHtml(b.namaBarang)}">Hapus</button>
              </div>
              <div class="cart-row">
                <div class="qty-controls">
                  <button type="button" class="qty-btn btn-kurang" data-id="${b.id}" aria-label="Kurangi ${escapeHtml(b.namaBarang)}">-</button>
                  <span class="mono" style="min-width:28px;text-align:center;font-weight:700;">${b.jumlah}</span>
                  <button type="button" class="qty-btn btn-tambah-qty" data-id="${b.id}" aria-label="Tambah ${escapeHtml(b.namaBarang)}">+</button>
                </div>
                <div style="text-align:right;">
                  <strong class="mono">${formatRp(b.bersih)}</strong>
                  ${b.dapatGrosir ? `<div class="helper-text helper-ok">Grosir -${b.persenDiskon}% (-${formatRp(b.diskon)})</div>` : ''}
                </div>
              </div>
            </li>`
          )
          .join('')}
      </ul>`;

    el.wadahKeranjang.querySelectorAll('.btn-kurang').forEach((b) =>
      b.addEventListener('click', () => ubahQty(Number(b.dataset.id), -1))
    );
    el.wadahKeranjang.querySelectorAll('.btn-tambah-qty').forEach((b) =>
      b.addEventListener('click', () => ubahQty(Number(b.dataset.id), 1))
    );
    el.wadahKeranjang.querySelectorAll('.btn-hapus-item').forEach((b) =>
      b.addEventListener('click', () => {
        state.keranjang = state.keranjang.filter((k) => k.id !== Number(b.dataset.id));
        renderKatalog();
        renderKeranjang();
      })
    );
  }

  el.nilaiKotor.textContent = formatRp(totalKotor);
  el.nilaiDiskon.textContent = `-${formatRp(totalDiskon)}`;
  el.nilaiTotal.textContent = formatRp(totalTagihan);

  const uang = Number(el.inputUangTunai.value || 0);
  if (baris.length === 0) {
    el.pesanBayar.innerHTML = '';
    el.btnSimpanNota.disabled = true;
    return;
  }

  if (state.metode === 'QRIS') {
    el.pesanBayar.innerHTML =
      '<div class="alert-box alert-ok">Pembayaran QRIS pas sesuai total tagihan.</div>';
    el.btnSimpanNota.disabled = false;
    return;
  }

  if (uang <= 0) {
    el.pesanBayar.innerHTML =
      '<div class="alert-box alert-err">Masukkan nominal uang tunai dari pembeli.</div>';
    el.btnSimpanNota.disabled = true;
  } else if (uang < totalTagihan) {
    el.pesanBayar.innerHTML = `<div class="alert-box alert-err">Uang tunai kurang ${formatRp(totalTagihan - uang)}.</div>`;
    el.btnSimpanNota.disabled = true;
  } else {
    el.pesanBayar.innerHTML = `<div class="alert-box alert-ok">Kembalian: ${formatRp(uang - totalTagihan)}</div>`;
    el.btnSimpanNota.disabled = false;
  }
}

function ubahQty(id, delta) {
  const target = state.keranjang.find((k) => k.id === id);
  const sumber = state.barang.find((b) => b.id === id);
  if (!target || !sumber) return;
  const baru = target.jumlah + delta;
  if (baru <= 0) {
    state.keranjang = state.keranjang.filter((k) => k.id !== id);
  } else if (baru <= sumber.stok) {
    target.jumlah = baru;
  }
  renderKatalog();
  renderKeranjang();
}

function renderTabelStok() {
  if (state.barang.length === 0) {
    el.tabelStokBody.innerHTML =
      '<tr><td colspan="5">Belum ada barang tersimpan.</td></tr>';
    return;
  }
  el.tabelStokBody.innerHTML = state.barang
    .map(
      (b) => `
      <tr>
        <td class="mono"><strong>${escapeHtml(b.kodeRak)}</strong></td>
        <td>
          <div><strong>${escapeHtml(b.namaBarang)}</strong></div>
          <div class="product-meta">${escapeHtml(b.namaKategori)}</div>
        </td>
        <td class="mono">${formatRp(b.hargaSatuan)}</td>
        <td class="mono">${b.stok}</td>
        <td>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn-secondary btn-small btn-tambah-stok" data-id="${b.id}">+10 Stok</button>
            <button type="button" class="btn-danger btn-small btn-hapus-barang" data-id="${b.id}">Hapus</button>
          </div>
        </td>
      </tr>`
    )
    .join('');

  el.tabelStokBody.querySelectorAll('.btn-tambah-stok').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const target = state.barang.find((b) => b.id === id);
      if (!target) return;
      const res = await fetch(`/api/barang/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stok: target.stok + 10 }),
      });
      if (res.ok) {
        await muatBarang();
      }
    })
  );

  el.tabelStokBody.querySelectorAll('.btn-hapus-barang').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const res = await fetch(`/api/barang/${id}`, { method: 'DELETE' });
      if (res.ok) {
        state.keranjang = state.keranjang.filter((k) => k.id !== id);
        await muatBarang();
        renderKeranjang();
      }
    })
  );
}

function bukaModalStruk(nota) {
  el.isiStruk.innerHTML = `
    <h3 id="judul-modal-struk" style="margin:0 0 6px;">Nota Penjualan Warung</h3>
    <p class="mono" style="margin:0 0 12px;font-size:0.85rem;">${escapeHtml(nota.nomorNota)} | ${new Date(nota.waktuIso).toLocaleString('id-ID')}</p>
    <ul style="list-style:none;padding:0;margin:0 0 12px;border-top:1px dashed #6c7a6f;border-bottom:1px dashed #6c7a6f;">
      ${nota.items
        .map(
          (i) => `
          <li style="display:flex;justify-content:space-between;padding:8px 0;">
            <span>${escapeHtml(i.namaBarang)} (${i.jumlah} x ${formatRp(i.hargaSatuan)})</span>
            <strong class="mono">${formatRp(i.subtotalBersih)}</strong>
          </li>`
        )
        .join('')}
    </ul>
    <div style="display:grid;gap:4px;font-size:0.95rem;">
      <div style="display:flex;justify-content:space-between;"><span>Total Tagihan</span><strong class="mono">${formatRp(nota.totalTagihan)}</strong></div>
      <div style="display:flex;justify-content:space-between;"><span>Bayar (${escapeHtml(nota.metode)})</span><span class="mono">${formatRp(nota.uangDiterima)}</span></div>
      <div style="display:flex;justify-content:space-between;"><span>Kembalian</span><strong class="mono">${formatRp(nota.kembalian)}</strong></div>
    </div>`;
  el.modalStruk.hidden = false;
  el.btnTutupStruk.focus();
}

function tutupModalStruk() {
  el.modalStruk.hidden = true;
}

el.tabKasir.addEventListener('click', () => {
  el.panelKasir.hidden = false;
  el.panelStok.hidden = true;
  el.tabKasir.classList.add('is-active');
  el.tabStok.classList.remove('is-active');
  el.tabKasir.setAttribute('aria-current', 'page');
  el.tabStok.removeAttribute('aria-current');
});

el.tabStok.addEventListener('click', () => {
  el.panelKasir.hidden = true;
  el.panelStok.hidden = false;
  el.tabStok.classList.add('is-active');
  el.tabKasir.classList.remove('is-active');
  el.tabStok.setAttribute('aria-current', 'page');
  el.tabKasir.removeAttribute('aria-current');
});

el.cariBarang.addEventListener('input', muatBarang);
el.filterKategori.addEventListener('change', muatBarang);
el.btnMuatUlang.addEventListener('click', muatBarang);
el.btnKosongkan.addEventListener('click', () => {
  state.keranjang = [];
  renderKatalog();
  renderKeranjang();
});

document.querySelectorAll('input[name="metode"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    state.metode = radio.value;
    el.grupUangTunai.hidden = state.metode === 'QRIS';
    renderKeranjang();
  });
});

el.inputUangTunai.addEventListener('input', renderKeranjang);
el.btnUangPas.addEventListener('click', () => {
  const { totalTagihan } = hitungRingkasanKeranjang();
  el.inputUangTunai.value = String(totalTagihan);
  renderKeranjang();
});

document.querySelectorAll('.btn-nominal').forEach((btn) => {
  btn.addEventListener('click', () => {
    el.inputUangTunai.value = btn.dataset.nominal;
    renderKeranjang();
  });
});

el.formBayar.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    metode: state.metode,
    uangDiterima: Number(el.inputUangTunai.value || 0),
    items: state.keranjang.map((k) => ({ id: k.id, jumlah: k.jumlah })),
  };

  try {
    const res = await fetch('/api/transaksi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      el.pesanBayar.innerHTML = `<div class="alert-box alert-err">${escapeHtml(json.error)}</div>`;
      return;
    }

    state.keranjang = [];
    el.inputUangTunai.value = '';
    await muatBarang();
    await muatRingkasanShift();
    renderKeranjang();
    bukaModalStruk(json.data);
  } catch (err) {
    el.pesanBayar.innerHTML = `<div class="alert-box alert-err">Gagal mengirim transaksi (${escapeHtml(err.message)}).</div>`;
  }
});

el.kodeRakBaru.addEventListener('input', updatePratinjauKode);

el.formTambahBarang.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.pesanCrud.innerHTML = '';

  const payload = {
    kodeRak: el.kodeRakBaru.value,
    namaBarang: el.namaBarangBaru.value,
    hargaSatuan: Number(el.hargaBarangBaru.value),
    stok: Number(el.stokBarangBaru.value),
  };

  try {
    const res = await fetch('/api/barang', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      el.pesanCrud.innerHTML = `<div class="alert-box alert-err">${escapeHtml(json.error)}</div>`;
      return;
    }

    el.pesanCrud.innerHTML = `<div class="alert-box alert-ok">Barang ${escapeHtml(json.data.kodeRak)} berhasil ditambahkan.</div>`;
    el.namaBarangBaru.value = '';
    await muatBarang();
  } catch (err) {
    el.pesanCrud.innerHTML = `<div class="alert-box alert-err">Gagal menyimpan barang (${escapeHtml(err.message)}).</div>`;
  }
});

el.btnCetakStruk.addEventListener('click', () => window.print());
el.btnTutupStruk.addEventListener('click', tutupModalStruk);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !el.modalStruk.hidden) {
    tutupModalStruk();
  }
});

updatePratinjauKode();
muatBarang();
muatRingkasanShift();
renderKeranjang();
