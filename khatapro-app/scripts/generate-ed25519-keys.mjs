// Zero-dependency Ed25519 keypair + license key generator for KhataPro Offline
// Run locally on your computer:
//   node scripts/generate-ed25519-keys.mjs
// Optional: generate 10 license keys at once:
//   node scripts/generate-ed25519-keys.mjs 10

import crypto from "crypto";

const count = Math.max(1, Math.min(200, Number(process.argv[2]) || 5));

const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519", {
  publicKeyEncoding: { type: "spki", format: "der" },
  privateKeyEncoding: { type: "pkcs8", format: "der" }
});

const publicSpkiB64 = publicKey.toString("base64");
const privatePkcs8B64 = privateKey.toString("base64");

function makeKey() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no confusing 0/O/1/I
  const seg = () =>
    Array.from(crypto.randomBytes(4))
      .map((b) => alphabet[b % alphabet.length])
      .join("");
  return `KP-${seg()}-${seg()}-${seg()}`;
}

console.log("\n=== 1) PUBLIC KEY (SAFE for App Config: src/config/licenseConfig.js & electron/license.js) ===");
console.log(publicSpkiB64);

console.log("\n=== 2) PRIVATE KEY (KEEP SECRET! Paste ONLY into Supabase Edge Function secret: LICENSE_PRIVATE_KEY_PKCS8) ===");
console.log(privatePkcs8B64);

console.log(`\n=== 3) SQL INSERT for ${count} Single-Use Lifetime License Keys (Run in Supabase SQL Editor) ===`);
const keys = Array.from({ length: count }, () => makeKey());
const values = keys.map((k) => `  ('${k}', '')`).join(",\n");
console.log(`insert into public.licenses (license_key, customer_name)\nvalues\n${values};\n`);
