import { create } from 'zustand';
import type { StoreShape } from '@/types';
import { DEFAULT_SETTINGS, EMPTY_SESSION } from '@/types';
import { getAll, onAnyChanged } from '@/lib/storage';

interface AppState extends StoreShape {
  hydrated: boolean;
}

const useAppStore = create<AppState>(() => ({
  clients: [],
  projects: [],
  tasks: [],
  rules: [],
  timeEntries: [],
  settings: DEFAULT_SETTINGS,
  session: EMPTY_SESSION,
  hydrated: false,
}));

async function hydrate() {
  const all = await getAll();
  useAppStore.setState({ ...all, hydrated: true });
}

hydrate();

onAnyChanged((changes) => {
  const patch: Partial<AppState> = {};
  for (const key of Object.keys(changes) as (keyof StoreShape)[]) {
    patch[key] = changes[key].newValue as never;
  }
  if (Object.keys(patch).length > 0) useAppStore.setState(patch);
});

export { useAppStore };
