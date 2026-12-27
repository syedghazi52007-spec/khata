import React, { useState } from "react";
import { Icon } from "./Icons.jsx";
import { activateLicenseOnline } from "../utils/license.js";
import { LICENSE_CONFIG, isLicenseConfigured } from "../config/licenseConfig.js";

export function ActivationScreen({ deviceId, reason, onActivated }) {
  const [keyInput, setKeyInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const configured = isLicenseConfigured();

  const reasonBanner = {
    not_configured: "Setup pending: Add your Supabase ACTIVATE_URL and Ed25519 Public Key in src/config/licenseConfig.js and electron/license.js.",
    device_mismatch: "This license file belongs to a different device. Enter a valid key for this PC.",
    invalid_signature: "License verification failed. The stored license file was modified or corrupted.",
    expired: "Your license has expired. Enter a renewed key to continue.",
    invalid_token: "Stored license is unreadable. Please activate again."
  }[reason] || "";

  async function handleCopyDeviceId() {
    try {
      await navigator.clipboard.writeText(deviceId || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!keyInput.trim()) {
      setError("Please enter your license key.");
      return;
    }
    setLoading(true);
    const result = await activateLicenseOnline(keyInput.trim());
    setLoading(false);
    if (!result.ok) {
      setError(result.message || "Activation failed.");
      return;
    }
    onActivated(result.status);
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px"
    }}>
      <div className="glass" style={{ width: "100%", maxWidth: 460, padding: "28px 26px" }}>
        <div className="flex-gap" style={{ alignItems: "center", marginBottom: 18 }}>
          <img
            src="./icon.png"
            alt="KhataPro Offline"
            style={{ width: 52, height: 52, borderRadius: 14, boxShadow: "0 10px 22px -8px rgba(37,99,235,0.45)" }}
          />
          <div>
            <div style={{ fontSize: 21, fontWeight: 700, color: "#0f172a", lineHeight: 1.15 }}>
              KhataPro Offline
            </div>
            <div className="tiny text-blue" style={{ fontWeight: 700, marginTop: 3 }}>
              Single-Device Licensed Activation
            </div>
          </div>
        </div>

        <div className="shop-card-3d" style={{ minHeight: "auto", padding: "14px 16px", marginBottom: 18 }}>
          <div style={{ position: "relative", zIndex: 1 }}>
            <div style={{ fontSize: 11, opacity: 0.85, letterSpacing: "0.04em", textTransform: "uppercase", fontWeight: 700 }}>
              This Device ID
            </div>
            <div className="flex-between" style={{ marginTop: 6, gap: 10 }}>
              <code style={{
                fontFamily: "Arial, sans-serif",
                fontWeight: 700,
                fontSize: 12.5,
                letterSpacing: "0.03em",
                wordBreak: "break-all"
              }}>
                {deviceId || "Detecting..."}
              </code>
              <button
                type="button"
                className="btn btn-sm"
                onClick={handleCopyDeviceId}
                style={{
                  background: "rgba(255,255,255,0.22)",
                  color: "#fff",
                  border: "1px solid rgba(255,255,255,0.4)",
                  flexShrink: 0
                }}
              >
                <Icon name="copy" size={13} /> {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        </div>

        {reasonBanner && (
          <div style={{
            background: "rgba(220, 38, 38, 0.08)",
            border: "1px solid rgba(220, 38, 38, 0.28)",
            borderRadius: 12,
            padding: "10px 12px",
            fontSize: 12.5,
            color: "#991b1b",
            marginBottom: 14,
            lineHeight: 1.45
          }}>
            {reasonBanner}
          </div>
        )}

        <form onSubmit={handleSubmit} className="stack">
          <div className="field">
            <label>License Key</label>
            <input
              className="input num"
              placeholder="KP-XXXX-XXXX-XXXX"
              value={keyInput}
              onChange={e => setKeyInput(e.target.value.toUpperCase())}
              autoFocus
              style={{ letterSpacing: "0.06em", fontWeight: 700, fontSize: 15 }}
              disabled={loading}
            />
          </div>

          {error && (
            <div style={{
              background: "rgba(220, 38, 38, 0.08)",
              border: "1px solid rgba(220, 38, 38, 0.28)",
              borderRadius: 10,
              padding: "9px 12px",
              fontSize: 12.5,
              color: "#b91c1c",
              fontWeight: 700
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading || !configured}
            style={{ width: "100%", justifyContent: "center", padding: "12px 16px", fontSize: 14.5 }}
          >
            <Icon name="lock" size={15} />
            {loading ? "Verifying with Server..." : "Activate License"}
          </button>
        </form>

        <div className="tiny" style={{ marginTop: 16, lineHeight: 1.5, color: "#475569", textAlign: "center" }}>
          Internet is required <strong>only once</strong> for activation. Once verified, this key locks to this device and KhataPro runs <strong>100% offline</strong>.
          {LICENSE_CONFIG.SUPPORT_CONTACT ? (
            <div style={{ marginTop: 6, color: "#1d4ed8", fontWeight: 700 }}>
              Need a key? Contact: {LICENSE_CONFIG.SUPPORT_CONTACT}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
