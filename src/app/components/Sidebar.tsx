import { LayoutDashboard, Users, FolderKanban, ListChecks, Globe, History, BarChart3, Settings, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PAGES, type Page } from '@/app/pages/types';

const ICONS: Record<Page, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  clients: Users,
  projects: FolderKanban,
  tasks: ListChecks,
  rules: Globe,
  timeline: History,
  reports: BarChart3,
  settings: Settings,
};

export function Sidebar({ active, onNavigate }: { active: Page; onNavigate: (page: Page) => void }) {
  return (
    <aside className="flex h-screen w-56 shrink-0 flex-col border-r border-border bg-card">
      <div className="flex items-center gap-2 px-4 py-4">
        <Clock className="h-5 w-5 text-primary" />
        <span className="text-sm font-semibold">BrowserBill</span>
      </div>
      <nav className="flex-1 space-y-0.5 px-2">
        {PAGES.map((p) => {
          const Icon = ICONS[p.key];
          const isActive = active === p.key;
          return (
            <button
              key={p.key}
              onClick={() => onNavigate(p.key)}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
              )}
            >
              <Icon className="h-4 w-4" />
              {p.label}
            </button>
          );
        })}
      </nav>
      <div className="px-4 py-3 text-[11px] text-muted-foreground">
        Local-first · v1.0
      </div>
    </aside>
  );
}
