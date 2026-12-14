/*
 * Project: Umbrella-POS
 * Cashier Shift Start / End & Financial Drawer Reconciliation Dialog
 */
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';

import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';
import { fDateTime } from 'src/utils/format-time';

import { Iconify } from 'src/components/iconify';

import { useAuth } from 'src/auth/auth-context';

// ----------------------------------------------------------------------

export interface CashierShiftDto {
  id: number;
  companyId?: number;
  cashierId: number;
  cashierName: string;
  shiftStart: string;
  shiftEnd?: string | null;
  openingCash: number;
  cashSales: number;
  cardSales: number;
  upiSales: number;
  totalSales: number;
  totalRefunds: number;
  totalExpenses: number;
  expectedCash: number;
  actualCash?: number | null;
  difference?: number | null;
  expectedCashInDrawer?: number | null;
  actualCashCounted?: number | null;
  varianceAmount?: number | null;
  cashSalesTotal?: number;
  cashRefundsTotal?: number;
  cashExpensesTotal?: number;
  status: string;
  note?: string | null;
}

function formatSar(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  const safe = Number.isFinite(num) ? num : 0;
  return `SAR ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onShiftStatusChanged?: () => void;
  companyId?: number;
}

export function CashierShiftDialog({
  open,
  onClose,
  onShiftStatusChanged,
  companyId: propCompanyId,
}: Props) {
  const { companyId: authCompanyId } = useAuth();
  const activeCompanyId = propCompanyId ?? (authCompanyId ? Number(authCompanyId) : undefined);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [activeShift, setActiveShift] = useState<CashierShiftDto | null>(null);

  const [openingCashStr, setOpeningCashStr] = useState('0');
  const [closingCashStr, setClosingCashStr] = useState('0');
  const [note, setNote] = useState('');

  const fetchActiveShift = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await axiosInstance.get(ENDPOINTS.CASHIER_SHIFT.ACTIVE(activeCompanyId));
      const shift = (res.data?.data ?? res.data?.result ?? res.data ?? null) as CashierShiftDto | null;
      setActiveShift(shift);
      if (shift) {
        const expected = shift.expectedCashInDrawer ?? shift.expectedCash ?? 0;
        setClosingCashStr(String(expected));
      } else {
        setOpeningCashStr('0');
      }
      setNote('');
    } catch (err: any) {
      setError(err?.message || 'Failed to check active cashier shift.');
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId]);

  useEffect(() => {
    if (open) {
      fetchActiveShift();
    }
  }, [open, fetchActiveShift]);

  const handleStartShift = async () => {
    const openingCash = parseFloat(openingCashStr);
    if (Number.isNaN(openingCash) || openingCash < 0) {
      setError('Please enter a valid non-negative opening cash float.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      await axiosInstance.post(ENDPOINTS.CASHIER_SHIFT.START(activeCompanyId), {
        openingCash,
        openingFloat: openingCash,
        note: note.trim() || undefined,
        companyId: activeCompanyId ? Number(activeCompanyId) : undefined,
      });
      if (onShiftStatusChanged) onShiftStatusChanged();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to start shift.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEndShift = async () => {
    const actualCash = parseFloat(closingCashStr);
    if (Number.isNaN(actualCash) || actualCash < 0) {
      setError('Please enter a valid actual cash counted amount.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      await axiosInstance.post(ENDPOINTS.CASHIER_SHIFT.END(activeCompanyId), {
        actualCash,
        actualCashCounted: actualCash,
        note: note.trim() || undefined,
        companyId: activeCompanyId ? Number(activeCompanyId) : undefined,
      });
      if (onShiftStatusChanged) onShiftStatusChanged();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to end shift.');
    } finally {
      setSubmitting(false);
    }
  };

  const cashSalesTotal = activeShift
    ? (activeShift.cashSalesTotal ?? activeShift.cashSales ?? 0)
    : 0;
  const cashRefundsTotal = activeShift
    ? (activeShift.cashRefundsTotal ?? activeShift.totalRefunds ?? 0)
    : 0;
  const cashExpensesTotal = activeShift
    ? (activeShift.cashExpensesTotal ?? activeShift.totalExpenses ?? 0)
    : 0;
  const expectedCashInDrawer = activeShift
    ? (activeShift.expectedCashInDrawer ?? activeShift.expectedCash ?? 0)
    : 0;

  const actualCashCounted = parseFloat(closingCashStr) || 0;
  const varianceAmount = Math.round((actualCashCounted - expectedCashInDrawer) * 100) / 100;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Iconify
            icon={
              activeShift ? 'solar:clock-circle-bold-duotone' : 'solar:play-circle-bold-duotone'
            }
            width={26}
            sx={{ color: activeShift ? 'warning.main' : 'success.main' }}
          />
          <Typography variant="h6" fontWeight={700}>
            {activeShift ? `Active Shift #${activeShift.id}` : 'Start Cashier Work Shift'}
          </Typography>
        </Box>
        <Typography
          variant="caption"
          sx={{
            px: 1.5,
            py: 0.5,
            borderRadius: 1,
            fontWeight: 700,
            bgcolor: activeShift ? '#FFF7E6' : '#E6F8F0',
            color: activeShift ? '#B76E00' : '#00A76F',
          }}
        >
          {activeShift ? 'SHIFT IN PROGRESS' : 'DRAWER CLOSED'}
        </Typography>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ py: 2.5 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2.5 }}>
            {error}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : activeShift ? (
          <Box>
            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>
              Started at <strong>{fDateTime(activeShift.shiftStart)}</strong> by{' '}
              <strong>{activeShift.cashierName}</strong>
            </Typography>

            <Grid container spacing={1.5} sx={{ mb: 3 }}>
              <Grid size={{ xs: 6, sm: 4 }}>
                <Card sx={{ p: 1.5, textAlign: 'center', bgcolor: '#F9FAFB' }}>
                  <Typography variant="caption" color="text.secondary">
                    Opening Float
                  </Typography>
                  <Typography variant="subtitle2" fontWeight={700}>
                    {formatSar(activeShift.openingCash)}
                  </Typography>
                </Card>
              </Grid>
              <Grid size={{ xs: 6, sm: 4 }}>
                <Card sx={{ p: 1.5, textAlign: 'center', bgcolor: '#E6F8F0' }}>
                  <Typography variant="caption" color="text.secondary">
                    Cash Sales Total
                  </Typography>
                  <Typography variant="subtitle2" fontWeight={700} color="success.main">
                    +{formatSar(cashSalesTotal)}
                  </Typography>
                </Card>
              </Grid>
              <Grid size={{ xs: 6, sm: 4 }}>
                <Card sx={{ p: 1.5, textAlign: 'center', bgcolor: '#EDF4FE' }}>
                  <Typography variant="caption" color="text.secondary">
                    Card / Digital Sales
                  </Typography>
                  <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                    +{formatSar((activeShift.cardSales || 0) + (activeShift.upiSales || 0))}
                  </Typography>
                </Card>
              </Grid>
              <Grid size={{ xs: 6, sm: 4 }}>
                <Card sx={{ p: 1.5, textAlign: 'center', bgcolor: '#FFEFEA' }}>
                  <Typography variant="caption" color="text.secondary">
                    Cash Refunds Total
                  </Typography>
                  <Typography variant="subtitle2" fontWeight={700} color="error.main">
                    -{formatSar(cashRefundsTotal)}
                  </Typography>
                </Card>
              </Grid>
              <Grid size={{ xs: 6, sm: 4 }}>
                <Card sx={{ p: 1.5, textAlign: 'center', bgcolor: '#FFF7E6' }}>
                  <Typography variant="caption" color="text.secondary">
                    Cash Expenses Total
                  </Typography>
                  <Typography variant="subtitle2" fontWeight={700} color="warning.dark">
                    -{formatSar(cashExpensesTotal)}
                  </Typography>
                </Card>
              </Grid>
              <Grid size={{ xs: 6, sm: 4 }}>
                <Card sx={{ p: 1.5, textAlign: 'center', bgcolor: '#F5EEFF' }}>
                  <Typography variant="caption" color="text.secondary">
                    Expected Cash in Drawer
                  </Typography>
                  <Typography variant="subtitle2" fontWeight={800} color="secondary.main">
                    {formatSar(expectedCashInDrawer)}
                  </Typography>
                </Card>
              </Grid>
            </Grid>

            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
              Cash Count Reconciliation on Closing:
            </Typography>

            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Actual Cash Counted (SAR)"
                  type="number"
                  inputProps={{ min: 0, step: '0.01' }}
                  value={closingCashStr}
                  onChange={(e) => setClosingCashStr(e.target.value)}
                  size="small"
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <Box
                  sx={{
                    p: 1.2,
                    borderRadius: 1,
                    bgcolor:
                      Math.abs(varianceAmount) < 0.01
                        ? '#E6F8F0'
                        : varianceAmount > 0
                          ? '#EDF4FE'
                          : '#FFEFEA',
                    border: '1px solid',
                    borderColor:
                      Math.abs(varianceAmount) < 0.01
                        ? '#00A76F'
                        : varianceAmount > 0
                          ? '#1877F2'
                          : '#FF5630',
                    textAlign: 'center',
                  }}
                >
                  <Typography variant="caption" color="text.secondary" display="block">
                    Variance Amount
                  </Typography>
                  <Typography
                    variant="subtitle2"
                    fontWeight={800}
                    color={
                      Math.abs(varianceAmount) < 0.01
                        ? 'success.main'
                        : varianceAmount > 0
                          ? 'primary.main'
                          : 'error.main'
                    }
                  >
                    {varianceAmount > 0
                      ? `+${formatSar(varianceAmount)} (OVER)`
                      : varianceAmount < 0
                        ? `-${formatSar(Math.abs(varianceAmount))} (SHORT)`
                        : 'SAR 0.00 (MATCHED)'}
                  </Typography>
                </Box>
              </Grid>
            </Grid>

            <TextField
              fullWidth
              multiline
              rows={2}
              label="Shift Closing Note / Remarks"
              placeholder="e.g. Cash drawer reconciled cleanly."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              size="small"
            />
          </Box>
        ) : (
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
              Enter the opening cash drawer float balance in SAR to begin your cashier shift.
            </Typography>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label="Opening Cash Float (SAR)"
                  type="number"
                  inputProps={{ min: 0, step: '0.01' }}
                  value={openingCashStr}
                  onChange={(e) => setOpeningCashStr(e.target.value)}
                  size="small"
                  helperText="Cash float provided in drawer at shift start"
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  label="Opening Shift Note (Optional)"
                  placeholder="e.g. Counter 1 opened"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  size="small"
                />
              </Grid>
            </Grid>
          </Box>
        )}
      </DialogContent>

      <Divider />

      <DialogActions sx={{ px: 3, py: 2, display: 'flex', justifyContent: 'space-between' }}>
        <Button onClick={onClose} variant="outlined" color="inherit">
          Cancel
        </Button>

        {activeShift ? (
          <Button
            onClick={handleEndShift}
            variant="contained"
            color="warning"
            disabled={submitting}
            startIcon={
              submitting ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <Iconify icon="solar:stop-circle-bold" />
              )
            }
            sx={{ px: 3 }}
          >
            End Shift & Close Drawer
          </Button>
        ) : (
          <Button
            onClick={handleStartShift}
            variant="contained"
            color="success"
            disabled={submitting}
            startIcon={
              submitting ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <Iconify icon="solar:play-circle-bold" />
              )
            }
            sx={{ px: 3 }}
          >
            Start Cashier Shift
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
