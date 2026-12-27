// KhataPro Offline — Public License Configuration
// IMPORTANT: Never put PRIVATE keys or SUPABASE_SERVICE_ROLE_KEY in this file!
// Only your Edge Function URL and Ed25519 PUBLIC key belong here.

export const LICENSE_CONFIG = {
  // Replace with your deployed Supabase Edge Function URL:
  // Example: "https://abcdefghijklmnop.supabase.co/functions/v1/activate"
  ACTIVATE_URL: "https://wngixrjvzycwewnmjnmb.supabase.co/functions/v1/activate",

  // Replace with PUBLIC KEY printed by: node scripts/generate-ed25519-keys.mjs
  // (Also paste the exact same public key inside electron/license.js)
  PUBLIC_KEY_SPKI_B64: "MCowBQYDK2VwAyEAS8UrE7lH0B8Yo/pwnZzfvOq7oDNJlsMcU7mDMvMrUtM=",

  // Set to true for commercial builds to lock app until activated with a valid key.
  // Keep true in production!
  ENFORCE_LICENSE: true,

  // Optional: displayed on the activation screen so buyers can message you for a key
  SUPPORT_CONTACT: "",

  APP_VERSION: "2.0.0"
};

export function isLicenseConfigured() {
  return (
    LICENSE_CONFIG.ACTIVATE_URL &&
    !LICENSE_CONFIG.ACTIVATE_URL.includes("YOUR_PROJECT_REF") &&
    LICENSE_CONFIG.PUBLIC_KEY_SPKI_B64 &&
    !LICENSE_CONFIG.PUBLIC_KEY_SPKI_B64.includes("REPLACE_WITH_YOUR_")
  );
}
