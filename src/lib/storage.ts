import type { StoreShape } from '@/types';
import { DEFAULT_SETTINGS, EMPTY_SESSION } from '@/types';

const DEFAULTS: StoreShape = {
  clients: [],
  projects: [],
  tasks: [],
  rules: [],
  timeEntries: [],
  settings: DEFAULT_SETTINGS,
  session: EMPTY_SESSION,
};

type StoreKey = keyof StoreShape;

/** Read one key from chrome.storage.local, falling back to its default shape. */
export async function getKey<K extends StoreKey>(key: K): Promise<StoreShape[K]> {
  const result = await chrome.storage.local.get(key);
  return (result[key] as StoreShape[K]) ?? DEFAULTS[key];
}

/** Read every key in one round trip. */
export async function getAll(): Promise<StoreShape> {
  const result = await chrome.storage.local.get(Object.keys(DEFAULTS));
  return {
    clients: result.clients ?? DEFAULTS.clients,
    projects: result.projects ?? DEFAULTS.projects,
    tasks: result.tasks ?? DEFAULTS.tasks,
    rules: result.rules ?? DEFAULTS.rules,
    timeEntries: result.timeEntries ?? DEFAULTS.timeEntries,
    settings: { ...DEFAULTS.settings, ...(result.settings ?? {}) },
    session: { ...DEFAULTS.session, ...(result.session ?? {}) },
  };
}

export async function setKey<K extends StoreKey>(key: K, value: StoreShape[K]): Promise<void> {
  await chrome.storage.local.set({ [key]: value });
}

export async function updateKey<K extends StoreKey>(
  key: K,
  updater: (current: StoreShape[K]) => StoreShape[K],
): Promise<StoreShape[K]> {
  const current = await getKey(key);
  const next = updater(current);
  await setKey(key, next);
  return next;
}

/** Fires whenever any watched key changes, with the new value already unwrapped. */
export function onKeyChanged<K extends StoreKey>(key: K, callback: (value: StoreShape[K]) => void): () => void {
  const listener = (changes: { [k: string]: chrome.storage.StorageChange }, areaName: string) => {
    if (areaName !== 'local') return;
    const change = changes[key];
    if (change) callback((change.newValue as StoreShape[K]) ?? DEFAULTS[key]);
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}

export function onAnyChanged(callback: (changes: Record<string, chrome.storage.StorageChange>) => void): () => void {
  const listener = (changes: { [k: string]: chrome.storage.StorageChange }, areaName: string) => {
    if (areaName !== 'local') return;
    callback(changes);
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}

export { DEFAULTS as STORAGE_DEFAULTS };
