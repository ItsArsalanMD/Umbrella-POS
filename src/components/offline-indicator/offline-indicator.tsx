import { useState, useEffect } from 'react';

import Chip from '@mui/material/Chip';
import Tooltip from '@mui/material/Tooltip';
import CircularProgress from '@mui/material/CircularProgress';

import { useOnlineStatus } from 'src/hooks/use-online-status';

import { offlineSyncService } from 'src/services/offline-sync-service';
import { offlineQueueService } from 'src/services/offline-queue-service';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const fetchPendingCount = async () => {
    try {
      const records = await offlineQueueService.getPendingRecords();
      setPendingCount(records.length);
    } catch (error) {
      console.error('Failed to get pending offline records', error);
    }
  };

  useEffect(() => {
    fetchPendingCount();
    // In a real app we'd want a better way to listen to queue changes,
    // like a custom event or React context, but interval works for demo/simple cases.
    const interval = setInterval(fetchPendingCount, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let mounted = true;

    if (isOnline && pendingCount > 0 && !isSyncing) {
      const syncData = async () => {
        setIsSyncing(true);
        try {
          await offlineSyncService.syncPendingRecords();
        } finally {
          if (mounted) {
            setIsSyncing(false);
            fetchPendingCount();
          }
        }
      };

      syncData();
    }

    return () => {
      mounted = false;
    };
  }, [isOnline, pendingCount, isSyncing]);

  if (isOnline && pendingCount === 0) {
    return (
      <Tooltip title="Online and fully synced">
        <Chip
          label="Online"
          size="small"
          color="success"
          variant="outlined"
          sx={{ mr: 1, height: 24, fontSize: '0.75rem' }}
        />
      </Tooltip>
    );
  }

  if (isOnline && isSyncing) {
    return (
      <Tooltip title="Synchronizing offline data...">
        <Chip
          icon={<CircularProgress size={12} />}
          label="Syncing..."
          size="small"
          color="info"
          variant="outlined"
          sx={{ mr: 1, height: 24, fontSize: '0.75rem' }}
        />
      </Tooltip>
    );
  }

  return (
    <Tooltip
      title={
        isOnline ? 'Pending records to sync' : 'You are offline. Submissions will be saved locally.'
      }
    >
      <Chip
        label={isOnline ? `Pending (${pendingCount})` : 'Offline'}
        size="small"
        color="error"
        variant={isOnline ? 'outlined' : 'filled'}
        sx={{ mr: 1, height: 24, fontSize: '0.75rem' }}
      />
    </Tooltip>
  );
}
