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
      <div className="mobile-page__info">
        <p className="mobile-page__eyebrow">Mobile preview</p>
        <h1>Multi mobile frame</h1>
        <p>
          A lightweight mobile shell inspired by the Aero Monitor passenger view. Use this space to preview the
          dedicated experience we will extend later. For now the landing copy simply reads:
          <strong> “Hey, this is the app.”</strong>
        </p>
        <p className="mobile-page__hint">
          The layout renders inside a simulated device bezel with a faux status bar, hero area, and sticky actions so it
          can be shared during reviews.
        </p>
        <div className="mobile-page__cta">
          <Link href="/" className="mobile-page__link">
            ← Back to Orchestrator
          </Link>
        </div>
      </div>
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
            <section className="mobile-frame__hero">
              <p className="mobile-frame__eyebrow">Mission control</p>
              <h2>Hey, this is the app.</h2>
              <p>Mobile agents will live here. The copy stays intentionally simple for the first iteration.</p>
            </section>
            <section className="mobile-frame__cards" aria-label="Quick actions">
              <article>
                <h3>Timeline</h3>
                <p>Planner → Researcher → Synthesizer updates in a compact feed.</p>
              </article>
              <article>
                <h3>Inbox</h3>
                <p>Notifications and nudges surface once the workflow runs.</p>
              </article>
            </section>
            <footer className="mobile-frame__tabs" aria-label="Navigation">
              <button type="button" className="active">
                Home
              </button>
              <button type="button">Agents</button>
              <button type="button">Alerts</button>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}
