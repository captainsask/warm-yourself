import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import Script from "next/script";
import { Suspense } from "react";
import { parseVisitorSettings } from "./visitor-settings";

async function getCampfire() {
  "use cache";
  cacheLife("max");
  return readFile(path.join(process.cwd(), "public/campfire.svg"), "utf8");
}

export default function Home() {
  return (
    <Suspense fallback={<main className="fireside" />}>
      <Fireside />
    </Suspense>
  );
}

async function Fireside() {
  await connection();
  const [campfire, visitorSettingsFile] = await Promise.all([
    getCampfire(),
    readFile(path.join(process.cwd(), "desktop/visitor-settings.json"), "utf8"),
  ]);
  const visitorSettings = JSON.stringify(parseVisitorSettings(visitorSettingsFile)).replace(/</g, "\\u003c");

  return (
    <main className="fireside">
      <header className="site-header">
        <span className="brand-mark" aria-hidden="true">✦</span>
        <span>WARM YOURSELF</span>
        <span className="header-note">A LITTLE PLACE TO PAUSE</span>
      </header>

      <section className="scene" aria-labelledby="scene-title">
        <div className="scene-copy">
          <p className="eyebrow"><span /> YOUR MOMENT OF CALM <span /></p>
          <h1 id="scene-title">Stay a little while.</h1>
          <p className="intro">There&apos;s warmth here for you.</p>
        </div>

        <div className="fire-scene">
          <div className="fire-glow" aria-hidden="true" />
          <div
            className="campfire"
            dangerouslySetInnerHTML={{ __html: campfire }}
          />
          <div className="ground" aria-hidden="true"><span /><span /><span /></div>
        </div>

        <div className="scene-caption">
          <span className="caption-line" />
          <span>CLICK THE FIRE TO ADD A LOG</span>
          <span className="caption-line" />
        </div>
        <div className="sound-controls">
          <button className="invite-visitor sound-toggle" type="button" data-fire-audio="" aria-pressed="false" aria-label="Enable fire sounds">
            Sound off
          </button>
          <label htmlFor="fire-volume">Volume</label>
          <input id="fire-volume" type="range" min="0" max="100" defaultValue="50" data-fire-volume="" />
          <output htmlFor="fire-volume" data-fire-volume-output="">50%</output>
        </div>
        <p className="sound-status" role="status" data-fire-audio-status="" />
        <div className="visitor-invites">
          <button className="invite-visitor" type="button" data-invite-visitor="santa">
            Invite Santa
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="elf">
            Invite Elf
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="together">
            Invite Santa &amp; Elf
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="reindeer">
            Invite Rudolph
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="snowman">
            Invite Snowman
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="traveler">
            Invite Traveler
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="krampus">
            Invite Krampus
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="carolers">
            Invite Carolers
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="santa-krampus">
            Invite Santa &amp; Krampus
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="yeti">
            Invite Abominable Snowman
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="mrs-claus">
            Invite Mrs. Claus
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="santa-mrs-claus">
            Invite Santa &amp; Mrs. Claus
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="snowman-yeti">
            Invite Snowman &amp; Abominable Snowman
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="krampus-yeti">
            Invite Krampus &amp; Abominable Snowman
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="scrooge">
            Invite Scrooge
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="handyman">
            Invite Handyman
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="child">
            Invite Child
          </button>
          <button className="invite-visitor" type="button" data-invite-visitor="nutcracker">
            Invite Nutcracker
          </button>
        </div>
      </section>

      <footer className="site-footer">
        <span>MADE FOR SLOWER MOMENTS</span>
        <span className="footer-star" aria-hidden="true">✳</span>
        <span>YOU&apos;RE RIGHT WHERE YOU NEED TO BE</span>
      </footer>
      <script id="visitor-settings" type="application/json" dangerouslySetInnerHTML={{ __html: visitorSettings }} />
      <Script src="/campfire-interaction.js" />
      <Script src="/campfire-audio.js" />
    </main>
  );
}
