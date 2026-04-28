import React from "react";
import { Header, PartnerDialogHost, Reveal, initPageAtmosphere } from "./primitives.jsx";
import { SiteFooter } from "./sections.jsx";

// Shared page shell for subpages (about/services/location/roadmap/newsroom/contact).
// Renders the full site chrome (sky, stars, header, footer, partner dialog host)
// and provides a top-padded <main> slot for page-specific content.

const { useEffect: useEffectPS } = React;

function Page({ children, title, routePath = "" }) {
  // Tag body so subpage-scoped CSS (legibility scrim, text-shadow) can target
  // only subpages without affecting the homepage.
  useEffectPS(() => {
    document.body.classList.add('subpage-body');
    initPageAtmosphere();
    return () => document.body.classList.remove('subpage-body');
  }, []);

  // Update document title
  useEffectPS(() => {
    if (title) document.title = title;
  }, [title]);

  // Measure footer for --footer-h (same contract as homepage App)
  useEffectPS(() => {
    const footer = document.querySelector('.site-footer');
    if (!footer) return;
    const measure = () => {
      document.documentElement.style.setProperty('--footer-h', footer.offsetHeight + 'px');
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(footer);
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, []);

  return (
    <div id="root">
      <div className="sky-bg"></div>
      <div className="sky-noise"></div>
      <div className="stars"></div>
      <Header routePath={routePath}/>
      <main className="subpage">
        {children}
      </main>
      <SiteFooter routePath={routePath}/>
      <PartnerDialogHost/>
    </div>
  );
}

// Reusable section header for subpages — matches homepage visual vocabulary.
// The `eyebrow` prop is accepted for backwards compatibility but no longer
// rendered: the mono "04 / Roadmap" tags were removed site-wide because they
// added chrome without information. The page's title and lead carry context.
function PageHead({ eyebrow, title, lead }) {
  return (
    <section className="subpage-head">
      <div className="container">
        <Reveal>
          <h1 className="subpage-h1">{title}</h1>
          {lead && <p className="subpage-lead">{lead}</p>}
        </Reveal>
      </div>
    </section>
  );
}

if (typeof window !== "undefined") {
  Object.assign(window, { Page, PageHead });
}

export { Page, PageHead };
