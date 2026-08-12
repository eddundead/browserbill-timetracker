import { getKey, setKey } from '@/lib/storage';
import { DEFAULT_SETTINGS, EMPTY_SESSION } from '@/types';
import { evaluate, handleIdleStateChanged, refreshBadge } from '@/lib/tracking';

const TICK_ALARM = 'browserbill-tick';

async function applyIdleInterval(): Promise<void> {
  const settings = await getKey('settings');
  chrome.idle.setDetectionInterval(settings.idleTimeoutMinutes * 60);
}

async function ensureAlarm(): Promise<void> {
  const alarm = await chrome.alarms.get(TICK_ALARM);
  if (!alarm) {
    chrome.alarms.create(TICK_ALARM, { periodInMinutes: 1 });
  }
}

async function bootstrap(): Promise<void> {
  const existingSettings = await getKey('settings');
  await setKey('settings', { ...DEFAULT_SETTINGS, ...existingSettings });
  await applyIdleInterval();
  await ensureAlarm();
  await evaluate();
  await refreshBadge();
}

chrome.runtime.onInstalled.addListener(async () => {
  await setKey('session', EMPTY_SESSION);
  await bootstrap();
});

chrome.runtime.onStartup.addListener(() => {
  bootstrap();
});

chrome.tabs.onActivated.addListener(async () => {
  await evaluate();
  await refreshBadge();
});

chrome.tabs.onUpdated.addListener(async (_tabId, changeInfo, tab) => {
  if (!tab.active) return;
  if (changeInfo.url || changeInfo.status === 'complete') {
    await evaluate();
    await refreshBadge();
  }
});

chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) return;
  await evaluate();
  await refreshBadge();
});

chrome.idle.onStateChanged.addListener(async (state) => {
  await handleIdleStateChanged(state);
  await refreshBadge();
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== TICK_ALARM) return;
  await evaluate();
  await refreshBadge();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;
  if (changes.settings) {
    applyIdleInterval();
  }
});

bootstrap();
