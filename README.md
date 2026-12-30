# Pinecrest Plow ❄️🚜

[![Build Android APK](https://github.com/aslleonardo/Snow/actions/workflows/android-apk.yml/badge.svg)](https://github.com/aslleonardo/Snow/actions/workflows/android-apk.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Godot Engine 4.3](https://img.shields.io/badge/Godot-4.3-blue.svg)](https://godotengine.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-React-blue)](https://www.typescriptlang.org/)

**Pinecrest Plow** adalah game simulasi bajak salju 3D bergaya *cozy arcade* yang dikembangkan untuk **Web (PWA)**, **Android Native (Capacitor & Godot 4)**, dengan simulasi salju real-time berbasis GPU *shader*, fisika *drift* arcade, sistem audio prosedural Web Audio API, serta Kampanye Musim.

---

## 🎮 Fitur Utama

- **Simulasi Salju Real-Time**: Jalanan desa alpine yang tertutup salju tebal akan terkikis secara dinamis saat truk bajak Anda melintas, membuka aspal basah dan membentuk gundukan di sisi bilah bajak.
- **Dua Engine Pilihan**:
  1. **Web & PWA / Android APK (React + Three.js)**: Mendukung WebGL, kontrol sentuh adaptif, audio sintetis ber-limiter, dan penyimpanan cloud Firebase.
  2. **Proyek Godot 4 Native (`/godot_project/`)**: Siap diimpor ke Godot 4.3+ untuk performa 60 FPS native di PC dan Android APK.
- **Mode Permainan Beragam**: *Shift Badai* (naik level badai), *Zen Santai* (bebas tanpa batas waktu), *Time Attack* (kejar medali Emas/Perak/Perunggu), dan *Kampanye Musim* (7 hari badai beruntun dengan tantangan unik).
- **Garasi & Kustomisasi**: Upgrade lebar bilah bajak, tenaga mesin, ban salju, penabur garam, pilihan warna cat truk, dan aksesoris (tanduk rusa, karangan bunga, lampu bar).
- **Audio Sintetis Prosedural**: Tanpa file audio eksternal — menggunakan Web Audio API (untuk Web) dan `AudioServer` (untuk Godot 4) dengan efek deru mesin, *snow crunch*, klakson, dan musik lo-fi *Cozy Alpine*.

---

## 🚀 Cara Menjalankan Proyek (Web)

1. Pastikan **Node.js** (v18+) terinstal di komputer Anda.
2. Clone repositori ini dan instal dependensi:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Jalankan server pengembangan lokal:
   ```bash
   npm run dev
   ```
4. Buka `http://localhost:3000` di browser Anda.

---

## 🌲 Struktur Direktori Repositori

```text
├── src/                  # Aplikasi Web React + Three.js
│   ├── game/             # Engine game 3D, fisika truk, audio, & save cloud
│   └── components/       # Antarmuka HUD, Garasi, Pengaturan, & Papan Skor
├── godot_project/        # Proyek alternatif Godot 4.3 Native
│   ├── scenes/           # Main scene utama
│   ├── scripts/          # Skrip GDScript (Truck, SnowSystem, HUD, AudioManager)
│   └── shaders/          # Shader GLSL deformasi salju
├── android/              # Proyek pembungkus Capacitor untuk Android APK
└── .github/workflows/    # Automasi GitHub Actions untuk Build APK otomatis
```

---

## 📱 Build APK Android via GitHub Actions

Repositori ini dilengkapi dengan pipeline CI/CD GitHub Actions (`.github/workflows/android-apk.yml`). Setiap kali Anda melakukan `git push` ke branch utama, GitHub akan otomatis mengompilasi web app, menyinkronkan Capacitor, dan merakit file **`app-debug.apk`** yang dapat diunduh langsung dari tab *Actions* di GitHub.

---

## 📜 Lisensi

Proyek ini bersifat open-source di bawah lisensi [MIT](LICENSE). Silakan gunakan, modifikasi, dan kembangkan!
