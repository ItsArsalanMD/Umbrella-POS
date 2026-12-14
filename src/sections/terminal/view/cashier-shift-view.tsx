/*
 * Project: Umbrella-POS
 * Cashier Work Records & Financial Shift Audit View
 */
import { useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Table from '@mui/material/Table';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CardHeader from '@mui/material/CardHeader';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';

import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';
import { fDate, fDateTime } from 'src/utils/format-time';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';

import { CashierShiftDialog, type CashierShiftDto } from '../cashier-shift-dialog';

// ----------------------------------------------------------------------

function formatSar(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  const safe = Number.isFinite(num) ? num : 0;
  return `SAR ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function CashierShiftView() {
  const { companyId: defaultCompanyId, isSuperAdmin } = useAuth();
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId || 1));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  const activeCompanyId = isSuperAdmin
    ? Number(selectedCompanyId || defaultCompanyId || 1)
    : Number(defaultCompanyId || 1);

  useEffect(() => {
    if (isSuperAdmin) {
      companyService
        .getCompanies()
        .then((list) => setCompaniesList(list))
        .catch(() => setCompaniesList([]));
    }
  }, [isSuperAdmin]);

  const [shifts, setShifts] = useState<CashierShiftDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [shiftDialogOpen, setShiftDialogOpen] = useState(false);

  const fetchShifts = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await axiosInstance.get(ENDPOINTS.CASHIER_SHIFT.LIST(activeCompanyId));
      const data = res.data?.data ?? res.data?.result ?? res.data;
      setShifts(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load cashier shift records.');
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId]);

  useEffect(() => {
    fetchShifts();
  }, [fetchShifts]);

  const filteredShifts = useMemo(() => {
    const query = search.toLowerCase().trim();
    return shifts.filter((s) => {
      const matchesSearch =
        !query ||
        s.id.toString().includes(query) ||
        s.cashierName?.toLowerCase().includes(query) ||
        s.note?.toLowerCase().includes(query);

      const matchesStatus = selectedStatus === 'all' || s.status === selectedStatus;
      return matchesSearch && matchesStatus;
    });
  }, [shifts, search, selectedStatus]);

  const totalCashCollected = useMemo(
    () =>
      filteredShifts.reduce((sum, s) => sum + (s.cashSalesTotal ?? s.cashSales ?? 0), 0),
    [filteredShifts]
  );

  const totalDigitalCollected = useMemo(
    () =>
      filteredShifts.reduce((sum, s) => sum + (s.cardSales || 0) + (s.upiSales || 0), 0),
    [filteredShifts]
  );

  const totalVarianceSum = useMemo(
    () =>
      filteredShifts.reduce((sum, s) => sum + (s.varianceAmount ?? s.difference ?? 0), 0),
    [filteredShifts]
  );

  const activeShiftCount = useMemo(
    () => shifts.filter((s) => s.status === 'Active').length,
    [shifts]
  );

  const handleExportCSV = () => {
    if (filteredShifts.length === 0) return;
    const headers = [
      'Shift ID',
      'Cashier Name',
      'Start Time',
      'End Time',
      'Opening Cash (SAR)',
      'Cash Sales Total (SAR)',
      'Card / Digital Sales (SAR)',
      'Total Sales (SAR)',
      'Cash Refunds Total (SAR)',
      'Cash Expenses Total (SAR)',
      'Expected Cash In Drawer (SAR)',
      'Actual Cash Counted (SAR)',
      'Variance Amount (SAR)',
      'Status',
      'Note',
    ];

    const rows = filteredShifts.map((s) => {
      const cashSales = s.cashSalesTotal ?? s.cashSales ?? 0;
      const cashRefunds = s.cashRefundsTotal ?? s.totalRefunds ?? 0;
      const cashExpenses = s.cashExpensesTotal ?? s.totalExpenses ?? 0;
      const expectedCash = s.expectedCashInDrawer ?? s.expectedCash ?? 0;
      const actualCash = s.actualCashCounted ?? s.actualCash ?? '';
      const variance = s.varianceAmount ?? s.difference ?? 0;

      return [
        s.id,
        `"${s.cashierName}"`,
        `"${fDateTime(s.shiftStart)}"`,
        `"${s.shiftEnd ? fDateTime(s.shiftEnd) : 'In Progress'}"`,
        s.openingCash,
        cashSales,
        (s.cardSales || 0) + (s.upiSales || 0),
        s.totalSales,
        cashRefunds,
        cashExpenses,
        expectedCash,
        actualCash,
        variance,
        `"${s.status}"`,
        `"${s.note || ''}"`,
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `Cashier_Shifts_Audit_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const paginatedItems = filteredShifts.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <DashboardContent maxWidth="xl">
      <Box
        sx={{
          mb: 3,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <div>
          <Typography variant="h4">Cashier Work Records & Shift Audit</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Monitor cashier shifts, Expected Cash in Drawer, Actual Cash Counted, and cash
            variances (SAR).
          </Typography>
        </div>

        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<Iconify icon="eva:download-outline" />}
            onClick={handleExportCSV}
            disabled={filteredShifts.length === 0}
          >
            Export CSV
          </Button>

          <Button
            variant="contained"
            color={activeShiftCount > 0 ? 'warning' : 'success'}
            startIcon={
              <Iconify
                icon={activeShiftCount > 0 ? 'solar:clock-circle-bold' : 'solar:play-circle-bold'}
              />
            }
            onClick={() => setShiftDialogOpen(true)}
          >
            {activeShiftCount > 0 ? 'Manage Active Shift / Close Drawer' : 'Start New Shift'}
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* KPI Cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 3 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Total Shift Records
            </Typography>
            <Typography variant="h4" sx={{ mt: 1, fontWeight: 800 }}>
              {filteredShifts.length}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 3 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Total Cash Sales
            </Typography>
            <Typography variant="h4" color="success.main" sx={{ mt: 1, fontWeight: 800 }}>
              {formatSar(totalCashCollected)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 3 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Digital (Card / Transfer) Sales
            </Typography>
            <Typography variant="h4" color="info.main" sx={{ mt: 1, fontWeight: 800 }}>
              {formatSar(totalDigitalCollected)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 3 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Net Cash Variance
            </Typography>
            <Typography
              variant="h4"
              color={
                Math.abs(totalVarianceSum) < 0.01
                  ? 'text.primary'
                  : totalVarianceSum > 0
                    ? 'info.main'
                    : 'error.main'
              }
              sx={{ mt: 1, fontWeight: 800 }}
            >
              {totalVarianceSum > 0
                ? `+${formatSar(totalVarianceSum)}`
                : totalVarianceSum < 0
                  ? `-${formatSar(Math.abs(totalVarianceSum))}`
                  : 'SAR 0.00'}
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Main Table */}
      <Card>
        <CardHeader
          title="Cashier Shift Audit Logs"
          action={
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
              {isSuperAdmin && (
                <SearchableAutocomplete
                  size="small"
                  sx={{ minWidth: 220 }}
                  label="Select Company (Tenant)"
                  options={companiesList}
                  value={selectedCompanyId}
                  getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
                  getOptionValue={(comp) => String(comp.companyId)}
                  onChange={(val) => {
                    setSelectedCompanyId(String(val || '1'));
                    setPage(0);
                  }}
                  disableClearable
                />
              )}

              <TextField
                size="small"
                placeholder="Search by Shift # or Cashier Name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{ width: 240 }}
              />
              <SearchableAutocomplete
                size="small"
                sx={{ width: 140 }}
                label="Status"
                options={[
                  { value: 'all', label: 'All Status' },
                  { value: 'Active', label: 'Active' },
                  { value: 'Closed', label: 'Closed' },
                ]}
                value={selectedStatus}
                getOptionLabel={(o) => o.label}
                getOptionValue={(o) => o.value}
                onChange={(val) => setSelectedStatus(val || 'all')}
                disableClearable
              />
            </Box>
          }
        />

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Scrollbar>
              <TableContainer sx={{ minWidth: 1120 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Shift #</TableCell>
                      <TableCell>Cashier Name</TableCell>
                      <TableCell>Start / End</TableCell>
                      <TableCell align="right">Opening Float</TableCell>
                      <TableCell align="right">Cash Sales</TableCell>
                      <TableCell align="right">Cash Refunds</TableCell>
                      <TableCell align="right">Cash Expenses</TableCell>
                      <TableCell align="right">Card / Digital</TableCell>
                      <TableCell align="right">Expected Cash in Drawer</TableCell>
                      <TableCell align="right">Actual Cash Counted</TableCell>
                      <TableCell align="right">Variance Amount</TableCell>
                      <TableCell align="center">Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedItems.length > 0 ? (
                      paginatedItems.map((row) => {
                        const cashSales = row.cashSalesTotal ?? row.cashSales ?? 0;
                        const cashRefunds = row.cashRefundsTotal ?? row.totalRefunds ?? 0;
                        const cashExpenses = row.cashExpensesTotal ?? row.totalExpenses ?? 0;
                        const expectedCash = row.expectedCashInDrawer ?? row.expectedCash ?? 0;
                        const actualCash = row.actualCashCounted ?? row.actualCash;
                        const variance = row.varianceAmount ?? row.difference ?? 0;
                        const isClosed = row.status === 'Closed';

                        return (
                          <TableRow key={row.id} hover>
                            <TableCell sx={{ fontWeight: 700 }}>#{row.id}</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>{row.cashierName}</TableCell>
                            <TableCell>
                              <Typography variant="caption" display="block">
                                Start: {fDate(row.shiftStart)}
                              </Typography>
                              <Typography
                                variant="caption"
                                color={row.shiftEnd ? 'text.secondary' : 'warning.main'}
                                fontWeight={row.shiftEnd ? 400 : 700}
                              >
                                {row.shiftEnd ? `End: ${fDate(row.shiftEnd)}` : 'In Progress'}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">{formatSar(row.openingCash)}</TableCell>
                            <TableCell
                              align="right"
                              sx={{ color: 'success.main', fontWeight: 600 }}
                            >
                              +{formatSar(cashSales)}
                            </TableCell>
                            <TableCell align="right" sx={{ color: 'error.main' }}>
                              -{formatSar(cashRefunds)}
                            </TableCell>
                            <TableCell align="right" sx={{ color: 'warning.dark' }}>
                              -{formatSar(cashExpenses)}
                            </TableCell>
                            <TableCell align="right">
                              {formatSar((row.cardSales || 0) + (row.upiSales || 0))}
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700, color: '#1877F2' }}>
                              {formatSar(expectedCash)}
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700 }}>
                              {actualCash !== null && actualCash !== undefined
                                ? formatSar(actualCash)
                                : '-'}
                            </TableCell>
                            <TableCell
                              align="right"
                              sx={{
                                fontWeight: 800,
                                color: !isClosed
                                  ? 'text.secondary'
                                  : Math.abs(variance) < 0.01
                                    ? 'success.main'
                                    : variance > 0
                                      ? 'info.main'
                                      : 'error.main',
                              }}
                            >
                              {!isClosed
                                ? '-'
                                : variance > 0
                                  ? `+${formatSar(variance)}`
                                  : variance < 0
                                    ? `-${formatSar(Math.abs(variance))}`
                                    : 'SAR 0.00'}
                            </TableCell>
                            <TableCell align="center">
                              <Box
                                component="span"
                                sx={{
                                  px: 1.2,
                                  py: 0.4,
                                  borderRadius: 1,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  bgcolor: row.status === 'Active' ? '#FFF7E6' : '#E6F8F0',
                                  color: row.status === 'Active' ? '#B76E00' : '#00A76F',
                                }}
                              >
                                {row.status}
                              </Box>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={12} align="center" sx={{ py: 6 }}>
                          <Typography color="text.secondary">
                            No cashier shift records found.
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Scrollbar>

            <TablePagination
              component="div"
              count={filteredShifts.length}
              page={page}
              onPageChange={(_, newPage) => setPage(newPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[5, 10, 25, 50]}
            />
          </>
        )}
      </Card>

      <CashierShiftDialog
        open={shiftDialogOpen}
        onClose={() => setShiftDialogOpen(false)}
        onShiftStatusChanged={fetchShifts}
        companyId={activeCompanyId}
      />
    </DashboardContent>
  );
}
