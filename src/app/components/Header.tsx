import { Search, Sun, Moon, Monitor } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { useAppStore } from '@/store/useAppStore';
import { updateKey } from '@/lib/storage';
import type { ThemeMode } from '@/types';

const THEME_OPTIONS: { key: ThemeMode; icon: typeof Sun }[] = [
  { key: 'light', icon: Sun },
  { key: 'dark', icon: Moon },
  { key: 'system', icon: Monitor },
];

export function Header({
  title,
  search,
  onSearchChange,
}: {
  title: string;
  search?: string;
  onSearchChange?: (value: string) => void;
}) {
  const theme = useAppStore((s) => s.settings.theme);

  function setTheme(next: ThemeMode) {
    updateKey('settings', (s) => ({ ...s, theme: next }));
  }

  return (
    <div className="flex items-center justify-between border-b border-border bg-background px-6 py-4">
      <h1 className="text-lg font-semibold">{title}</h1>
      <div className="flex items-center gap-3">
        {onSearchChange && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search…"
              className="w-56 pl-8"
            />
          </div>
        )}
        <div className="flex items-center rounded-md border border-border p-0.5">
          {THEME_OPTIONS.map(({ key, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTheme(key)}
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-sm transition-colors',
                theme === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary',
              )}
              title={key}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
