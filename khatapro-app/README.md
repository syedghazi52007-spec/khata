# KhataPro Offline (v2.0 — Single-Device Licensed Edition)

Modular React + Vite + Electron (Windows Desktop NSIS) + Capacitor (Android APK) offline shop khata, billing, stock, suppliers, expenses, utility bills, and 1-click WhatsApp reminder app — protected by **One-Time Online Activation + Ed25519 Signed Offline License Lock** on **Supabase Free Tier**.

---

## Quick Supabase Setup (One-Time Online Single-Device Lock)

### Step 1: Create Supabase Project
1. Go to [supabase.com](https://supabase.com), sign in, and create a free project (commercial use is allowed on Supabase Free Tier).
2. Open **SQL Editor -> New Query**, paste the entire contents of `supabase/schema.sql`, and click **Run**.
   - This creates the `public.licenses` table with **Row Level Security (RLS)** enabled and zero public access, plus the atomic `activate_license_atomic()` function.

### Step 2: Generate Ed25519 Keypair & License Keys
Run on your PC (Node.js 18+ required, zero npm installs needed):
```bash
node scripts/generate-ed25519-keys.mjs 10
```
This prints three things:
1. **PUBLIC KEY** (safe to embed in the app)
2. **PRIVATE KEY** (KEEP SECRET — never share or put inside the app!)
3. **SQL INSERT** statement with 10 random single-use keys (`KP-XXXX-XXXX-XXXX`)

Paste the **SQL INSERT** into Supabase **SQL Editor -> Run**.

### Step 3: Deploy the `activate` Edge Function
1. Install Supabase CLI (or use the Supabase Dashboard Edge Functions editor):
   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase secrets set LICENSE_PRIVATE_KEY_PKCS8="PASTE_YOUR_PRIVATE_KEY_HERE"
   npx supabase functions deploy activate --no-verify-jwt
   ```
   *(We use `--no-verify-jwt` because the app authenticates using the single-use license key + atomic SQL lock + Ed25519 signature, not a Supabase user login.)*

### Step 4: Configure the App (Public Values Only)
1. Copy your **Edge Function URL**:
   `https://YOUR_PROJECT_REF.supabase.co/functions/v1/activate`
2. Open **`src/config/licenseConfig.js`** and paste:
   - `ACTIVATE_URL`
   - `PUBLIC_KEY_SPKI_B64`
3. Open **`electron/license.js`** and paste the exact same `PUBLIC_KEY_SPKI_B64`.

### Step 5: Build Desktop `.exe` & Android `.apk`
Push to GitHub — the included workflows `.github/workflows/build-desktop.yml` and `.github/workflows/build-apk.yml` automatically build:
- **Windows Desktop Installer (NSIS `.exe`)** with single-instance lock, Desktop/Start Menu shortcuts, `asar: true`, and DevTools disabled in production.
- **Android APK**.

Or locally on Windows:
```bash
npm install
npm run build:win
```

---

## How the Security Works
- **Atomic single-device lock:** `FOR UPDATE` row locking in Postgres prevents two devices from claiming the same key at the same time.
- **Zero public database access:** RLS is ON with no public policies. Only the Edge Function (`service_role`) can touch `public.licenses`.
- **Cryptographic Ed25519 signature:** Server signs `{ key, deviceId, expiresAt }` with a private key that never leaves Supabase. The app verifies it offline using the public key.
- **Hardware Device ID + `license.dat`:** On Windows Desktop, the real `MachineGuid` is SHA-256 hashed, and the signed token is stored in `%APPDATA%\KhataPro Offline\license.dat` (outside browser `localStorage`).
- **Offline forever after activation:** Internet is needed only once on first launch. Daily khata/billing works 100% offline.

---

## Admin Commands (Supabase SQL Editor)
- **Revoke a leaked key:**
  ```sql
  update public.licenses set status = 'revoked' where license_key = 'KP-XXXX-XXXX-XXXX';
  ```
- **Reset a key if a legitimate buyer changes laptop:**
  ```sql
  update public.licenses set status = 'unused', device_id = null, activated_at = null
  where license_key = 'KP-XXXX-XXXX-XXXX';
  ```
