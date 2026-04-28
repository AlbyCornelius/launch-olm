import { expect, test } from "@playwright/test";

const ROUTES = [
  { path: "/", h1: /Standardized\.\s*Scalable\.\s*Operational\./ },
  { path: "/pages/about.html", h1: /Operating the\s+European\s+approach to access\./ },
  { path: "/pages/services.html", h1: /Infrastructure,\s+operated\./ },
  { path: "/pages/location.html", h1: /Sardinia\. Our launch\s+gateway\./ },
  { path: "/pages/roadmap.html", h1: /A one-year\s+DEMO phase,\s+then a standing European envelope\./ },
  { path: "/pages/newsroom.html", h1: /What's\s+shipping,\s+what's next\./ },
  { path: "/pages/contact.html", h1: /Talk to the\s+operator\./ },
  { path: "/pages/legal/privacy.html", h1: /Privacy\s+policy\./ },
  { path: "/pages/legal/imprint.html", h1: /Legal\s+information\./ },
  { path: "/pages/legal/cookies.html", h1: /Cookie\s+policy\./ },
];

for (const route of ROUTES) {
  test(`${route.path} renders without client errors`, async ({ page }) => {
    const clientErrors = [];
    page.on("console", (message) => {
      if (message.type() === "error") clientErrors.push(message.text());
    });
    page.on("pageerror", (error) => {
      clientErrors.push(error.message);
    });

    await page.goto(route.path, { waitUntil: "load" });

    await expect(page.locator(".site-header")).toHaveCount(1);
    await expect(page.locator(".site-footer")).toHaveCount(1);
    await expect(page.locator("h1").first()).toContainText(route.h1);
    expect(clientErrors).toEqual([]);
  });
}
