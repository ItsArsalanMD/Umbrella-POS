import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

import { accountingApi } from './accounting-api';
import { formatSar, type OutboxEntryDto, type AccountingPeriodDto } from './types';

interface Props {
  companyId: number;
  onRefreshSummary: () => Promise<void> | void;
  onNotify: (msg: string, severity?: 'success' | 'error' | 'info' | 'warning') => void;
}

export function AccountingPeriodsTab({ companyId, onRefreshSummary, onNotify }: Props) {
  const [periods, setPeriods] = useState<AccountingPeriodDto[]>([]);
  const [outbox, setOutbox] = useState<OutboxEntryDto[]>([]);
  const [outboxStatus, setOutboxStatus] = useState<string>('ALL');
  const [loading, setLoading] = useState(false);

  // Close period modal
  const [closeTarget, setCloseTarget] = useState<AccountingPeriodDto | null>(null);
  const [closeReason, setCloseReason] = useState('');
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState('');

  const [draining, setDraining] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [pData, oData] = await Promise.all([
        accountingApi.getPeriods(companyId),
        accountingApi.getOutbox({
          companyId,
          status: outboxStatus !== 'ALL' ? outboxStatus : undefined,
          limit: 100,
        }),
      ]);
      setPeriods(pData);
      setOutbox(oData);
    } catch (err: any) {
      onNotify(err?.message || 'Failed to load fiscal periods or outbox.', 'error');
    } finally {
      setLoading(false);
    }
  }, [companyId, outboxStatus, onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleConfirmClosePeriod = async () => {
    if (!closeTarget) return;
    try {
      setClosing(true);
      setCloseError('');
      await accountingApi.closePeriod(closeTarget.periodId, closeReason.trim(), companyId);
      onNotify(`Fiscal period "${closeTarget.periodName}" closed.`, 'success');
      setCloseTarget(null);
      await loadData();
      await onRefreshSummary();
    } catch (err: any) {
      setCloseError(err?.message || 'Failed to close fiscal period.');
    } finally {
      setClosing(false);
    }
  };

  const handleReopenPeriod = async (p: AccountingPeriodDto) => {
    try {
      await accountingApi.reopenPeriod(p.periodId, companyId);
      onNotify(`Fiscal period "${p.periodName}" reopened.`, 'success');
      await loadData();
      await onRefreshSummary();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to reopen period.', 'error');
    }
  };

  const handleDrainOutbox = async () => {
    try {
      setDraining(true);
      const res = await accountingApi.drainOutbox(companyId, 50);
      onNotify(
        `Outbox drained: ${res.processedCount} posted, ${res.alreadyPostedSkippedCount} skipped, ${res.failedCount} failed.`,
        res.failedCount > 0 ? 'warning' : 'success'
      );
      await loadData();
      await onRefreshSummary();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to drain outbox.', 'error');
    } finally {
      setDraining(false);
    }
  };

  return (
    <Stack spacing={3}>
      {/* Fiscal Periods */}
      <Card sx={{ p: 2.5 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          sx={{ mb: 2 }}
        >
          <Box>
            <Typography variant="subtitle1" fontWeight={700}>
              Fiscal Periods & Period Locking Governance
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Closed periods block retroactive manual or automated GL postings.
            </Typography>
          </Box>
        </Stack>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Scrollbar>
            <TableContainer sx={{ minWidth: 760 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Year</TableCell>
                    <TableCell>Period #</TableCell>
                    <TableCell>Period Name</TableCell>
                    <TableCell>Start Date</TableCell>
                    <TableCell>End Date</TableCell>
                    <TableCell align="center">Status</TableCell>
                    <TableCell>Closed At</TableCell>
                    <TableCell align="right">Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {periods.length > 0 ? (
                    periods.map((p) => (
                      <TableRow key={p.periodId} hover>
                        <TableCell sx={{ fontWeight: 700 }}>{p.yearCode}</TableCell>
                        <TableCell>{p.periodNumber}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{p.periodName}</TableCell>
                        <TableCell>{String(p.startDate).slice(0, 10)}</TableCell>
                        <TableCell>{String(p.endDate).slice(0, 10)}</TableCell>
                        <TableCell align="center">
                          <Chip
                            label={p.status}
                            size="small"
                            sx={{
                              fontWeight: 700,
                              bgcolor: p.isOpen ? '#E6F8F0' : '#FFEFEA',
                              color: p.isOpen ? '#00A76F' : '#FF5630',
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          {p.closedAtUtc ? String(p.closedAtUtc).slice(0, 16).replace('T', ' ') : '-'}
                        </TableCell>
                        <TableCell align="right">
                          {p.isOpen ? (
                            <Button
                              size="small"
                              variant="outlined"
                              color="warning"
                              onClick={() => {
                                setCloseTarget(p);
                                setCloseReason('');
                                setCloseError('');
                              }}
                            >
                              Close Period
                            </Button>
                          ) : (
                            <Button
                              size="small"
                              variant="outlined"
                              color="primary"
                              onClick={() => handleReopenPeriod(p)}
                            >
                              Reopen
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                        No fiscal periods configured.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Scrollbar>
        )}
      </Card>

      {/* Accounting Outbox */}
      <Card sx={{ p: 2.5 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          justifyContent="space-between"
          alignItems={{ xs: 'stretch', sm: 'center' }}
          sx={{ mb: 2 }}
        >
          <Box>
            <Typography variant="subtitle1" fontWeight={700}>
              POS Accounting Outbox (Idempotent Event Queue)
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Tracks POS sales, returns, purchases, and expenses synchronized to double-entry GL.
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5} alignItems="center">
            <TextField
              select
              size="small"
              value={outboxStatus}
              onChange={(e) => setOutboxStatus(e.target.value)}
              sx={{ minWidth: 140 }}
            >
              <MenuItem value="ALL">All Events</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="consumed">Consumed</MenuItem>
              <MenuItem value="failed">Failed</MenuItem>
            </TextField>

            <Button
              variant="contained"
              color="secondary"
              disabled={draining}
              onClick={handleDrainOutbox}
              startIcon={
                draining ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <Iconify icon="solar:bolt-bold" />
                )
              }
            >
              Drain Outbox
            </Button>
          </Stack>
        </Stack>

        <Scrollbar>
          <TableContainer sx={{ minWidth: 820 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>Doc #</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Tender</TableCell>
                  <TableCell align="right">Amount (SAR)</TableCell>
                  <TableCell align="center">Status</TableCell>
                  <TableCell>Created At</TableCell>
                  <TableCell>Last Error</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {outbox.length > 0 ? (
                  outbox.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell>#{row.id}</TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                        {row.number}
                      </TableCell>
                      <TableCell>{row.sourceDocumentType}</TableCell>
                      <TableCell>{row.tender}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {formatSar(row.totalAmount)}
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          label={row.status.toUpperCase()}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            bgcolor:
                              row.status === 'consumed'
                                ? '#E6F8F0'
                                : row.status === 'pending'
                                  ? '#FFF7E6'
                                  : '#FFEFEA',
                            color:
                              row.status === 'consumed'
                                ? '#00A76F'
                                : row.status === 'pending'
                                  ? '#B76E00'
                                  : '#FF5630',
                          }}
                        />
                      </TableCell>
                      <TableCell>{String(row.createdAt).slice(0, 16).replace('T', ' ')}</TableCell>
                      <TableCell sx={{ color: 'error.main', maxWidth: 240 }}>
                        {row.lastError || '-'}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      No outbox entries found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Scrollbar>
      </Card>

      {/* Close Period Modal */}
      <Dialog
        open={Boolean(closeTarget)}
        onClose={() => setCloseTarget(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Close Fiscal Period</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            {closeError && <Alert severity="error">{closeError}</Alert>}
            <Typography variant="body2" color="text.secondary">
              Closing <strong>{closeTarget?.periodName}</strong> (
              {String(closeTarget?.startDate || '').slice(0, 10)} to{' '}
              {String(closeTarget?.endDate || '').slice(0, 10)}) will prevent any further GL
              postings in this period.
            </Typography>
            <TextField
              label="Closing Reason / Note"
              placeholder="e.g. Month-end books reconciled and closed"
              value={closeReason}
              onChange={(e) => setCloseReason(e.target.value)}
              multiline
              rows={2}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={() => setCloseTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="warning"
            disabled={closing}
            onClick={handleConfirmClosePeriod}
          >
            Confirm Close Period
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
