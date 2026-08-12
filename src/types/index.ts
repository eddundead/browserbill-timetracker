export type ID = string;

export interface Client {
  id: ID;
  name: string;
  company?: string;
  hourlyRate: number;
  currency: string;
  color: string;
  notes?: string;
  archived: boolean;
  createdAt: number;
}

export interface Project {
  id: ID;
  name: string;
  clientId: ID;
  color: string;
  billable: boolean;
  archived: boolean;
  createdAt: number;
}

export interface Task {
  id: ID;
  name: string;
  projectId: ID;
  archived: boolean;
  createdAt: number;
}

export type RuleMatchType = 'domain' | 'prefix' | 'wildcard';

export interface Rule {
  id: ID;
  pattern: string;
  matchType: RuleMatchType;
  clientId: ID;
  projectId: ID;
  taskId?: ID;
  enabled: boolean;
  priority: number;
  createdAt: number;
}

export type EntrySource = 'auto' | 'manual';

export interface TimeEntry {
  id: ID;
  clientId: ID;
  projectId: ID;
  taskId?: ID;
  startTime: number;
  endTime: number | null;
  billable: boolean;
  notes?: string;
  source: EntrySource;
  hostname?: string;
  url?: string;
  ruleId?: ID;
  createdAt: number;
  updatedAt: number;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type BadgeMode = 'hours' | 'revenue';
export type TimeFormat = '12' | '24';
export type WeekStart = 0 | 1; // 0 = Sunday, 1 = Monday

export interface Settings {
  theme: ThemeMode;
  defaultCurrency: string;
  idleTimeoutMinutes: 1 | 5 | 10 | 15 | 30;
  weekStartsOn: WeekStart;
  timeFormat: TimeFormat;
  badgeMode: BadgeMode;
  trackingEnabled: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  defaultCurrency: 'USD',
  idleTimeoutMinutes: 5,
  weekStartsOn: 1,
  timeFormat: '24',
  badgeMode: 'hours',
  trackingEnabled: true,
};

/** Runtime tracking state — persisted so the service worker can resume after suspend. */
export interface TrackingSession {
  isTracking: boolean;
  isPaused: boolean;
  isIdle: boolean;
  entryId: ID | null;
  ruleId: ID | null;
  clientId: ID | null;
  projectId: ID | null;
  taskId: ID | null;
  hostname: string | null;
  url: string | null;
  startTime: number | null;
  lastTickTime: number | null;
  lastActivityTime: number | null;
}

export const EMPTY_SESSION: TrackingSession = {
  isTracking: false,
  isPaused: false,
  isIdle: false,
  entryId: null,
  ruleId: null,
  clientId: null,
  projectId: null,
  taskId: null,
  hostname: null,
  url: null,
  startTime: null,
  lastTickTime: null,
  lastActivityTime: null,
};

export interface StoreShape {
  clients: Client[];
  projects: Project[];
  tasks: Task[];
  rules: Rule[];
  timeEntries: TimeEntry[];
  settings: Settings;
  session: TrackingSession;
}

export type GroupKey = 'client' | 'project' | 'task';

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'RUB', 'UAH', 'PLN', 'INR', 'JPY', 'CNY', 'AUD', 'CAD'] as const;

export const CLIENT_COLORS = [
  '#1a73e8', '#e8710a', '#188038', '#d93025', '#9334e6', '#12a4af', '#e37400', '#3949ab',
];
