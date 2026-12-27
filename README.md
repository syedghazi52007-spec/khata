# KhataPro Offline v2 — Modular React + Vite + Electron + Capacitor

Yeh **proper multi-file, modular architecture** project hai (koi single monolithic `index.html` nahi!) jo chhote / low-RAM laptops par bhi tez chalta hai aur **100% empty fresh install** ke sath aata hai.

## Folder Structure
- `src/data/` — Schema (`makeEmptyState`), constants, localStorage persistence & CSV/JSON exports
- `src/utils/` — Formatting, EN/UR dual search, khata ledger math, WhatsApp phone normalizer & utility bill regex parser
- `src/components/` — Icons, Frosted Sidebar, Global Topbar Search, Modal, Toast, Interactive SalesChart, Custom WhatsApp Modal
- `src/pages/` — Dashboard, Invoice Builder, Customers/Khata, Stock, Suppliers, Utility Bills, Expenses, Bills History, Settings
- `src/styles/` — Blue & White 3D glassmorphism design tokens & responsive layout
- `electron/` — Proper installable Windows Desktop App (NSIS installer, single-instance lock, icon, preload)
- `.github/workflows/` — Auto-build **Android APK** & **Windows Desktop Installer**

## Local Development (Optional)
```bash
npm install
npm run dev          # Browser dev server
npm run desktop:dev  # Electron desktop preview
npm run build        # Production build (dist/)
npm run build:win    # Build Windows NSIS Desktop Installer
```

## GitHub Actions (APK + Windows Desktop Installer)
1. Is folder ki saari files (including `.github/`) apni GitHub repo mein push karein.
2. **Actions** tab mein:
   - **Build Android APK** → `KhataPro-Offline-Android-APK`
   - **Build Windows Desktop App** → `KhataPro-Offline-Desktop-Installer`
