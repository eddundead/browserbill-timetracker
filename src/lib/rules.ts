import type { Rule } from '@/types';

function stripProtocol(url: string): string {
  return url.replace(/^[a-z]+:\/\//i, '');
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, (ch) => (ch === '*' ? ch : `\\${ch}`));
}

function wildcardToRegExp(pattern: string): RegExp {
  const escaped = escapeRegExp(pattern).replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`);
}

export function matchesRule(url: string, hostname: string, rule: Rule): boolean {
  if (!rule.enabled) return false;
  const pattern = rule.pattern.trim();
  if (!pattern) return false;

  const bareUrl = stripProtocol(url).replace(/\/$/, '');

  switch (rule.matchType) {
    case 'domain': {
      const target = stripProtocol(pattern).replace(/\/$/, '').toLowerCase();
      const host = hostname.toLowerCase();
      return host === target || host.endsWith(`.${target}`);
    }
    case 'prefix': {
      const target = stripProtocol(pattern);
      return bareUrl.startsWith(target) || url.startsWith(pattern);
    }
    case 'wildcard': {
      const target = stripProtocol(pattern);
      const regex = wildcardToRegExp(target);
      return regex.test(bareUrl) || regex.test(url);
    }
    default:
      return false;
  }
}

/** Highest-priority enabled rule matching this URL, or null. Higher `priority` wins. */
export function findMatchingRule(url: string, rules: Rule[]): Rule | null {
  let hostname = '';
  try {
    hostname = new URL(url).hostname;
  } catch {
    return null;
  }

  const candidates = rules
    .filter((r) => r.enabled)
    .filter((r) => matchesRule(url, hostname, r))
    .sort((a, b) => b.priority - a.priority);

  return candidates[0] ?? null;
}

export function isTrackableUrl(url: string | undefined): url is string {
  if (!url) return false;
  return /^https?:\/\//i.test(url);
}
