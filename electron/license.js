// KhataPro Offline — Electron Main Process Native Hardware Lock & Ed25519 Verifier
// Runs inside privileged Node.js main process (outside DevTools / browser localStorage).

const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execSync } = require("child_process");

// IMPORTANT: Paste the EXACT SAME Ed25519 PUBLIC KEY (SPKI Base64) here as in src/config/licenseConfig.js
// Never put your private key here!
const PUBLIC_KEY_SPKI_B64 = "MCowBQYDK2VwAyEAS8UrE7lH0B8Yo/pwnZzfvOq7oDNJlsMcU7mDMvMrUtM=";
const ENFORCE_LICENSE = true;
const DEVICE_SALT = "khatapro-offline-hw-lock-v1";

let cachedDeviceId = null;

function readRawMachineId() {
  try {
    if (process.platform === "win32") {
      const out = execSync(
        'reg query "HKLM\\SOFTWARE\\Microsoft\\Cryptography" /v MachineGuid',
        { encoding: "utf8", timeout: 4000, windowsHide: true }
      );
      const m = out.match(/MachineGuid\s+REG_SZ\s+([A-Za-z0-9-]+)/i);
      if (m && m[1]) return m[1].trim();
    } else if (process.platform === "darwin") {
      const out = execSync(
        "ioreg -rd1 -c IOPlatformExpertDevice | grep IOPlatformUUID",
        { encoding: "utf8", timeout: 4000 }
      );
      const m = out.match(/"IOPlatformUUID"\s*=\s*"([^"]+)"/);
      if (m && m[1]) return m[1].trim();
    } else {
      for (const p of ["/etc/machine-id", "/var/lib/dbus/machine-id"]) {
        if (fs.existsSync(p)) {
          const val = fs.readFileSync(p, "utf8").trim();
          if (val) return val;
        }
      }
    }
  } catch {
    // Fallback below if registry/command is restricted
  }
  const cpus = os.cpus();
  return [
    os.hostname(),
    process.platform,
    process.arch,
    cpus && cpus[0] ? cpus[0].model : "cpu"
  ].join("|");
}

function getDeviceId() {
  if (cachedDeviceId) return cachedDeviceId;
  const raw = readRawMachineId();
  const digest = crypto
    .createHash("sha256")
    .update(`${DEVICE_SALT}:${raw}`)
    .digest("hex")
    .toUpperCase()
    .slice(0, 32);
  cachedDeviceId = `KP-DEV-${digest.slice(0, 8)}-${digest.slice(8, 16)}-${digest.slice(16, 24)}-${digest.slice(24, 32)}`;
  return cachedDeviceId;
}

function getLicenseFilePath(app) {
  return path.join(app.getPath("userData"), "license.dat");
}

function b64UrlToBuffer(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + "=".repeat(padLen), "base64");
}

function verifyTokenString(token) {
  if (!ENFORCE_LICENSE) {
    return { valid: true, bypass: true, deviceId: getDeviceId(), payload: null };
  }
  if (!PUBLIC_KEY_SPKI_B64 || PUBLIC_KEY_SPKI_B64.includes("REPLACE_WITH_YOUR_")) {
    return { valid: false, reason: "not_configured", deviceId: getDeviceId() };
  }
  if (!token || typeof token !== "string") {
    return { valid: false, reason: "missing", deviceId: getDeviceId() };
  }

  const parts = token.trim().split(".");
  if (parts.length !== 2) {
    return { valid: false, reason: "invalid_format", deviceId: getDeviceId() };
  }

  try {
    const payloadBytes = b64UrlToBuffer(parts[0]);
    const sigBytes = b64UrlToBuffer(parts[1]);

    const pubKey = crypto.createPublicKey({
      key: Buffer.from(PUBLIC_KEY_SPKI_B64.replace(/\s+/g, ""), "base64"),
      format: "der",
      type: "spki"
    });

    const isAuthentic = crypto.verify(null, payloadBytes, pubKey, sigBytes);
    if (!isAuthentic) {
      return { valid: false, reason: "invalid_signature", deviceId: getDeviceId() };
    }

    const payload = JSON.parse(payloadBytes.toString("utf8"));
    const currentDeviceId = getDeviceId();

    if (payload.deviceId !== currentDeviceId) {
      return { valid: false, reason: "device_mismatch", deviceId: currentDeviceId };
    }

    if (payload.expiresAt && new Date(payload.expiresAt).getTime() < Date.now()) {
      return { valid: false, reason: "expired", deviceId: currentDeviceId, payload };
    }

    return { valid: true, reason: "ok", deviceId: currentDeviceId, payload };
  } catch {
    return { valid: false, reason: "invalid_token", deviceId: getDeviceId() };
  }
}

function getLicenseStatus(app) {
  const filePath = getLicenseFilePath(app);
  if (!fs.existsSync(filePath)) {
    return { valid: false, reason: "missing", deviceId: getDeviceId() };
  }
  try {
    const token = fs.readFileSync(filePath, "utf8").trim();
    return verifyTokenString(token);
  } catch {
    return { valid: false, reason: "read_error", deviceId: getDeviceId() };
  }
}

function saveLicenseToken(app, token) {
  const check = verifyTokenString(token);
  if (!check.valid) return check;
  const filePath = getLicenseFilePath(app);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, String(token).trim(), { encoding: "utf8", mode: 0o600 });
  return check;
}

module.exports = {
  getDeviceId,
  getLicenseStatus,
  saveLicenseToken,
  verifyTokenString
};
