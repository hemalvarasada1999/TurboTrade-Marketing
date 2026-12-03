import { useCallback, useEffect, useRef, useState } from "react";
import { fetchStrategies } from "@/lib/strategies";

type Listing = Awaited<ReturnType<typeof fetchStrategies>>;

/* The public strategy listing, fetched once per page view.

   A tiny replacement for what used to be a TanStack Query call: that library
   existed on this site only for this one request, and cost about 13 kB of
   gzipped JavaScript in every page's entry chunk. The behaviour is the same —
   one retry on failure, no refetch on window focus, a manual `refetch`, and
   the request is aborted if the section unmounts. The result is kept at module
   level for five minutes so returning to the home page does not refetch. */

const STALE_MS = 5 * 60 * 1000;
let cache: { at: number; data: Listing } | null = null;

export function useStrategies() {
  const [data, setData] = useState<Listing | undefined>(() =>
    cache && Date.now() - cache.at < STALE_MS ? cache.data : undefined,
  );
  const [isError, setIsError] = useState(false);
  const [isFetching, setIsFetching] = useState(data === undefined);
  const controller = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    controller.current?.abort();
    const ac = new AbortController();
    controller.current = ac;
    setIsFetching(true);
    setIsError(false);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const next = await fetchStrategies(ac.signal);
        if (ac.signal.aborted) return;
        cache = { at: Date.now(), data: next };
        setData(next);
        setIsFetching(false);
        return;
      } catch {
        if (ac.signal.aborted) return;
      }
    }
    setIsError(true);
    setIsFetching(false);
  }, []);

  useEffect(() => {
    if (!(cache && Date.now() - cache.at < STALE_MS)) void load();
    return () => controller.current?.abort();
  }, [load]);

  return { data, isPending: data === undefined && !isError, isError, isFetching, refetch: load };
}
