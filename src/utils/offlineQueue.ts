/**
 * offlineQueue.ts
 *
 * A lightweight persistent queue for chat messages that need to be sent once
 * the user returns to online mode.  Messages are stored in localStorage so
 * they survive page reloads.
 */

export interface QueuedMessage {
  id: string;          // unique id for idempotency
  chatId: string;      // transaction / chat id
  payload: Record<string, unknown>; // the full message body to POST
  queuedAt: string;    // ISO timestamp
}

const QUEUE_KEY = 'offline_message_queue';

/** Return all currently-queued messages. */
export function getQueue(): QueuedMessage[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as QueuedMessage[];
  } catch {
    return [];
  }
}

/** Add a message to the queue. */
export function enqueueMessage(chatId: string, payload: Record<string, unknown>): QueuedMessage {
  const item: QueuedMessage = {
    id: `qm_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    chatId,
    payload,
    queuedAt: new Date().toISOString(),
  };
  const current = getQueue();
  current.push(item);
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(current));
  } catch (e) {
    console.warn('[offlineQueue] Failed to persist queue', e);
  }
  return item;
}

/** Remove a single message from the queue by id. */
export function dequeueMessage(id: string): void {
  const updated = getQueue().filter((m) => m.id !== id);
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn('[offlineQueue] Failed to update queue', e);
  }
}

/** Flush all queued messages via the provided send function.
 *  Removes each message only after a successful send.
 *  Returns the number of messages successfully flushed. */
export async function flushQueue(
  sendFn: (chatId: string, payload: Record<string, unknown>) => Promise<void>
): Promise<number> {
  const queue = getQueue();
  if (queue.length === 0) return 0;

  let flushed = 0;
  for (const item of queue) {
    try {
      await sendFn(item.chatId, item.payload);
      dequeueMessage(item.id);
      flushed++;
    } catch (err) {
      console.warn('[offlineQueue] Failed to flush message', item.id, err);
      // Stop on first failure to preserve ordering
      break;
    }
  }
  return flushed;
}

/** How many messages are waiting to be sent. */
export function queueLength(): number {
  return getQueue().length;
}
