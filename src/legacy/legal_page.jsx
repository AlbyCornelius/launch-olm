import React from "react";
import { Reveal } from "./primitives.jsx";
import { Page, PageHead } from "./page_shell.jsx";

function LegalPage({ title, eyebrow, heading, lead, updated, toc = [], routePath = "", children }) {
  return (
    <Page title={title} routePath={routePath}>
      <PageHead eyebrow={eyebrow} title={heading} lead={lead} />
      <section className="band legal-page" style={{ paddingTop: 0 }}>
        <div className="container">
          <Reveal className="legal-prose">
            {updated && <p className="updated">{updated}</p>}
            {toc.length > 0 && (
              <nav className="legal-toc" aria-label="Page contents">
                <span className="toc-label">Contents</span>
                {toc.map((item) => (
                  <a key={item.id} href={`#${item.id}`}>{item.label}</a>
                ))}
              </nav>
            )}
            {children}
          </Reveal>
        </div>
      </section>
    </Page>
  );
}

if (typeof window !== "undefined") {
  Object.assign(window, { LegalPage });
}

export { LegalPage };
