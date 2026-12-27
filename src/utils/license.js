// KhataPro Offline — Client-Side License Verification & One-Time Online Activation
// Desktop (Electron): uses privileged Node.js main process crypto + %APPDATA%/.../license.dat
// Android/Web fallback: uses Web Crypto API Ed25519 + persistent app storage

import { LICENSE_CONFIG, isLicenseConfigured } from "../config/licenseConfig.js";

const WEB_TOKEN_KEY = "khatapro_signed_license_v1";
const WEB_DEVICE_KEY = "khatapro_device_id_v1";

function b64ToBytes(b64) {
  const clean = b64.replace(/\s+/g, "");
  const bin = atob(clean);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function b64UrlToBytes(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  return b64ToBytes(padded + "=".repeat(padLen));
}

async function sha256Hex(text) {
  const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

export async function getDeviceId() {
  if (window.khataDesktop?.getDeviceId) {
    return await window.khataDesktop.getDeviceId();
  }
  let stored = localStorage.getItem(WEB_DEVICE_KEY);
  if (stored) return stored;

  const seed = [
    navigator.userAgent,
    navigator.language,
    screen.width,
    screen.height,
    screen.colorDepth,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    crypto.getRandomValues ? Array.from(crypto.getRandomValues(new Uint8Array(12))).join("-") : String(Date.now())
  ].join("|");

  const hex = (await sha256Hex(`khatapro-web:${seed}`)).slice(0, 32);
  stored = `KP-MOB-${hex.slice(0, 8)}-${hex.slice(8, 16)}-${hex.slice(16, 24)}-${hex.slice(24, 32)}`;
  localStorage.setItem(WEB_DEVICE_KEY, stored);
  return stored;
}

async function verifyWebToken(token, deviceId) {
  if (!token || typeof token !== "string") {
    return { valid: false, reason: "missing", deviceId };
  }
  const parts = token.trim().split(".");
  if (parts.length !== 2) {
    return { valid: false, reason: "invalid_format", deviceId };
  }

  try {
    const payloadBytes = b64UrlToBytes(parts[0]);
    const sigBytes = b64UrlToBytes(parts[1]);
    const pubSpki = b64ToBytes(LICENSE_CONFIG.PUBLIC_KEY_SPKI_B64);

    const key = await window.crypto.subtle.importKey(
      "spki",
      pubSpki,
      { name: "Ed25519" },
      false,
      ["verify"]
    );
    const ok = await window.crypto.subtle.verify({ name: "Ed25519" }, key, sigBytes, payloadBytes);
    if (!ok) return { valid: false, reason: "invalid_signature", deviceId };

    const payload = JSON.parse(new TextDecoder().decode(payloadBytes));
    if (payload.deviceId !== deviceId) {
      return { valid: false, reason: "device_mismatch", deviceId };
    }
    if (payload.expiresAt && new Date(payload.expiresAt).getTime() < Date.now()) {
      return { valid: false, reason: "expired", deviceId, payload };
    }
    return { valid: true, reason: "ok", deviceId, payload };
  } catch {
    return { valid: false, reason: "invalid_token", deviceId };
  }
}

export async function checkSavedLicense() {
  if (!LICENSE_CONFIG.ENFORCE_LICENSE) {
    return { valid: true, bypass: true, deviceId: await getDeviceId(), payload: null };
  }
  if (!isLicenseConfigured()) {
    const deviceId = await getDeviceId();
    return { valid: false, reason: "not_configured", deviceId };
  }

  if (window.khataDesktop?.getLicenseStatus) {
    return await window.khataDesktop.getLicenseStatus();
  }

  const deviceId = await getDeviceId();
  const token = localStorage.getItem(WEB_TOKEN_KEY);
  return await verifyWebToken(token, deviceId);
}

export async function activateLicenseOnline(rawKey) {
  const licenseKey = String(rawKey || "").trim().toUpperCase();
  if (licenseKey.length < 6) {
    return { ok: false, message: "Please enter a valid license key." };
  }
  if (!isLicenseConfigured()) {
    return {
      ok: false,
      message: "License server is not configured yet. Set ACTIVATE_URL and PUBLIC_KEY_SPKI_B64 in src/config/licenseConfig.js and electron/license.js."
    };
  }

  const deviceId = await getDeviceId();
  let res;
  try {
    res = await fetch(LICENSE_CONFIG.ACTIVATE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        licenseKey,
        deviceId,
        appVersion: LICENSE_CONFIG.APP_VERSION
      })
    });
  } catch {
    return {
      ok: false,
      message: "Internet connection is required for first-time activation. Please connect once and try again."
    };
  }

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok || !data?.token) {
    return {
      ok: false,
      code: data?.code || "activation_failed",
      message: data?.message || "Could not activate this license key."
    };
  }

  // Verify the server's Ed25519 signature locally before trusting or saving it
  if (window.khataDesktop?.saveLicenseToken) {
    const saved = await window.khataDesktop.saveLicenseToken(data.token);
    if (!saved?.valid) {
      return {
        ok: false,
        message: `Signature verification failed (${saved?.reason || "invalid_token"}). Ensure Public Key matches server Private Key.`
      };
    }
    return { ok: true, status: saved };
  }

  const verified = await verifyWebToken(data.token, deviceId);
  if (!verified.valid) {
    return {
      ok: false,
      message: `Signature verification failed (${verified.reason}).`
    };
  }
  localStorage.setItem(WEB_TOKEN_KEY, data.token);
  return { ok: true, status: verified };
}

export function maskLicenseKey(key) {
  if (!key || key.length < 8) return "—";
  return `${key.slice(0, 7)}-••••-${key.slice(-4)}`;
}
