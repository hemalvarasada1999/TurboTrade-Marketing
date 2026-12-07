/* Types for scripts/strategySnapshot.mjs, so vite.config.ts and the tests can
   import it under `strict` without an implicit `any`. Keep in step with the
   .mjs; the row shape matches `virtual:strategy-snapshot` in src/vite-env.d.ts. */
import type { Plugin } from "vite";

export interface SnapshotRow {
  id: number;
  name: string;
  index: string;
  type: string;
}

export const VIRTUAL_ID: "virtual:strategy-snapshot";

export function toSnapshotRows(json: unknown): SnapshotRow[];

export function loadSnapshot(options: {
  apiUrl: string | undefined;
  cacheFile?: string;
  reuseCache?: boolean;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  now?: number;
  log?: (message: string) => void;
}): Promise<SnapshotRow[]>;

export function strategySnapshotPlugin(options: { apiUrl: string | undefined }): Plugin;
