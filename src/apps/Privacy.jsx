import React from "react";
import { Em } from "../legacy/primitives.jsx";
import { LegalPage } from "../legacy/legal_page.jsx";

const TOC = [
    { id: "controller",  label: "Data controller" },
    { id: "data",        label: "What we collect" },
    { id: "purposes",    label: "Purposes & bases" },
    { id: "retention",   label: "Retention" },
    { id: "sharing",     label: "Sharing" },
    { id: "transfers",   label: "International transfers" },
    { id: "rights",      label: "Your rights" },
    { id: "changes",     label: "Changes" },
  ];

  export default function PrivacyPage({ routePath = "/pages/legal/privacy.html" }) {
    return (
      <LegalPage routePath={routePath} title="Privacy policy — OLM"
        eyebrow="Legal / Privacy"
        heading={<>Privacy <Em>policy.</Em></>}
        lead="How OLM processes personal data when you visit this website, contact our campaign desk, or engage with us as a partner."
        updated="Last updated · 25 April 2026"
        toc={TOC}
      >
        <p className="callout">
          This document is a structural skeleton. Final wording — including the named DPO, processor list, retention schedules, and any sector-specific clauses — must be reviewed by qualified Italian/EU privacy counsel before publication. Bracketed [TODO] markers flag the entity-specific values that need confirmation.
        </p>

        <h2 id="controller" className="h2">1 — Data controller</h2>
        <p>
          The data controller for this website and any related processing activities is <strong>Orbital Launch Means S.r.l.</strong> ("OLM", "we", "us"), a company incorporated under the laws of Italy.
        </p>
        <ul>
          <li>Registered office: 48 Via Antonio Gramsci, 00197 Rome, Italy</li>
          <li>VAT / P.IVA: IT 15728921004</li>
          <li>Privacy contact: <a href="mailto:privacy@launch-olm.com">privacy@launch-olm.com</a></li>
          <li>Data Protection Officer (DPO): [TODO — name &amp; contact, if appointed]</li>
        </ul>

        <h2 id="data" className="h2">2 — What personal data we collect</h2>
        <p>
          OLM operates a low-collection website. We do not run advertising, analytics, or third-party tracking, and we do not set marketing or profiling cookies. The personal data we may process is limited to:
        </p>
        <h3>Data you give us directly</h3>
        <ul>
          <li><strong>Contact &amp; partner enquiries</strong> — when you submit the contact form or partner-access dialog: name, email, organisation, and the contents of your message. The contact form stores submissions locally in your browser only; the campaign desk receives messages via direct email at <a href="mailto:contact@launch-olm.com">contact@launch-olm.com</a>.</li>
          <li><strong>Email correspondence</strong> — when you write to one of our addresses, we receive your email address, name, and any content you send.</li>
        </ul>
        <h3>Data collected automatically</h3>
        <ul>
          <li><strong>Server log data</strong> — when you visit this site, the hosting provider may log technical metadata (IP address, user-agent, request path, timestamp) for security and abuse-prevention purposes. These logs are retained for the period stated in <a href="#retention">section 4</a>.</li>
          <li><strong>Local storage</strong> — the site uses your browser's localStorage to remember interface preferences (e.g. the last contact-form draft so it survives a reload). This data never leaves your device.</li>
        </ul>

        <h2 id="purposes" className="h2">3 — Purposes &amp; legal bases</h2>
        <p>
          We process the data described above for the following purposes, on the following legal bases under Article 6 GDPR:
        </p>
        <ul>
          <li><strong>Responding to enquiries</strong> — Art. 6(1)(b) (steps prior to entering a contract) and Art. 6(1)(f) (legitimate interest in handling business communications).</li>
          <li><strong>Operating &amp; securing the website</strong> — Art. 6(1)(f) (legitimate interest in keeping the site available, performant, and free of abuse).</li>
          <li><strong>Compliance with legal obligations</strong> — Art. 6(1)(c) (e.g. retaining records required by Italian commercial, tax, or aerospace-sector regulation).</li>
        </ul>
        <p>
          Where a future feature requires consent (for example, a newsletter or analytics tool), we will obtain that consent specifically and separately before processing — and provide a means to withdraw it as easily as it was given.
        </p>

        <h2 id="retention" className="h2">4 — Retention</h2>
        <p>
          We keep personal data only for as long as needed for the purpose it was collected, plus any period required by law:
        </p>
        <ul>
          <li>Contact / partner enquiries: up to <strong>24 months</strong> after the last meaningful exchange, then deleted or anonymised.</li>
          <li>Server logs: typically <strong>30 days</strong>, longer only if needed to investigate a security incident.</li>
          <li>Records held under statutory obligation (e.g. tax, contract): for the period prescribed by Italian law.</li>
        </ul>

        <h2 id="sharing" className="h2">5 — Sharing &amp; recipients</h2>
        <p>
          OLM does not sell or rent personal data. We share data only with carefully selected processors strictly to the extent necessary to operate this website and our business, and always under a written data-processing agreement (Art. 28 GDPR). Categories include:
        </p>
        <ul>
          <li>Hosting &amp; infrastructure provider — [TODO — named provider, EU region]</li>
          <li>Email provider — [TODO — named provider]</li>
          <li>Professional advisors (legal, accounting, audit) bound by confidentiality</li>
          <li>Public authorities, where required by law or pursuant to a binding order</li>
        </ul>

        <h2 id="transfers" className="h2">6 — International transfers</h2>
        <p>
          Our default posture is to keep processing inside the European Economic Area. Where a processor operates outside the EEA, transfers are made only on the basis of an adequacy decision or appropriate safeguards (e.g. EU Standard Contractual Clauses), with supplementary measures where required by Schrems II case law.
        </p>

        <h2 id="rights" className="h2">7 — Your rights</h2>
        <p>
          Under the GDPR you have the right to:
        </p>
        <ul>
          <li>Access the personal data we hold about you (Art. 15)</li>
          <li>Request correction of inaccurate data (Art. 16)</li>
          <li>Request erasure (Art. 17) where the conditions are met</li>
          <li>Restrict or object to processing (Art. 18, 21)</li>
          <li>Receive your data in a portable format (Art. 20)</li>
          <li>Withdraw consent at any time, where processing is based on consent (Art. 7)</li>
          <li>Lodge a complaint with the Italian supervisory authority (Garante per la protezione dei dati personali, <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer">garanteprivacy.it</a>) or the supervisory authority of your habitual residence</li>
        </ul>
        <p>
          To exercise these rights, write to <a href="mailto:privacy@launch-olm.com">privacy@launch-olm.com</a>. We will respond within the time limits set by the GDPR (typically one month, extensible to three for complex requests).
        </p>

        <h2 id="changes" className="h2">8 — Changes to this policy</h2>
        <p>
          We may update this policy from time to time. The "last updated" date at the top of the page reflects the most recent revision. Material changes will be flagged on the home page or by direct notice to known correspondents.
        </p>

        <hr/>
        <p className="callout">
          Questions about this policy or how we handle your data? Email <a href="mailto:privacy@launch-olm.com">privacy@launch-olm.com</a> — a real person on the campaign desk reads every message.
        </p>
      </LegalPage>
    );
  }
