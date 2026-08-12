import type { TrackingSession } from '@/types';
import { EMPTY_SESSION } from '@/types';
import { getAll, getKey, setKey } from '@/lib/storage';
import { createTimeEntry, updateTimeEntry } from '@/lib/db';
import { findMatchingRule, isTrackableUrl } from '@/lib/rules';
import { computeDashboardStats } from '@/lib/stats';
import { formatDurationShort } from '@/lib/time';
import { formatMoney } from '@/lib/currency';

async function getActiveHttpTab(): Promise<{ url: string; hostname: string } | null> {
  const windows = await chrome.windows.getAll({ populate: true, windowTypes: ['normal'] });
  const focused = windows.find((w) => w.focused) ?? windows[0];
  const tab = focused?.tabs?.find((t) => t.active);
  const url = tab?.url;
  if (!isTrackableUrl(url)) return null;
  try {
    return { url, hostname: new URL(url).hostname };
  } catch {
    return null;
  }
}

async function finalizeCurrentEntry(session: TrackingSession): Promise<void> {
  if (session.entryId) {
    await updateTimeEntry(session.entryId, { endTime: Date.now() });
  }
}

async function startEntry(
  session: TrackingSession,
  match: { clientId: string; projectId: string; taskId?: string; ruleId: string },
  hostname: string,
  url: string,
  billable: boolean,
): Promise<TrackingSession> {
  const entry = await createTimeEntry({
    clientId: match.clientId,
    projectId: match.projectId,
    taskId: match.taskId,
    startTime: Date.now(),
    endTime: null,
    billable,
    source: 'auto',
    hostname,
    url,
    ruleId: match.ruleId,
  });

  return {
    ...session,
    isTracking: true,
    isPaused: false,
    isIdle: false,
    entryId: entry.id,
    ruleId: match.ruleId,
    clientId: match.clientId,
    projectId: match.projectId,
    taskId: match.taskId ?? null,
    hostname,
    url,
    startTime: entry.startTime,
    lastTickTime: Date.now(),
    lastActivityTime: Date.now(),
  };
}

/**
 * Re-evaluates the active tab against the rule set and reconciles the tracking
 * session to match. Safe to call frequently (tab events, alarms, popup actions) —
 * it is a no-op when nothing has changed.
 */
export async function evaluate(): Promise<TrackingSession> {
  const { rules, projects, session, settings } = await getAll();
  if (!settings.trackingEnabled || session.isPaused || session.isIdle) {
    return session;
  }

  const tab = await getActiveHttpTab();
  const rule = tab ? findMatchingRule(tab.url, rules) : null;

  const alreadyOnRule = session.isTracking && session.ruleId === rule?.id;
  if (alreadyOnRule) {
    const next = { ...session, lastTickTime: Date.now() };
    await setKey('session', next);
    return next;
  }

  await finalizeCurrentEntry(session);

  if (!rule || !tab) {
    const next: TrackingSession = { ...EMPTY_SESSION, isPaused: false, isIdle: false };
    await setKey('session', next);
    return next;
  }

  const project = projects.find((p) => p.id === rule.projectId);
  const next = await startEntry(
    session,
    { clientId: rule.clientId, projectId: rule.projectId, taskId: rule.taskId, ruleId: rule.id },
    tab.hostname,
    tab.url,
    project?.billable ?? true,
  );
  await setKey('session', next);
  return next;
}

export async function pause(): Promise<TrackingSession> {
  const session = await getKey('session');
  await finalizeCurrentEntry(session);
  const next: TrackingSession = { ...session, isTracking: false, entryId: null, isPaused: true };
  await setKey('session', next);
  return next;
}

export async function resume(): Promise<TrackingSession> {
  await setKey('session', { ...(await getKey('session')), isPaused: false });
  return evaluate();
}

export async function stop(): Promise<TrackingSession> {
  const session = await getKey('session');
  await finalizeCurrentEntry(session);
  const next: TrackingSession = { ...EMPTY_SESSION, isPaused: true };
  await setKey('session', next);
  return next;
}

export async function handleIdleStateChanged(state: 'active' | 'idle' | 'locked'): Promise<void> {
  const session = await getKey('session');

  if (state === 'active') {
    if (session.isIdle) {
      await setKey('session', { ...session, isIdle: false, lastActivityTime: Date.now() });
      await evaluate();
    }
    return;
  }

  if (!session.isIdle) {
    await finalizeCurrentEntry(session);
    await setKey('session', {
      ...session,
      isTracking: false,
      entryId: null,
      isIdle: true,
    });
  }
}

export async function refreshBadge(): Promise<void> {
  const { timeEntries, clients, settings, session } = await getAll();
  const stats = computeDashboardStats(timeEntries, clients, settings.weekStartsOn);

  let text: string;
  if (settings.badgeMode === 'revenue') {
    const currency = clients[0]?.currency ?? settings.defaultCurrency;
    text = stats.today.revenue > 0 ? formatMoney(stats.today.revenue, currency).replace(/\.\d+$/, '') : '';
  } else {
    text = stats.today.workedMs > 0 ? formatDurationShort(stats.today.workedMs).replace(/\s.*/, '') : '';
  }

  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({
    color: session.isTracking ? '#188038' : '#5f6368',
  });
}
