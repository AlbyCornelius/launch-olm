import React, { useEffect } from "react";
import { Header, PartnerDialogHost, initPageAtmosphere } from "../legacy/primitives.jsx";
import { Hero, WhatWeBuild, ValueStrip, Thesis, FooterCTA, SiteFooter } from "../legacy/sections.jsx";

export default function HomeApp() {
  useEffect(() => {
    initPageAtmosphere();
    const footer = document.querySelector(".site-footer");
    if (!footer) return;
    const measure = () => {
      document.documentElement.style.setProperty("--footer-h", `${footer.offsetHeight}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(footer);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <div id="root">
      <div className="sky-bg"></div>
      <div className="sky-noise"></div>
      <div className="stars"></div>
      <div className="sky-aircraft" aria-hidden="true"></div>
      <Header routePath="/" />
      <main>
        <Hero />
        <WhatWeBuild />
        <ValueStrip />
        <Thesis />
        <FooterCTA />
      </main>
      <SiteFooter routePath="/" />
      <PartnerDialogHost />
    </div>
  );
}
