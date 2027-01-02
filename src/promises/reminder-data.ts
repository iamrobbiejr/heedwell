import type { NudgeKind } from '@/nudges/plan-nudges';

type Content = { data?: unknown; dataString?: unknown };

/**
 * Android's background task passes the data as text in `dataString`. Everywhere
 * else it has already been read into `data`.
 */
function readData(content: Content): Record<string, unknown> {
  let data = content.data;
  if (!data && typeof content.dataString === 'string') {
    try {
      data = JSON.parse(content.dataString);
    } catch {
      return {};
    }
  }
  return (data ?? {}) as Record<string, unknown>;
}

const kinds: readonly unknown[] = ['people', 'hint', 'checkin'] satisfies NudgeKind[];

export function readNudge(content: Content): NudgeKind | null {
  const { nudge } = readData(content);
  return kinds.includes(nudge) ? (nudge as NudgeKind) : null;
}

export function readReminderData(content: Content) {
  const { promiseId, remindAt } = readData(content);
  return Number(promiseId) > 0 && Number(remindAt) > 0
    ? { promiseId: Number(promiseId), remindAt: Number(remindAt) }
    : null;
}
