import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KasirWarungStore } from './store/kasirStore.js';
import {
  hitungBarisBelanja,
  hitungNotaTransaksi,
  lengkapiInfoBarang,
  terjemahkanKodeBarang,
} from './utils/polaKodeBarang.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

export function buatApp(store = new KasirWarungStore()) {
  const app = express();
  app.use(express.json());
  app.use(express.static(PUBLIC_DIR));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      penyimpanan: process.env.MYSQL_HOST ? 'mysql-konfigurasi' : 'memori-lokal',
    });
  });

  app.get('/api/barang', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const kategori = String(req.query.kategori || 'SEMUA').toUpperCase();

    const daftar = store
      .semuaBarang()
      .map(lengkapiInfoBarang)
      .filter((item) => {
        const cocokKategori = kategori === 'SEMUA' || item.kodeKategori === kategori;
        const cocokCari =
          q === '' ||
          item.namaBarang.toLowerCase().includes(q) ||
          item.kodeRak.toLowerCase().includes(q);
        return cocokKategori && cocokCari;
      });

    res.json({
      totalAsli: store.semuaBarang().length,
      data: daftar,
    });
  });

  app.post('/api/barang', (req, res) => {
    try {
      const info = terjemahkanKodeBarang(req.body.kodeRak);
      const barangBaru = store.tambahBarang({
        kodeRak: info.kodeRak,
        namaBarang: req.body.namaBarang,
        hargaSatuan: req.body.hargaSatuan,
        stok: req.body.stok,
      });
      res.status(201).json({ data: lengkapiInfoBarang(barangBaru) });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.put('/api/barang/:id', (req, res) => {
    try {
      const diperbarui = store.perbaruiBarang(req.params.id, {
        namaBarang: req.body.namaBarang,
        hargaSatuan: req.body.hargaSatuan,
        stok: req.body.stok,
      });
      res.json({ data: lengkapiInfoBarang(diperbarui) });
    } catch (err) {
      const kodeStatus = err.message.includes('tidak ditemukan') ? 404 : 400;
      res.status(kodeStatus).json({ error: err.message });
    }
  });

  app.delete('/api/barang/:id', (req, res) => {
    try {
      const terhapus = store.hapusBarang(req.params.id);
      res.json({ data: terhapus });
    } catch (err) {
      res.status(404).json({ error: err.message });
    }
  });

  app.post('/api/transaksi', (req, res) => {
    try {
      const itemsInput = Array.isArray(req.body.items) ? req.body.items : [];
      const metode = req.body.metode === 'QRIS' ? 'QRIS' : 'TUNAI';
      const uangDiterima = Number(req.body.uangDiterima || 0);

      const barisBelanja = itemsInput.map((item) => {
        const barang = store.cariBarangById(item.id);
        if (!barang) {
          throw new Error(`Barang dengan ID ${item.id} tidak ditemukan.`);
        }
        return hitungBarisBelanja(barang, item.jumlah);
      });

      const hasil = hitungNotaTransaksi(barisBelanja, metode, uangDiterima);
      if (!hasil.valid) {
        return res.status(400).json({ error: hasil.pesanError });
      }

      const nota = store.catatTransaksi(hasil);
      return res.status(201).json({ data: nota });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/shift/ringkasan', (_req, res) => {
    res.json({ data: store.ringkasanShift() });
  });

  return app;
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  const port = Number(process.env.PORT || 3000);
  const app = buatApp();
  app.listen(port, () => {
    console.log(`Server Kasir Warung Sembako berjalan di http://localhost:${port}`);
  });
}
