import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App.tsx";
import "./index.css";
import { initMetaPixel } from "@/lib/metaPixel";
import { installCtaTracking } from "@/lib/analytics";
import { captureAttributionSnapshot } from "@/lib/attribution";
import { initPosthog } from "@/lib/posthog";

/* Analytics start-up. Everything here is a no-op off the production hosts or
   without the matching consent. */
/* PostHog (disabled unless flag, host allowlist and analytics consent all
   pass). The attribution snapshot must be read BEFORE initMetaPixel(), which
   strips non-campaign query parameters from the address bar. */
captureAttributionSnapshot();
installCtaTracking();

/* The Pixel (~150 KB of third-party script) and the PostHog SDK (~125 KB,
   returning visitors who have accepted analytics) load once the page has
   finished and the browser is idle, so they never compete with the hero image
   or the app bundle for the first paint. The attribution snapshot above has
   already been taken; PostHog queues events until its SDK is ready, and the
   entry PageView is sent with the then-current URL. */
function whenIdle(task: () => void) {
  const schedule = () => {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(task, { timeout: 4000 });
    } else {
      setTimeout(task, 1500);
    }
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
}
whenIdle(() => {
  initMetaPixel();
  initPosthog();
});

const root = document.getElementById("root")!;
const app = (
  <BrowserRouter>
    <App />
  </BrowserRouter>
);

/* A prerendered page (scripts/prerender.mjs) arrives with its markup already in
   #root: attach to it rather than rebuilding it. The dev server and any route
   that was not prerendered start empty and render normally. */
if (root.hasChildNodes()) {
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}
