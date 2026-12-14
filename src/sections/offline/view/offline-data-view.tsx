import type { OfflineRecord } from 'src/services/offline-queue-service';

import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import Typography from '@mui/material/Typography';

import { useOnlineStatus } from 'src/hooks/use-online-status';

import { DashboardContent } from 'src/layouts/dashboard';
import { offlineSyncService } from 'src/services/offline-sync-service';
import { offlineQueueService } from 'src/services/offline-queue-service';

import { OfflineTable } from '../offline-table';
import { OfflineDetailsDialog } from '../offline-details-dialog';

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'syncing', label: 'Syncing' },
  { value: 'synced', label: 'Synced' },
  { value: 'failed', label: 'Failed' },
];

export function OfflineDataView() {
  const isOnline = useOnlineStatus();

  const [currentTab, setCurrentTab] = useState('all');
  const [records, setRecords] = useState<OfflineRecord[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [viewRecord, setViewRecord] = useState<OfflineRecord | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'info',
  });

  const fetchRecords = useCallback(async () => {
    try {
      const allRecords = await offlineQueueService.getAllRecords();
      setRecords(allRecords);
    } catch (error) {
      console.error('Failed to fetch offline records', error);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
    const interval = setInterval(fetchRecords, 3000);
    return () => clearInterval(interval);
  }, [fetchRecords]);

  const handleSyncNow = async () => {
    if (!isOnline) {
      setSnackbar({ open: true, message: 'Cannot sync while offline', severity: 'warning' });
      return;
    }

    setIsSyncing(true);
    try {
      const syncedCount = await offlineSyncService.syncPendingRecords();
      setSnackbar({
        open: true,
        message:
          syncedCount > 0
            ? `${syncedCount} offline records synchronized successfully.`
            : 'No pending records to sync.',
        severity: 'success',
      });
      await fetchRecords();
    } catch {
      setSnackbar({ open: true, message: 'Sync failed', severity: 'error' });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleRetry = async (record: OfflineRecord) => {
    setDialogOpen(false);
    if (!isOnline) {
      setSnackbar({ open: true, message: 'Cannot retry while offline', severity: 'warning' });
      return;
    }

    await offlineQueueService.updateRecordStatus(record.id, 'pending');
    await handleSyncNow();
  };

  const handleRemove = async (record: OfflineRecord) => {
    if (
      window.confirm('Are you sure you want to remove this record? This action cannot be undone.')
    ) {
      await offlineQueueService.removeRecord(record.id);
      await fetchRecords();
      setSnackbar({ open: true, message: 'Record removed successfully', severity: 'success' });
    }
  };

  const handleView = (record: OfflineRecord) => {
    setViewRecord(record);
    setDialogOpen(true);
  };

  const filteredRecords = records.filter((r) => currentTab === 'all' || r.status === currentTab);
  const pendingCount = records.filter(
    (r) => r.status === 'pending' || r.status === 'failed'
  ).length;

  return (
    <DashboardContent maxWidth="xl">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ mb: 0.5 }}>
          Offline Data
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Manage data saved locally while the application was offline.
        </Typography>
      </Box>

      <Card
        sx={{ mb: 4, p: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Box>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
            <Box
              sx={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                bgcolor: isOnline ? 'success.main' : 'error.main',
              }}
            />
            <Typography variant="subtitle1">{isOnline ? 'Online' : 'Offline'}</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            {pendingCount} records waiting to synchronize
          </Typography>
        </Box>

        <Button
          variant="contained"
          color="primary"
          onClick={handleSyncNow}
          disabled={!isOnline || isSyncing || pendingCount === 0}
        >
          {isSyncing ? 'Syncing...' : 'Sync Now'}
        </Button>
      </Card>

      <Tabs value={currentTab} onChange={(e, v) => setCurrentTab(v)} sx={{ mb: 3 }}>
        {TABS.map((tab) => (
          <Tab key={tab.value} value={tab.value} label={tab.label} />
        ))}
      </Tabs>

      <OfflineTable
        records={filteredRecords}
        onView={handleView}
        onRetry={handleRetry}
        onRemove={handleRemove}
      />

      <OfflineDetailsDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        record={viewRecord}
        onRetry={() => viewRecord && handleRetry(viewRecord)}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardContent>
  );
}
