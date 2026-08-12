export type Page = 'dashboard' | 'clients' | 'projects' | 'tasks' | 'rules' | 'timeline' | 'reports' | 'settings';

export const PAGES: { key: Page; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'clients', label: 'Clients' },
  { key: 'projects', label: 'Projects' },
  { key: 'tasks', label: 'Tasks' },
  { key: 'rules', label: 'Browser Rules' },
  { key: 'timeline', label: 'Timeline' },
  { key: 'reports', label: 'Reports' },
  { key: 'settings', label: 'Settings' },
];
