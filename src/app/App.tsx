import { useState } from 'react';
import { useTheme } from '@/lib/useTheme';
import { useAppStore } from '@/store/useAppStore';
import { useHashRoute } from '@/lib/useHashRoute';
import { Sidebar } from '@/app/components/Sidebar';
import { Header } from '@/app/components/Header';
import { PAGES, type Page } from '@/app/pages/types';
import { DashboardPage } from '@/app/pages/DashboardPage';
import { ClientsPage } from '@/app/pages/ClientsPage';
import { ProjectsPage } from '@/app/pages/ProjectsPage';
import { TasksPage } from '@/app/pages/TasksPage';
import { RulesPage } from '@/app/pages/RulesPage';
import { TimelinePage } from '@/app/pages/TimelinePage';
import { ReportsPage } from '@/app/pages/ReportsPage';
import { SettingsPage } from '@/app/pages/SettingsPage';

const SEARCHABLE: Page[] = ['clients', 'projects', 'tasks', 'timeline'];

export function App() {
  useTheme();
  const hydrated = useAppStore((s) => s.hydrated);
  const [page, setPage] = useHashRoute<Page>('dashboard');
  const [search, setSearch] = useState('');

  const title = PAGES.find((p) => p.key === page)?.label ?? '';

  if (!hydrated) {
    return <div className="flex h-screen items-center justify-center text-sm text-muted-foreground">Loading…</div>;
  }

  return (
    <div className="flex h-screen bg-background text-foreground">
      <Sidebar active={page} onNavigate={setPage} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header
          title={title}
          search={SEARCHABLE.includes(page) ? search : undefined}
          onSearchChange={SEARCHABLE.includes(page) ? setSearch : undefined}
        />
        <main className="flex-1 overflow-y-auto p-6">
          {page === 'dashboard' && <DashboardPage onNavigate={setPage} />}
          {page === 'clients' && <ClientsPage search={search} />}
          {page === 'projects' && <ProjectsPage search={search} />}
          {page === 'tasks' && <TasksPage search={search} />}
          {page === 'rules' && <RulesPage />}
          {page === 'timeline' && <TimelinePage search={search} />}
          {page === 'reports' && <ReportsPage />}
          {page === 'settings' && <SettingsPage />}
        </main>
      </div>
    </div>
  );
}
