import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

// One-shot migration from the legacy browser-Babel pages into Astro React apps.
// Do not re-run after hand edits: this overwrites files in src/apps/.

const root = process.cwd();

const pages = [
  {
    in: "docs/pages/about.html",
    out: "src/apps/About.jsx",
    component: "AboutPage",
    routePath: "/pages/about.html",
    imports: [
      'import React from "react";',
      'import { Em, Reveal } from "../legacy/primitives.jsx";',
      'import { Page, PageHead } from "../legacy/page_shell.jsx";',
    ],
  },
  {
    in: "docs/pages/services.html",
    out: "src/apps/Services.jsx",
    component: "ServicesPage",
    routePath: "/pages/services.html",
    imports: [
      'import React from "react";',
      'import { Em, Reveal } from "../legacy/primitives.jsx";',
      'import { Page, PageHead } from "../legacy/page_shell.jsx";',
    ],
  },
  {
    in: "docs/pages/roadmap.html",
    out: "src/apps/Roadmap.jsx",
    component: "RoadmapPage",
    routePath: "/pages/roadmap.html",
    imports: [
      'import React from "react";',
      'import { Em, Reveal } from "../legacy/primitives.jsx";',
      'import { Page } from "../legacy/page_shell.jsx";',
    ],
  },
  {
    in: "docs/pages/newsroom.html",
    out: "src/apps/Newsroom.jsx",
    component: "NewsroomPage",
    routePath: "/pages/newsroom.html",
    imports: [
      'import React from "react";',
      'import { Em, Reveal } from "../legacy/primitives.jsx";',
      'import { Page, PageHead } from "../legacy/page_shell.jsx";',
    ],
  },
  {
    in: "docs/pages/contact.html",
    out: "src/apps/Contact.jsx",
    component: "ContactPage",
    routePath: "/pages/contact.html",
    imports: [
      'import React from "react";',
      'import { Em, Reveal } from "../legacy/primitives.jsx";',
      'import { Page, PageHead } from "../legacy/page_shell.jsx";',
    ],
  },
  {
    in: "docs/pages/location.html",
    out: "src/apps/Location.jsx",
    component: "LocationPage",
    routePath: "/pages/location.html",
    imports: [
      'import React from "react";',
      'import { Page } from "../legacy/page_shell.jsx";',
    ],
  },
  {
    in: "docs/pages/legal/privacy.html",
    out: "src/apps/Privacy.jsx",
    component: "PrivacyPage",
    routePath: "/pages/legal/privacy.html",
    imports: [
      'import React from "react";',
      'import { Em } from "../legacy/primitives.jsx";',
      'import { LegalPage } from "../legacy/legal_page.jsx";',
    ],
  },
  {
    in: "docs/pages/legal/imprint.html",
    out: "src/apps/Imprint.jsx",
    component: "ImprintPage",
    routePath: "/pages/legal/imprint.html",
    imports: [
      'import React from "react";',
      'import { Em } from "../legacy/primitives.jsx";',
      'import { LegalPage } from "../legacy/legal_page.jsx";',
    ],
  },
  {
    in: "docs/pages/legal/cookies.html",
    out: "src/apps/Cookies.jsx",
    component: "CookiesPage",
    routePath: "/pages/legal/cookies.html",
    imports: [
      'import React from "react";',
      'import { Em } from "../legacy/primitives.jsx";',
      'import { LegalPage } from "../legacy/legal_page.jsx";',
    ],
  },
];

function extractInlineApp(html) {
  const matches = [...html.matchAll(/<script type="text\/babel">([\s\S]*?)<\/script>/g)];
  if (!matches.length) throw new Error("No inline text/babel script found");
  return matches.at(-1)[1].trim();
}

function portSource(source, page) {
  let next = source
    .replace(/\n\s*ReactDOM\.createRoot\([\s\S]*?\.render\(<[A-Za-z0-9_]+\/>\);\s*$/m, "")
    .replace(new RegExp(`function ${page.component}\\(\\)`), `export default function ${page.component}({ routePath = "${page.routePath}" })`)
    .replace(/<Page title=/g, "<Page routePath={routePath} title=")
    .replace(/<LegalPage\s+/g, "<LegalPage routePath={routePath} ");

  return `${page.imports.join("\n")}\n\n${next}\n`;
}

await mkdir(path.join(root, "src/apps"), { recursive: true });
for (const page of pages) {
  const html = await readFile(path.join(root, page.in), "utf8");
  const source = extractInlineApp(html);
  await writeFile(path.join(root, page.out), portSource(source, page), "utf8");
}
