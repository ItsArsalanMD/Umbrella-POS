import type { OfflineRecord, OfflineRecordStatus } from 'src/services/offline-queue-service';

import React from 'react';

import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import IconButton from '@mui/material/IconButton';
import TableContainer from '@mui/material/TableContainer';

import { fDateTime } from 'src/utils/format-time';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

interface OfflineTableProps {
  records: OfflineRecord[];
  onView: (record: OfflineRecord) => void;
  onRetry: (record: OfflineRecord) => void;
  onRemove: (record: OfflineRecord) => void;
}

const getStatusColor = (status: OfflineRecordStatus) => {
  switch (status) {
    case 'pending':
      return 'warning';
    case 'syncing':
      return 'info';
    case 'synced':
      return 'success';
    case 'failed':
      return 'error';
    default:
      return 'default';
  }
};

export function OfflineTable({ records, onView, onRetry, onRemove }: OfflineTableProps) {
  return (
    <Card>
      <Scrollbar>
        <TableContainer sx={{ overflow: 'unset' }}>
          <Table sx={{ minWidth: 800 }}>
            <TableHead>
              <TableRow>
                <TableCell>Module</TableCell>
                <TableCell>Description</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {records.map((row) => (
                <TableRow hover key={row.id}>
                  <TableCell>{row.module}</TableCell>
                  <TableCell>{row.description || `${row.operation} Request`}</TableCell>
                  <TableCell>{fDateTime(row.createdAt)}</TableCell>
                  <TableCell>
                    <Chip
                      label={row.status.toUpperCase()}
                      color={getStatusColor(row.status)}
                      size="small"
                      variant="outlined"
                    />
                    {row.status === 'failed' && (
                      <Tooltip title={row.lastError || 'Unknown Error'}>
                        <Iconify
                          icon="eva:info-outline"
                          width={16}
                          sx={{ ml: 1, verticalAlign: 'middle', color: 'error.main' }}
                        />
                      </Tooltip>
                    )}
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="View Details">
                      <IconButton onClick={() => onView(row)}>
                        <Iconify icon="eva:eye-fill" />
                      </IconButton>
                    </Tooltip>

                    {row.status === 'failed' && (
                      <Tooltip title="Retry Sync">
                        <IconButton onClick={() => onRetry(row)} color="primary">
                          <Iconify icon="eva:refresh-fill" />
                        </IconButton>
                      </Tooltip>
                    )}

                    <Tooltip title="Remove">
                      <IconButton onClick={() => onRemove(row)} color="error">
                        <Iconify icon="eva:trash-2-outline" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}

              {records.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 3 }}>
                    No offline records found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Scrollbar>
    </Card>
  );
}
