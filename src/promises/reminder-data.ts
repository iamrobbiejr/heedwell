type Content = { data?: unknown; dataString?: unknown };

/**
 * Android's background task passes the data as text in `dataString`. Everywhere
 * else it has already been read into `data`.
 */
export function readReminderData(content: Content) {
  let data = content.data;
  if (!data && typeof content.dataString === 'string') {
    try {
      data = JSON.parse(content.dataString);
    } catch {
      return null;
    }
  }
  const { promiseId, remindAt } = (data ?? {}) as Record<string, unknown>;
  return Number(promiseId) > 0 && Number(remindAt) > 0
    ? { promiseId: Number(promiseId), remindAt: Number(remindAt) }
    : null;
}
