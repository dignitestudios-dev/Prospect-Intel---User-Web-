import Button from "../../ui/Button";

/** Shown if a page fails to load or crashes, instead of the router's developer error screen. */
const PageError = () => (
  <div className="grid min-h-screen place-items-center px-5 text-center">
    <div>
      <h1 className="text-lg font-semibold text-ink">This page didn&apos;t load</h1>
      <p className="mt-1 text-sm text-ink-500">Check your connection, then reload to try again.</p>
      <Button className="mt-4" onClick={() => window.location.reload()}>
        Reload
      </Button>
    </div>
  </div>
);

export default PageError;
