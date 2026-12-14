import { offlineQueueService } from 'src/services/offline-queue-service';

export interface SubmitOfflineSupportOptions<T, R> {
  module: string;
  operation: 'CREATE' | 'UPDATE' | 'DELETE';
  endpoint: string;
  payload: T;
  onlineSubmit: (payload: T) => Promise<R>;
  description?: string;
  isOnline?: boolean;
}

/**
 * A wrapper to handle form submissions with offline support.
 * If online, it executes the provided `onlineSubmit` function.
 * If offline, it saves the request to IndexedDB via the offline queue.
 */
export async function submitWithOfflineSupport<T, R>({
  module,
  operation,
  endpoint,
  payload,
  onlineSubmit,
  description,
  isOnline,
}: SubmitOfflineSupportOptions<T, R>): Promise<{
  type: 'online' | 'offline';
  result?: R;
  offlineId?: string;
}> {
  const online = isOnline !== undefined ? isOnline : navigator.onLine;

  if (online) {
    try {
      const result = await onlineSubmit(payload);
      return { type: 'online', result };
    } catch (error: any) {
      // If we got a network error despite being online (e.g. backend down or sudden connection loss)
      // axios.ts intercepts errors and strips original messages, leaving response undefined
      const isNetworkError = !error.response && (!error.status || error.status === 0);

      if (
        isNetworkError ||
        error.message === 'Network Error' ||
        error.code === 'ERR_NETWORK' ||
        error.message === 'Something went wrong'
      ) {
        const record = await offlineQueueService.addRecord({
          module,
          operation,
          endpoint,
          payload,
          description,
        });
        return { type: 'offline', offlineId: record.id };
      }
      // Re-throw if it's a real API validation error
      throw error;
    }
  } else {
    // Offline mode
    const record = await offlineQueueService.addRecord({
      module,
      operation,
      endpoint,
      payload,
      description,
    });
    return { type: 'offline', offlineId: record.id };
  }
}
