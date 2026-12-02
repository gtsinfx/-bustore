import { WIKIPEDIA_MASTER_DATASET, WikipediaDeviceEntry } from '../components/wikipediaDataset';

export const AGGRESSIVE_CACHE_ENABLED_KEY = 'bustore_wiki_aggressive_cache_enabled';
export const WIKI_SNAPSHOT_STORAGE_KEY = 'bustore_wiki_offline_snapshot';
export const WIKI_CACHE_BUCKET = 'bustore-wiki-offline-v1';
export const WIKI_CACHE_JSON_URL = '/__offline/wikipedia-master-table.json';
export const WIKI_SNAPSHOT_VERSION = '2026.12-master-v2';

export interface AggressiveWikiCacheSnapshot {
  version: string;
  cachedAt: string;
  entryCount: number;
  entries: WikipediaDeviceEntry[];
  exports: {
    wikitext: string;
    markdown: string;
    csv: string;
  };
}

export interface WikipediaCacheStats {
  enabled: boolean;
  cachedAt: string | null;
  count: number;
  sizeKb: number;
  hasSwCache: boolean;
  hasLocalSnapshot: boolean;
  snapshotVersion?: string | null;
}

export function buildWikitextExport(rows: WikipediaDeviceEntry[]): string {
  let out = `{| class="wikitable sortable"\n`;
  out += `|+ รายชื่ออุปกรณ์ Android และสถานะการอัปเกรดระบบปฏิบัติการ (Android System Update & Eligibility Matrix)\n`;
  out += `! ยี่ห้อ !! รุ่นอุปกรณ์ !! รหัสรุ่น !! ปีที่เปิดตัว !! ระบบเริ่มต้น !! ระบบปัจจุบัน !! เป้าหมาย Android 15/16 !! สถานะการอัปเกรด !! นโยบายสิ้นสุด (EOL)\n`;
  out += `|-\n`;
  rows.forEach((row) => {
    out += `| ${row.brand} || ${row.model} || <tt>${row.modelCode}</tt> || ${row.releaseYear} || ${row.launchOS} || ${row.currentOS} || '''${row.targetOS}''' || ${row.statusTh} || ${row.eolYear}\n`;
    out += `|-\n`;
  });
  out += `|}\n`;
  return out;
}

export function buildMarkdownExport(rows: WikipediaDeviceEntry[]): string {
  let out = `# รายชื่ออุปกรณ์และสถานะการอัปเกรด Android (Unified Android Update Schedule)\n\n`;
  out += `| ยี่ห้อ | รุ่นอุปกรณ์ | รหัสรุ่น | ปีเปิดตัว | ระบบเริ่มต้น | ระบบปัจจุบัน | เป้าหมาย OS | สถานะ | สิ้นสุดการสนับสนุน |\n`;
  out += `| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- | :---: |\n`;
  rows.forEach((row) => {
    out += `| ${row.brand} | ${row.model} | \`${row.modelCode}\` | ${row.releaseYear} | ${row.launchOS} | ${row.currentOS} | **${row.targetOS}** | ${row.statusTh} | ${row.eolYear} |\n`;
  });
  return out;
}

export function buildCsvExport(rows: WikipediaDeviceEntry[]): string {
  let out = `Brand,Model,ModelCode,ReleaseYear,LaunchOS,CurrentOS,TargetOS,Status,EOL\n`;
  rows.forEach((row) => {
    out += `"${row.brand}","${row.model}","${row.modelCode}","${row.releaseYear}","${row.launchOS}","${row.currentOS}","${row.targetOS}","${row.statusTh}","${row.eolYear}"\n`;
  });
  return out;
}

export function isAggressiveWikiCacheEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(AGGRESSIVE_CACHE_ENABLED_KEY) === '1';
  } catch {
    return false;
  }
}

function readLocalSnapshot(): AggressiveWikiCacheSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(WIKI_SNAPSHOT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AggressiveWikiCacheSnapshot;
    if (!parsed || !Array.isArray(parsed.entries) || parsed.entries.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function readCacheApiSnapshot(): Promise<AggressiveWikiCacheSnapshot | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await window.caches.open(WIKI_CACHE_BUCKET);
    const match = await cache.match(WIKI_CACHE_JSON_URL);
    if (!match) return null;
    const parsed = (await match.json()) as AggressiveWikiCacheSnapshot;
    if (!parsed || !Array.isArray(parsed.entries) || parsed.entries.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function postMessageToServiceWorker(message: unknown): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    if (navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage(message);
    } else {
      navigator.serviceWorker.ready
        .then((reg) => {
          reg.active?.postMessage(message);
        })
        .catch(() => undefined);
    }
  } catch {
    // ignore SW messaging errors
  }
}

export async function persistWikipediaOfflineSnapshot(): Promise<AggressiveWikiCacheSnapshot> {
  const entries = WIKIPEDIA_MASTER_DATASET.map((entry) => ({ ...entry }));
  const snapshot: AggressiveWikiCacheSnapshot = {
    version: WIKI_SNAPSHOT_VERSION,
    cachedAt: new Date().toISOString(),
    entryCount: entries.length,
    entries,
    exports: {
      wikitext: buildWikitextExport(entries),
      markdown: buildMarkdownExport(entries),
      csv: buildCsvExport(entries),
    },
  };

  const serialized = JSON.stringify(snapshot);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(WIKI_SNAPSHOT_STORAGE_KEY, serialized);
    } catch {
      // ignore localStorage quota/privacy errors
    }

    if ('caches' in window) {
      try {
        const cache = await window.caches.open(WIKI_CACHE_BUCKET);
        const response = new Response(serialized, {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=31536000',
            'X-BuStore-Cache': 'aggressive-offline',
          },
        });
        await cache.put(WIKI_CACHE_JSON_URL, response);
      } catch {
        // ignore Cache API errors
      }
    }
  }

  postMessageToServiceWorker({
    type: 'CACHE_WIKIPEDIA_AGGRESSIVE',
    payload: snapshot,
  });

  return snapshot;
}

export async function clearWikipediaOfflineSnapshot(): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(WIKI_SNAPSHOT_STORAGE_KEY);
    } catch {
      // ignore localStorage errors
    }

    if ('caches' in window) {
      try {
        await window.caches.delete(WIKI_CACHE_BUCKET);
      } catch {
        // ignore Cache API errors
      }
    }
  }

  postMessageToServiceWorker({
    type: 'CLEAR_WIKIPEDIA_AGGRESSIVE',
  });
}

export async function getWikipediaCacheStats(): Promise<WikipediaCacheStats> {
  const enabled = isAggressiveWikiCacheEnabled();
  const localSnap = readLocalSnapshot();
  const swSnap = await readCacheApiSnapshot();

  const activeSnap = swSnap || localSnap;
  let sizeKb = 0;

  if (activeSnap) {
    try {
      const bytes = new Blob([JSON.stringify(activeSnap)]).size;
      sizeKb = Math.max(1, Math.round(bytes / 1024));
    } catch {
      sizeKb = Math.max(1, Math.round(JSON.stringify(activeSnap).length / 1024));
    }
  }

  return {
    enabled,
    cachedAt: activeSnap?.cachedAt ?? null,
    count: activeSnap?.entryCount ?? 0,
    sizeKb,
    hasSwCache: Boolean(swSnap),
    hasLocalSnapshot: Boolean(localSnap),
    snapshotVersion: activeSnap?.version ?? null,
  };
}

export async function setAggressiveWikiCacheEnabled(enabled: boolean): Promise<{
  enabled: boolean;
  snapshot: AggressiveWikiCacheSnapshot | null;
  stats: WikipediaCacheStats;
}> {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(AGGRESSIVE_CACHE_ENABLED_KEY, enabled ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }

  let snapshot: AggressiveWikiCacheSnapshot | null = null;
  if (enabled) {
    snapshot = await persistWikipediaOfflineSnapshot();
  } else {
    await clearWikipediaOfflineSnapshot();
  }

  const stats = await getWikipediaCacheStats();
  return { enabled, snapshot, stats };
}

export async function loadWikipediaTableWithCache(preferCache: boolean): Promise<{
  data: WikipediaDeviceEntry[];
  source: 'live' | 'aggressive-cache';
  cachedAt: string | null;
}> {
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

  if (preferCache || isOffline) {
    const swSnap = await readCacheApiSnapshot();
    const localSnap = readLocalSnapshot();
    const snap = swSnap || localSnap;
    if (snap && snap.entries.length > 0) {
      return {
        data: snap.entries,
        source: 'aggressive-cache',
        cachedAt: snap.cachedAt,
      };
    }
  }

  return {
    data: WIKIPEDIA_MASTER_DATASET,
    source: 'live',
    cachedAt: null,
  };
}
