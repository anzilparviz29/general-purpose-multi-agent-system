/* eslint-disable @next/next/no-img-element */
"use client";

import { useMemo, useState } from "react";

const STATUS_TIME = "09:41";

export default function MobileLanding() {
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoPayload, setPhotoPayload] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [mode, setMode] = useState<"typed" | "photo">("typed");
  const [ocrPreview, setOcrPreview] = useState<string | null>(null);
  const [ocrText, setOcrText] = useState("");
  const [latitude, setLatitude] = useState("38.7223");
  const [longitude, setLongitude] = useState("-9.1393");
  const [status, setStatus] = useState<{ state: "idle" | "loading" | "success" | "error"; message?: string }>({
    state: "idle"
  });
  const [extracted, setExtracted] = useState<Record<string, unknown> | null>(null);
  const [lastRecordId, setLastRecordId] = useState<string | null>(null);

  const hasPhoto = Boolean(photoPreview);
  const hasOcr = Boolean(ocrPreview);

  const statusLabel = useMemo(() => {
    switch (status.state) {
      case "loading":
        return status.message || "Sending to GIS…";
      case "success":
        return status.message || "Synced with GIS";
      case "error":
        return status.message || "Unable to sync";
      default:
        return "Awaiting capture";
    }
  }, [status]);

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoPayload(reader.result as string);
    };
    reader.readAsDataURL(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function handleNotePhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setOcrPreview(URL.createObjectURL(file));
    // Simulate Azure OpenAI OCR returning structured note text.
    const simulated = [
      "Site: Pine River Substation",
      "Component: Breaker B12",
      "Priority: High",
      "Issue: Thermal hotspot near south bus connection.",
      "Action: Torque check and upload confirmation photo.",
      `Latitude: ${latitude}° N`,
      `Longitude: ${Math.abs(Number(longitude)).toFixed(4)}° ${Number(longitude) < 0 ? "W" : "E"}`
    ].join("\n");
    setOcrText(simulated);
  }

  async function syncToGis() {
    if (!note && !ocrText) {
      setStatus({ state: "error", message: "Add a note or OCR text first." });
      return;
    }
    setStatus({ state: "loading", message: "Extracting key fields…" });
    try {
      const response = await fetch("/api/field-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          note: mode === "typed" ? note : undefined,
          ocrText: mode === "photo" ? ocrText : undefined,
          latitude: latitude ? Number(latitude) : undefined,
          longitude: longitude ? Number(longitude) : undefined,
          photo: photoPayload
        })
      });
      const payload = (await response.json()) as {
        success?: boolean;
        record?: { id?: string };
        extracted?: Record<string, unknown>;
        error?: string;
      };
      if (!response.ok || payload.success !== true) {
        throw new Error(payload.error || "GIS rejected the payload");
      }
      setStatus({ state: "success", message: "GIS updated" });
      setExtracted(payload.extracted ?? null);
      setLastRecordId(payload.record?.id ?? null);
    } catch (error) {
      console.error(error);
      setStatus({ state: "error", message: error instanceof Error ? error.message : "Failed to sync" });
    }
  }

  return (
    <div className="mobile-page">
      <div className="mobile-frame" role="region" aria-label="Mobile preview frame">
        <div className="mobile-frame__glow" aria-hidden="true" />
        <div className="mobile-frame__device">
          <div className="mobile-frame__button mobile-frame__button--top" aria-hidden="true" />
          <div className="mobile-frame__button mobile-frame__button--side" aria-hidden="true" />
          <div className="mobile-frame__notch" aria-hidden="true">
            <span className="camera" />
          </div>
          <div className="mobile-frame__screen">
            <header className="mobile-frame__status-bar" aria-label="Status bar">
              <span>{STATUS_TIME}</span>
              <div className="mobile-frame__status-icons" aria-hidden="true">
                <span className="signal" />
                <span className="wifi" />
                <span className="battery" />
              </div>
            </header>
            <div className="mobile-field">
              <header className="mobile-field__appbar" role="banner">
                <button type="button" aria-label="Go back" className="ghost">
                  ←
                </button>
                <div>
                  <span>Field Kit</span>
                  <small>Capture update</small>
                </div>
                <button type="button" aria-label="More options" className="ghost">
                  ···
                </button>
              </header>

              <section className="mobile-field__card mobile-field__upload" aria-label="Upload image">
                <div className="mobile-field__pill">Image</div>
                <h2>Visual reference</h2>
                <p>Add a quick photo or screenshot from your phone.</p>
                <label className={`mobile-field__dropzone ${hasPhoto ? "has-file" : ""}`}>
                  <input type="file" accept="image/*" onChange={handleImageChange} />
                  {hasPhoto ? (
                    <img src={photoPreview ?? ""} alt="Preview" />
                  ) : (
                    <span>Tap to upload</span>
                  )}
                </label>
              </section>

              <section className="mobile-field__card mobile-field__note" aria-label="Add note">
                <div className="mobile-field__pill">Note</div>
                <div className="mobile-field__mode-toggle" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "typed"}
                    className={mode === "typed" ? "active" : ""}
                    onClick={() => setMode("typed")}
                  >
                    Typed prompt
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "photo"}
                    className={mode === "photo" ? "active" : ""}
                    onClick={() => setMode("photo")}
                  >
                    Photo + OCR
                  </button>
                </div>
                {mode === "typed" ? (
                  <>
                    <textarea
                      placeholder="Add a short note about the scene…"
                      maxLength={280}
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                    />
                    <small>{note.length}/280 characters</small>
                  </>
                ) : (
                  <>
                    <label className={`mobile-field__dropzone light ${hasOcr ? "has-file" : ""}`}>
                      <input type="file" accept="image/*" onChange={handleNotePhoto} />
                      {hasOcr ? (
                        <img src={ocrPreview ?? ""} alt="Note preview" />
                      ) : (
                        <span>Upload prompt photo</span>
                      )}
                    </label>
                    <textarea
                      placeholder="OCR output will appear here (Azure OpenAI)."
                      value={ocrText}
                      onChange={(event) => setOcrText(event.target.value)}
                    />
                    <small>Editable OCR text</small>
                  </>
                )}
              </section>

              <section className="mobile-field__card mobile-field__gps" aria-label="GPS coordinates">
                <div className="mobile-field__pill">Location</div>
                <p>Attach GPS coordinates for context.</p>
                <div className="mobile-field__coords">
                  <div>
                    <label htmlFor="latitude">Latitude</label>
                    <input
                      id="latitude"
                      value={latitude}
                      inputMode="decimal"
                      onChange={(event) => setLatitude(event.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="longitude">Longitude</label>
                    <input
                      id="longitude"
                      value={longitude}
                      inputMode="decimal"
                      onChange={(event) => setLongitude(event.target.value)}
                    />
                  </div>
                </div>
                <button type="button" className="mobile-field__ghost" onClick={() => syncToGis()}>
                  Sync to GIS
                </button>
                <p className={`mobile-field__status ${status.state}`}>
                  <span className="dot" />
                  {statusLabel}
                </p>
              </section>

              {extracted && (
                <section className="mobile-field__card mobile-field__insights" aria-label="AI extracted fields">
                  <div className="mobile-field__pill">AI summary</div>
                  <h2>{extracted.site ? String(extracted.site) : "New field note"}</h2>
                  <ul>
                    <li>
                      <span>Component</span>
                      <strong>{String(extracted.component || extracted.component_type || "—")}</strong>
                    </li>
                    <li>
                      <span>Priority</span>
                      <strong>{String(extracted.priority || "—")}</strong>
                    </li>
                    <li>
                      <span>Issue</span>
                      <strong>{String(extracted.issue || "—")}</strong>
                    </li>
                    {lastRecordId && (
                      <li>
                        <span>GIS Record</span>
                        <strong>{lastRecordId}</strong>
                      </li>
                    )}
                  </ul>
                </section>
              )}

              <footer className="mobile-field__tabs" aria-label="Navigation">
                <button type="button" className="active">
                  Capture
                </button>
                <button type="button">Library</button>
                <button type="button">Settings</button>
              </footer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
