# KhataPro Offline — APK & Laptop App Kit

Yeh **100% offline** Khata, Billing (POS), Stock, Suppliers, aur Expense management system hai. Saara data device ke andar locally store hota hai (koi cloud ya internet required nahi).

## Option 1: Direct Use (Zero Install)
`www/index.html` (ya `khata-pro-offline.html`) ko kisi bhi phone ya laptop par open karein — seedha chalega!

## Option 2: GitHub Actions se APK aur Windows `.exe` banana
1. GitHub par ek **new repository** banayein (e.g. `khatapro-offline`).
2. Is folder ki saari files (including hidden `.github/` folder) repo mein upload/push karein.
3. GitHub repo mein **Actions** tab kholein:
   - **Build Android APK** workflow automatically chalega → finish hone par `KhataPro-Offline-Android-APK` download karein.
   - **Build Windows Laptop App** workflow chalega → finish hone par `KhataPro-Offline-Windows-EXE` (installer + portable `.exe`) download karein.

## Data Backup
Settings → **Download Full JSON Backup** se periodic backup save karte rahein taake phone/laptop change hone par data safely restore ho sake.
