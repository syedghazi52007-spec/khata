// KhataPro Offline — Supabase Edge Function: activate
// Deploy path: supabase/functions/activate/index.ts
// Required Supabase Secrets:
//   SUPABASE_URL (auto-provided)
//   SUPABASE_SERVICE_ROLE_KEY (auto-provided)
//   LICENSE_PRIVATE_KEY_PKCS8 (paste base64 output from scripts/generate-ed25519-keys.mjs)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

function b64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/\s+/g, "");
  const bin = atob(clean);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToB64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
  });
}

async function signPayloadEd25519(payloadJson: string, privateKeyPkcs8B64: string): Promise<string> {
  const pkcs8 = b64ToBytes(privateKeyPkcs8B64);
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pkcs8,
    { name: "Ed25519" },
    false,
    ["sign"]
  );
  const encoder = new TextEncoder();
  const data = encoder.encode(payloadJson);
  const sigBuffer = await crypto.subtle.sign({ name: "Ed25519" }, key, data);
  return `${bytesToB64Url(data)}.${bytesToB64Url(new Uint8Array(sigBuffer))}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return jsonResponse({ ok: false, code: "method_not_allowed", message: "Use POST." }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const privateKeyPkcs8 = Deno.env.get("LICENSE_PRIVATE_KEY_PKCS8");

    if (!supabaseUrl || !serviceRoleKey || !privateKeyPkcs8) {
      return jsonResponse(
        { ok: false, code: "server_misconfigured", message: "Server signing secrets are missing." },
        500
      );
    }

    const body = await req.json().catch(() => null);
    const licenseKey = String(body?.licenseKey || "").trim().toUpperCase();
    const deviceId = String(body?.deviceId || "").trim();

    if (licenseKey.length < 6 || licenseKey.length > 64) {
      return jsonResponse({ ok: false, code: "bad_request", message: "Please enter a valid license key." }, 400);
    }
    if (deviceId.length < 10 || deviceId.length > 128) {
      return jsonResponse({ ok: false, code: "bad_request", message: "Invalid device identifier." }, 400);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    const { data, error } = await supabase.rpc("activate_license_atomic", {
      p_license_key: licenseKey,
      p_device_id: deviceId
    });

    if (error) {
      return jsonResponse({ ok: false, code: "db_error", message: "Activation service unavailable." }, 500);
    }

    if (!data?.ok) {
      const code = data?.code || "activation_denied";
      const statusMap: Record<string, number> = {
        invalid_key: 404,
        already_used: 409,
        revoked: 403,
        expired: 403,
        bad_request: 400
      };
      return jsonResponse(
        { ok: false, code, message: data?.message || "Activation failed." },
        statusMap[code] || 400
      );
    }

    // Build canonical payload and sign with server-only Ed25519 private key
    const payloadObj = {
      v: 1,
      key: data.license_key,
      deviceId: data.device_id,
      customerName: data.customer_name || "",
      activatedAt: data.activated_at,
      expiresAt: data.expires_at || null
    };
    const token = await signPayloadEd25519(JSON.stringify(payloadObj), privateKeyPkcs8);

    return jsonResponse({
      ok: true,
      code: data.code,
      token,
      licenseKey: data.license_key,
      customerName: data.customer_name || "",
      expiresAt: data.expires_at || null
    });
  } catch {
    return jsonResponse({ ok: false, code: "server_error", message: "Unexpected server error." }, 500);
  }
});
