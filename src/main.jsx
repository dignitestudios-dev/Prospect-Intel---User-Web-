import { StrictMode, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ReduxProvider } from "./lib/store/provider.jsx";
import "./index.css";
import "./App.css";
import Loader from "./components/global/Loader.jsx";
import { SplashOverlay, markBooted } from "./components/global/Splash.jsx";
import AppRouter from "./config/router/AppRouter.jsx";
import { ToasterContainer } from "./components/global/Toaster.jsx";
import ReactQueryProvider from "./lib/query/ReactQueryProvider.jsx";

/** Shows the brand splash on every page load while the app starts up underneath. */
function AppBoot({ children }) {
  const [active, setActive] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setActive(false), 1700);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      {children}
      <SplashOverlay active={active} onGone={markBooted} />
    </>
  );
}

// A new deploy removes the old page files, so a tab opened before it can no longer load them.
// Reload once to pick up the new version; the time check stops a reload loop if it still fails.
window.addEventListener("vite:preloadError", () => {
  const last = Number(sessionStorage.getItem("pi_reloaded_at")) || 0;
  if (Date.now() - last < 10000) return;
  sessionStorage.setItem("pi_reloaded_at", String(Date.now()));
  window.location.reload();
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Suspense fallback={<Loader />}>
      <ReduxProvider>
        <ReactQueryProvider>
          <ToasterContainer />
          <AppBoot>
            <AppRouter />
          </AppBoot>
        </ReactQueryProvider>
      </ReduxProvider>
    </Suspense>
  </StrictMode>,
);
