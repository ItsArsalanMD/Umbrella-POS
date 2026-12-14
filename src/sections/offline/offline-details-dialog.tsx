import type { OfflineRecord } from 'src/services/offline-queue-service';

import React from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Dialog from '@mui/material/Dialog';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { fDateTime } from 'src/utils/format-time';

interface OfflineDetailsDialogProps {
  open: boolean;
  onClose: () => void;
  record: OfflineRecord | null;
  onRetry: () => void;
}

export function OfflineDetailsDialog({
  open,
  onClose,
  record,
  onRetry,
}: OfflineDetailsDialogProps) {
  if (!record) return null;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Offline Record Details</DialogTitle>

      <DialogContent>
        {record.status === 'failed' && (
          <Alert severity="error" sx={{ mb: 2 }}>
            <strong>Last Error:</strong> {record.lastError}
          </Alert>
        )}

        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 0.5 }}>
            Module
          </Typography>
          <Typography variant="body2">{record.module}</Typography>
        </Box>

        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 0.5 }}>
            Operation
          </Typography>
          <Typography variant="body2">{record.operation}</Typography>
        </Box>

        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 0.5 }}>
            Created At
          </Typography>
          <Typography variant="body2">{fDateTime(record.createdAt)}</Typography>
        </Box>

        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 0.5 }}>
            Status
          </Typography>
          <Typography variant="body2" sx={{ textTransform: 'uppercase' }}>
            {record.status}
          </Typography>
        </Box>

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle2" sx={{ color: 'text.secondary', mb: 1 }}>
          Submitted Information
        </Typography>
        <Box
          sx={{
            p: 2,
            borderRadius: 1,
            bgcolor: 'background.neutral',
            typography: 'body2',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-all',
            fontFamily: 'monospace',
          }}
        >
          {JSON.stringify(record.payload, null, 2)}
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} color="inherit">
          Close
        </Button>
        {record.status === 'failed' && (
          <Button onClick={onRetry} variant="contained" color="primary">
            Retry Sync
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
