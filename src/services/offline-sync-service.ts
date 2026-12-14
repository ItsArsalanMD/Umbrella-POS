import axiosInstance from 'src/utils/axios';

import { offlineQueueService } from './offline-queue-service';

export const offlineSyncService = {
  isSyncing: false,

  async syncPendingRecords(onProgress?: (current: number, total: number) => void): Promise<number> {
    if (this.isSyncing) return 0;

    // Check if we're actually online
    if (!navigator.onLine) return 0;

    this.isSyncing = true;
    let syncedCount = 0;

    try {
      const pendingRecords = await offlineQueueService.getPendingRecords();
      const total = pendingRecords.length;

      if (total === 0) {
        this.isSyncing = false;
        return 0;
      }

      for (let i = 0; i < total; i++) {
        const record = pendingRecords[i];

        // Report progress
        if (onProgress) {
          onProgress(i + 1, total);
        }

        try {
          await offlineQueueService.updateRecordStatus(record.id, 'syncing');

          // Ensure clientRequestId is passed for idempotency if backend supports it
          const headers = {
            'X-Client-Request-Id': record.clientRequestId,
          };

          if (record.operation === 'CREATE') {
            await axiosInstance.post(record.endpoint, record.payload, { headers });
          } else if (record.operation === 'UPDATE') {
            await axiosInstance.put(record.endpoint, record.payload, { headers });
          } else if (record.operation === 'DELETE') {
            await axiosInstance.delete(record.endpoint, { headers, data: record.payload });
          }

          await offlineQueueService.updateRecordStatus(record.id, 'synced');
          syncedCount++;
        } catch (error: any) {
          // Check if error is network related (meaning we lost connection mid-sync)
          if (error.message === 'Network Error' || !navigator.onLine) {
            await offlineQueueService.updateRecordStatus(
              record.id,
              'pending',
              'Network connection lost during sync'
            );
            break; // Stop syncing remaining records if we lost connection
          }

          const errorMessage =
            error.response?.data?.message || error.message || 'Unknown error occurred during sync';
          await offlineQueueService.updateRecordStatus(record.id, 'failed', errorMessage);
        }
      }
    } finally {
      this.isSyncing = false;
    }

    return syncedCount;
  },
};
