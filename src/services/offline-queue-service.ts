import { offlineDB } from './offline-db';

export type OfflineRecordStatus = 'pending' | 'syncing' | 'synced' | 'failed';

export interface OfflineRecord {
  id: string;
  module: string;
  operation: 'CREATE' | 'UPDATE' | 'DELETE';
  endpoint: string;
  payload: any;
  status: OfflineRecordStatus;
  createdAt: string;
  updatedAt: string;
  retryCount: number;
  lastError: string | null;
  clientRequestId: string;
  description?: string;
}

export const offlineQueueService = {
  async addRecord(
    record: Omit<
      OfflineRecord,
      'id' | 'createdAt' | 'updatedAt' | 'retryCount' | 'lastError' | 'status' | 'clientRequestId'
    >
  ): Promise<OfflineRecord> {
    const id = `OFF-${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    const newRecord: OfflineRecord = {
      ...record,
      id,
      clientRequestId: id,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
      retryCount: 0,
      lastError: null,
    };

    await offlineDB.add(newRecord);
    return newRecord;
  },

  async getAllRecords(): Promise<OfflineRecord[]> {
    const records = await offlineDB.getAll();
    // Sort by createdAt ascending (FIFO)
    return records.sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  },

  async getPendingRecords(): Promise<OfflineRecord[]> {
    const records = await this.getAllRecords();
    return records.filter((r) => r.status === 'pending' || r.status === 'failed');
  },

  async updateRecordStatus(id: string, status: OfflineRecordStatus, error?: string): Promise<void> {
    const records = await this.getAllRecords();
    const record = records.find((r) => r.id === id);
    if (!record) return;

    record.status = status;
    record.updatedAt = new Date().toISOString();

    if (error) {
      record.lastError = error;
      if (status === 'failed') {
        record.retryCount += 1;
      }
    } else if (status === 'synced' || status === 'syncing') {
      record.lastError = null;
    }

    await offlineDB.update(record);
  },

  async removeRecord(id: string): Promise<void> {
    await offlineDB.remove(id);
  },

  async clearQueue(): Promise<void> {
    await offlineDB.clear();
  },
};
