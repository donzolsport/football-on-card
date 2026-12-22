# Football on Card (Android & iOS App)

Aplikasi mobile **Football on Card** dibungkus menggunakan **Capacitor** (Android & iOS sekaligus) dengan **14 kategori sepak bola 100% bebas hak cipta & merek**, berjalan offline penuh untuk mode Solo/Career/Daily/Same Phone, dan mendukung **Online Room** lintas perangkat via **Supabase Realtime Presence**.

---

## Struktur Proyek

- `www/index.html` — Game utama (14 kategori, mobile safe-area, haptic feedback, tombol Back Android, dan Online Room)
- `www/config.js` — Konfigurasi kunci Supabase untuk fitur Online Room
- `www/room-adapter.js` — Adapter room multiplayer realtime (Supabase Realtime Presence + mode tes lokal)
- `www/vendor/supabase.min.js` — SDK Supabase lokal (tidak butuh CDN agar mode offline selalu aman)
- `assets/` — Ikon aplikasi (`1024x1024`) dan splash screen (`2732x2732`)
- `android/` — Proyek native Android Studio
- `ios/` — Proyek native Xcode

---

## 1. Mengaktifkan Fitur Online Room (Gratis via Supabase)

Fitur **Online Room** tidak membutuhkan tabel database atau server backend tambahan — cukup memakai **Supabase Realtime Presence** (paket gratis Supabase mendukung hingga 200 koneksi bersamaan).

1. Daftar / login gratis di [supabase.com](https://supabase.com) dan buat proyek baru (misalnya `football-on-card`).
2. Masuk ke **Project Settings → API**.
3. Salin **Project URL** dan **anon / public key**.
4. Buka file `www/config.js`, lalu tempel kedua nilai tersebut:
   ```js
   window.FOC_CONFIG = {
     SUPABASE_URL: "https://xxxxxxx.supabase.co",
     SUPABASE_ANON_KEY: "eyJhbGciOi..."
   };
   ```
5. Sinkronkan ke proyek Android & iOS:
   ```bash
   npm run sync
   ```

> **Tip Tes Cepat di Browser (Tanpa Supabase):**
> Ubah `LOCAL_TEST_MODE: true` di `www/config.js`, jalankan `npx serve www`, buka 2 tab browser, buat room di tab 1, lalu join kodenya di tab 2.

---

## 2. Build & Jalankan di Android (APK / Google Play)

### Cara Cepat Tanpa Android Studio (Sudah Terpasang di Mac Ini)
```bash
npm run build:android
```
Hasil APK siap install langsung keluar di `dist/Football-on-Card.apk` — tinggal kirim ke HP Android (lewat WhatsApp/Telegram/Google Drive/kabel USB) lalu install!

### Atau via Android Studio (Untuk AAB Google Play)
1. Buka proyek Android di Android Studio:
   ```bash
   npm run open:android
   ```
2. Tunggu proses *Gradle Sync* selesai.
3. Untuk langsung tes di HP Android (aktif USB Debugging) atau Emulator, klik tombol **Run ▶**.
4. Untuk ekspor file rilis:
   - **APK (tes langsung):** menu `Build → Build Bundle(s) / APK(s) → Build APK(s)`
   - **AAB (upload Google Play):** menu `Build → Generate Signed Bundle / APK → Android App Bundle`

---

## 3. Build & Jalankan di iOS (iPhone / App Store)

### Cara Cloud Otomatis (Tanpa Install Xcode di Mac)
Proyek ini sudah dilengkapi workflow GitHub Actions di `.github/workflows/build-mobile.yml`:
1. Push folder proyek ini ke repository GitHub (bisa private).
2. Buka tab **Actions → Build Android & iOS Apps → Run workflow**.
3. Tunggu selesai, lalu unduh artefak **Football-on-Card-iOS-IPA** dan **Football-on-Card-Android-APK**.

### Cara Lokal via Xcode (Untuk TestFlight / App Store)
1. Install **Xcode** dari Mac App Store, lalu buka proyek iOS:
   ```bash
   npm run open:ios
   ```
2. Di Xcode, pilih target **App** → tab **Signing & Capabilities** → pilih **Team** (Apple ID / Apple Developer account).
3. Pilih iPhone Simulator atau iPhone asli, lalu klik **Run ▶**.
4. Untuk rilis ke TestFlight / App Store: menu `Product → Archive → Distribute App`.

---

## 4. Kalau Mengedit Game di `www/index.html`

Setiap kali selesai mengubah file di folder `www/`, cukup jalankan:
```bash
npm run sync
```
Perubahan akan otomatis tersalin ke proyek `android/` dan `ios/`.
