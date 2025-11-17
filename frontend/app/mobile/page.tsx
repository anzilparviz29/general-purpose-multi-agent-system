import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Mobile Preview | Multi-Agent Orchestrator",
  description: "A lightweight mobile landing screen that mirrors the Aero Monitor frame."
};

const STATUS_TIME = "09:41";

export default function MobileLanding() {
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
                <button type="button" aria-label="Go back">
                  ←
                </button>
                <div>
                  <span>Field Kit</span>
                  <small>Capture update</small>
                </div>
                <button type="button" aria-label="More options">
                  ···
                </button>
              </header>

              <section className="mobile-field__card mobile-field__upload" aria-label="Upload image">
                <div className="mobile-field__pill">Image</div>
                <h2>Visual reference</h2>
                <p>Add a quick photo or screenshot from your phone.</p>
                <label className="mobile-field__dropzone">
                  <input type="file" accept="image/*" />
                  <span>Tap to upload</span>
                </label>
              </section>

              <section className="mobile-field__card mobile-field__note" aria-label="Add note">
                <div className="mobile-field__pill">Note</div>
                <textarea placeholder="Add a short note about the scene…" maxLength={280} />
                <small>Max 280 characters</small>
              </section>

              <section className="mobile-field__card mobile-field__gps" aria-label="GPS coordinates">
                <div className="mobile-field__pill">Location</div>
                <p>Attach GPS coordinates for context.</p>
                <div className="mobile-field__coords">
                  <div>
                    <label>Latitude</label>
                    <strong>38.7223° N</strong>
                  </div>
                  <div>
                    <label>Longitude</label>
                    <strong>9.1393° W</strong>
                  </div>
                </div>
                <button type="button" className="mobile-field__ghost">
                  Copy coordinates
                </button>
              </section>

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
