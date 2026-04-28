import React from "react";
import { Em } from "../legacy/primitives.jsx";
import { LegalPage } from "../legacy/legal_page.jsx";

const TOC = [
    { id: "company",      label: "Company" },
    { id: "registration", label: "Registration" },
    { id: "contact",      label: "Contact" },
    { id: "responsibility", label: "Editorial responsibility" },
    { id: "ip",           label: "Intellectual property" },
    { id: "liability",    label: "Liability" },
    { id: "disputes",     label: "Disputes" },
  ];

  export default function ImprintPage({ routePath = "/pages/legal/imprint.html" }) {
    return (
      <LegalPage routePath={routePath} title="Imprint — OLM"
        eyebrow="Legal / Imprint"
        heading={<>Legal <Em>information.</Em></>}
        lead="Mandatory disclosures for the operator of this website, pursuant to Italian commercial law and EU information-society obligations."
        updated="Last updated · 25 April 2026"
        toc={TOC}
      >
        <h2 id="company" className="h2">Company</h2>
        <ul>
          <li><strong>Legal name:</strong> Orbital Launch Means S.r.l.</li>
          <li><strong>Trading as:</strong> OLM</li>
          <li><strong>Legal form:</strong> Società a responsabilità limitata (Italian limited liability company)</li>
          <li><strong>Registered office:</strong> 48 Via Antonio Gramsci, 00197 Rome, Italy</li>
          <li><strong>Operations site:</strong> Elmas — Cagliari, 09067, Sardinia, Italy</li>
          <li><strong>Share capital:</strong> [TODO — fully paid-up share capital, in EUR]</li>
        </ul>

        <h2 id="registration" className="h2">Registration &amp; identifiers</h2>
        <ul>
          <li><strong>VAT / P.IVA:</strong> IT 15728921004</li>
          <li><strong>REA (Registro Economico Amministrativo):</strong> [TODO — REA number]</li>
          <li><strong>Codice Fiscale:</strong> [TODO]</li>
          <li><strong>ESA supplier ID:</strong> 6000047392</li>
          <li><strong>Legal representative:</strong> [TODO — name &amp; role of the amministratore unico / legale rappresentante]</li>
        </ul>

        <h2 id="contact" className="h2">Contact</h2>
        <ul>
          <li><strong>Email:</strong> <a href="mailto:contact@launch-olm.com">contact@launch-olm.com</a></li>
          <li><strong>Press:</strong> <a href="mailto:communication@launch-olm.com">communication@launch-olm.com</a></li>
          <li><strong>Privacy &amp; data protection:</strong> <a href="mailto:privacy@launch-olm.com">privacy@launch-olm.com</a></li>
          <li><strong>PEC (certified email):</strong> [TODO — official PEC address]</li>
          <li><strong>Telephone:</strong> [TODO — switchboard or campaign-desk line]</li>
        </ul>

        <h2 id="responsibility" className="h2">Editorial responsibility</h2>
        <p>
          The party responsible for the editorial content of this website pursuant to applicable Italian press and information-society law is <strong>[TODO — name of the editorial responsible person]</strong>, contactable at the address listed in <a href="#contact">section 3</a>.
        </p>

        <h2 id="ip" className="h2">Intellectual property</h2>
        <p>
          All trademarks, logos, photographs, illustrations, copy, and software shown on this website are, unless otherwise noted, the property of Orbital Launch Means S.r.l. or its licensors. Reproduction, redistribution, or modification of any element without prior written permission is prohibited, except where permitted by law (e.g. quotation for press, criticism, or review under Italian copyright law).
        </p>
        <p>
          Third-party trademarks (including those of partners listed in the footer) remain the property of their respective owners and appear with permission solely to identify our working relationship.
        </p>

        <h2 id="liability" className="h2">Liability</h2>
        <p>
          The information on this website is provided for general informational purposes about OLM's activities and does not constitute a binding offer, technical specification, or regulatory guidance. While we take reasonable care to keep the content accurate and up to date, OLM accepts no liability for errors, omissions, or any consequence of relying on website content in operational, commercial, or legal decisions. Authoritative information about a specific campaign, authorisation, or capability is provided in writing through the campaign desk.
        </p>
        <p>
          External links from this site are provided for convenience only. OLM does not control and is not responsible for the content, privacy practices, or availability of any third-party site reached via an outbound link.
        </p>

        <h2 id="disputes" className="h2">Governing law &amp; disputes</h2>
        <p>
          This website and any related contractual relationship are governed by Italian law. Subject to any mandatory consumer-protection rules, the courts of Rome (Italy) have exclusive jurisdiction over disputes arising in connection with this website. Consumers resident in the EU may also use the European Commission's Online Dispute Resolution platform at <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noopener noreferrer">ec.europa.eu/consumers/odr</a>.
        </p>

        <hr/>
        <p className="callout">
          Bracketed [TODO] markers above are placeholders for entity-specific values that must be completed and reviewed by qualified Italian counsel before this imprint is published.
        </p>
      </LegalPage>
    );
  }
