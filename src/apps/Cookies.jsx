import React from "react";
import { Em } from "../legacy/primitives.jsx";
import { LegalPage } from "../legacy/legal_page.jsx";

const TOC = [
    { id: "summary",   label: "Summary" },
    { id: "what",      label: "What is a cookie" },
    { id: "we-use",    label: "What we use" },
    { id: "third",     label: "Third parties" },
    { id: "control",   label: "Your control" },
    { id: "future",    label: "Future changes" },
  ];

  export default function CookiesPage({ routePath = "/pages/legal/cookies.html" }) {
    return (
      <LegalPage routePath={routePath} title="Cookie policy — OLM"
        eyebrow="Legal / Cookies"
        heading={<>Cookie <Em>policy.</Em></>}
        lead="A short, honest cookie statement: this website does not currently set cookies, run analytics, or load third-party trackers."
        updated="Last updated · 25 April 2026"
        toc={TOC}
      >
        <h2 id="summary" className="h2">Summary</h2>
        <p>
          As of the date above, <strong>this website does not set any cookies</strong> — neither essential, preference, nor tracking. We do not run Google Analytics, Hotjar, Meta Pixel, LinkedIn Insight, or any equivalent third-party measurement tool. No consent banner is shown because, under Italian Garante guidelines and the ePrivacy Directive, no consent is required when no non-essential storage is set.
        </p>
        <p>
          We do use your browser's <strong>localStorage</strong> for two limited, first-party purposes that do not constitute "cookies" but are described here for transparency:
        </p>
        <ul>
          <li>Remembering interface state (e.g. preserving a partially-typed contact-form note across page reloads).</li>
          <li>Storing the last submitted contact-form payload in your browser only — it is never transmitted to OLM by this mechanism.</li>
        </ul>

        <h2 id="what" className="h2">What is a cookie</h2>
        <p>
          A cookie is a small text file that a website asks your browser to store on your device. Cookies can be set by the site you are visiting (first-party) or by services embedded by that site (third-party). Italian and EU law (Article 122 of the Italian Privacy Code, implementing the ePrivacy Directive) requires that non-essential cookies and equivalent tracking technologies are placed only with the user's prior, informed, freely-given consent.
        </p>

        <h2 id="we-use" className="h2">What this site uses today</h2>
        <p>
          The full inventory of storage mechanisms in use:
        </p>
        <ul>
          <li><strong>Cookies</strong> — none.</li>
          <li><strong>localStorage (first-party)</strong> — transient interface state and a local copy of contact-form submissions. Cleared when you clear site data in your browser.</li>
          <li><strong>sessionStorage</strong> — none.</li>
          <li><strong>IndexedDB</strong> — none.</li>
        </ul>

        <h2 id="third" className="h2">Third-party services</h2>
        <p>
          The production-ready prototype is built ahead of time and serves its runtime, assets, and globe code from OLM-controlled files. It does not depend on browser-loaded React, Babel, D3, font-loader CDNs, marketing pixels, or analytics endpoints.
        </p>
        <p>
          We do not embed YouTube videos, Google Maps, social-media share buttons, font-loader CDNs, or marketing pixels. Should we add any such service in the future, we will publish an updated cookie inventory and, where consent is required, surface a consent banner before any non-essential storage is set.
        </p>

        <h2 id="control" className="h2">How to control cookies and storage</h2>
        <p>
          Even though this site does not set cookies, you can manage cookies and storage globally from your browser settings. Useful references:
        </p>
        <ul>
          <li><a href="https://support.mozilla.org/en-US/kb/clear-cookies-and-site-data-firefox" target="_blank" rel="noopener noreferrer">Firefox — clear cookies and site data</a></li>
          <li><a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer">Chrome — manage cookies and site data</a></li>
          <li><a href="https://support.apple.com/guide/safari/manage-cookies-sfri11471/mac" target="_blank" rel="noopener noreferrer">Safari — manage cookies</a></li>
        </ul>

        <h2 id="future" className="h2">Future changes</h2>
        <p>
          If we introduce analytics, embedded media, or any other technology that involves cookies or equivalent storage, we will: (1) update this page with a complete inventory; (2) where consent is required by law, present a clear consent banner with equally prominent "accept" and "reject" options; and (3) block any non-essential script until consent is given.
        </p>

        <hr/>
        <p className="callout">
          Questions about cookies or storage on this site? Email <a href="mailto:privacy@launch-olm.com">privacy@launch-olm.com</a>.
        </p>
      </LegalPage>
    );
  }
