import { useEffect, useState } from "react";

/* False on the server and during hydration, true after the first client
   effect. Anything that depends on the browser (hostname, cookies, storage,
   Global Privacy Control) must render the same as the prerendered HTML first,
   or React discards the HTML and logs hydration errors #418 / #423 / #425. */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
