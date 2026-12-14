/*
 * Project: Umbrella-POS
 * Interactive Business & Cashier Operations Dashboard
 */
import { useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { useRouter } from 'src/routes/hooks';

import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';
import { fDateTime } from 'src/utils/format-time';
import { getStoredCurrency } from 'src/utils/format-number';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { Chart, useChart } from 'src/components/chart';
import { SearchableAutocomplete } from 'src/components/common';

import { CashierShiftDialog } from 'src/sections/terminal/cashier-shift-dialog';

import { useAuth } from 'src/auth/auth-context';

import {
  formatDashboardSar,
  type DashboardReportDto,
  type OperatorUserOption,
  type DashboardStockSearchItemDto,
} from '../dashboard-types';

// ----------------------------------------------------------------------

type DatePreset = 'today' | 'yesterday' | 'week' | 'month' | 'year' | 'custom';

const DATE_PRESETS: { value: DatePreset; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'week', label: 'Last 7 Days' },
  { value: 'month', label: 'This Month' },
  { value: 'year', label: 'This Year' },
  { value: 'custom', label: 'Custom' },
];

const TENDER_COLORS = ['#1877F2', '#8E33FF', '#00A76F', '#FFAB00', '#FF5630'];

const todayIso = () => new Date().toISOString().slice(0, 10);

export function OverviewAnalyticsView() {
  const router = useRouter();
  const {
    currentUser,
    companyId: defaultCompanyId,
    isSuperAdmin,
    hasPermission,
  } = useAuth();

  const canViewAdminMode = isSuperAdmin || hasPermission('admin.org');

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId || 1));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);
  const activeCompanyId = isSuperAdmin
    ? Number(selectedCompanyId || defaultCompanyId || 1)
    : Number(defaultCompanyId || 1);

  const [mode, setMode] = useState<'admin' | 'cashier'>(canViewAdminMode ? 'admin' : 'cashier');
  const [preset, setPreset] = useState<DatePreset>('today');
  const [fromDate, setFromDate] = useState<string>(todayIso());
  const [toDate, setToDate] = useState<string>(todayIso());
  const [cashierId, setCashierId] = useState<string>('all');
  const [operators, setOperators] = useState<OperatorUserOption[]>([]);

  const [stockSearchQuery, setStockSearchQuery] = useState('');
  const [stockResults, setStockResults] = useState<DashboardStockSearchItemDto[]>([]);
  const [searchingStock, setSearchingStock] = useState(false);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState<DashboardReportDto | null>(null);
  const [shiftDialogOpen, setShiftDialogOpen] = useState(false);

  useEffect(() => {
    if (!canViewAdminMode && mode === 'admin') {
      setMode('cashier');
    }
  }, [canViewAdminMode, mode]);

  useEffect(() => {
    if (isSuperAdmin) {
      companyService
        .getCompanies()
        .then((list) => setCompaniesList(list))
        .catch(() => setCompaniesList([]));
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    if (!canViewAdminMode || !activeCompanyId) {
      setOperators([]);
      return;
    }
    axiosInstance
      .get(ENDPOINTS.USER.LIST(activeCompanyId))
      .then((res) => {
        const raw = res.data?.data ?? res.data?.result ?? res.data ?? [];
        setOperators(Array.isArray(raw) ? raw : []);
      })
      .catch(() => setOperators([]));
  }, [canViewAdminMode, activeCompanyId]);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params: Record<string, any> = {
        companyId: activeCompanyId,
        preset,
        mode: canViewAdminMode ? mode : 'cashier',
      };
      if (preset === 'custom') {
        params.fromDate = fromDate;
        params.toDate = toDate;
      }
      if (canViewAdminMode && mode === 'admin' && cashierId !== 'all') {
        params.cashierId = Number(cashierId);
      }
      if (stockSearchQuery.trim()) {
        params.stockSearch = stockSearchQuery.trim();
      }
      const res = await axiosInstance.get(ENDPOINTS.REPORT.DASHBOARD, { params });
      const data = (res.data?.data ?? res.data?.result ?? res.data) as DashboardReportDto;
      setReport(data);
      setStockResults(data?.fastStockSearch || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load dashboard report.');
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId, preset, fromDate, toDate, mode, canViewAdminMode, cashierId, stockSearchQuery]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Fast stock search without blocking the rest of the dashboard UX
  const handleStockSearchChange = async (value: string) => {
    setStockSearchQuery(value);
    try {
      setSearchingStock(true);
      const res = await axiosInstance.get(ENDPOINTS.REPORT.DASHBOARD, {
        params: {
          companyId: activeCompanyId,
          preset,
          mode: canViewAdminMode ? mode : 'cashier',
          ...(preset === 'custom' ? { fromDate, toDate } : {}),
          ...(value.trim() ? { stockSearch: value.trim() } : {}),
        },
      });
      const data = (res.data?.data ?? res.data?.result ?? res.data) as DashboardReportDto;
      setStockResults(data?.fastStockSearch || []);
    } catch {
      // Fallback to empty if lookup fails
    } finally {
      setSearchingStock(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const params: Record<string, any> = {
        companyId: activeCompanyId,
        preset,
        mode: canViewAdminMode ? mode : 'cashier',
      };
      if (preset === 'custom') {
        params.fromDate = fromDate;
        params.toDate = toDate;
      }
      if (canViewAdminMode && mode === 'admin' && cashierId !== 'all') {
        params.cashierId = Number(cashierId);
      }
      const res = await axiosInstance.get(ENDPOINTS.REPORT.DASHBOARD_EXPORT, {
        params,
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `POS_Dashboard_Report_${todayIso()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err?.message || 'Failed to export dashboard CSV.');
    } finally {
      setExporting(false);
    }
  };

  const currency = report?.currency || getStoredCurrency() || 'SAR';
  const effectiveMode = report?.mode === 'admin' && canViewAdminMode ? 'admin' : 'cashier';
  const shift = report?.shiftSummary;
  const firstName = currentUser?.firstName || currentUser?.name || 'Operator';

  // ApexCharts configuration for Daily Sales Trend
  const dailyCategories = useMemo(
    () => (report?.dailySales || []).map((d) => d.dateLabel),
    [report]
  );
  const dailySeries = useMemo(
    () => [
      {
        name: 'Gross Sales',
        data: (report?.dailySales || []).map((d) => d.grossSales),
      },
      {
        name: 'COGS',
        data: (report?.dailySales || []).map((d) => d.cogs),
      },
    ],
    [report]
  );

  const salesChartOptions = useChart({
    colors: ['#1877F2', '#8E33FF'],
    stroke: { width: 2, colors: ['transparent'] },
    xaxis: { categories: dailyCategories },
    legend: { show: true },
    tooltip: {
      y: {
        formatter: (val: number) => formatDashboardSar(val, currency),
      },
    },
  });

  return (
    <DashboardContent maxWidth="xl">
      {/* Header Row */}
      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', lg: 'center' }}
        spacing={2}
        sx={{ mb: 2.5 }}
      >
        <Box sx={{ minWidth: 0, flex: { lg: '1 1 auto' } }}>
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography variant="h4" fontWeight={800}>
              POS Operations & Business Dashboard
            </Typography>
            <Chip
              label={effectiveMode === 'admin' ? 'ADMIN EXECUTIVE VIEW' : 'CASHIER SHIFT VIEW'}
              size="small"
              sx={{
                fontWeight: 800,
                bgcolor: effectiveMode === 'admin' ? '#EDF4FE' : '#E6F8F0',
                color: effectiveMode === 'admin' ? '#1877F2' : '#00A76F',
              }}
            />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Welcome, {firstName} — Real-time sales, COGS, profit margins, shift cash
            reconciliation, and fast stock lookup ({currency}).
          </Typography>
        </Box>

        <Stack
          direction="row"
          spacing={1.5}
          useFlexGap
          alignItems="center"
          flexWrap="wrap"
          justifyContent={{ xs: 'flex-start', lg: 'flex-end' }}
          sx={{ flexShrink: 0 }}
        >
          {isSuperAdmin && companiesList.length > 0 && (
            <SearchableAutocomplete
              fullWidth={false}
              size="small"
              sx={{ width: { xs: '100%', sm: 250 } }}
              label="Select Company (Tenant)"
              options={companiesList}
              value={selectedCompanyId}
              getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
              getOptionValue={(comp) => String(comp.companyId)}
              onChange={(val) => setSelectedCompanyId(String(val || '1'))}
              disableClearable
            />
          )}

          <Button
            variant="outlined"
            color="inherit"
            onClick={fetchDashboard}
            sx={{ whiteSpace: 'nowrap' }}
            startIcon={<Iconify icon="solar:refresh-bold" />}
          >
            Refresh
          </Button>

          <Button
            variant="outlined"
            color="primary"
            disabled={exporting || loading}
            onClick={handleExportCsv}
            sx={{ whiteSpace: 'nowrap' }}
            startIcon={
              exporting ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <Iconify icon="eva:download-outline" />
              )
            }
          >
            Export CSV
          </Button>

          <Button
            variant="contained"
            color="primary"
            onClick={() => router.push('/dashboard/order/create')}
            sx={{ whiteSpace: 'nowrap' }}
            startIcon={<Iconify icon="solar:cart-large-2-bold" />}
          >
            Open POS Register
          </Button>
        </Stack>
      </Stack>

      {/* Filter Bar & Mode Switcher */}
      <Card data-tour="dashboard-controls" sx={{ p: 2, mb: 3 }}>
        <Stack
          direction={{ xs: 'column', lg: 'row' }}
          spacing={2}
          alignItems={{ xs: 'stretch', lg: 'center' }}
          justifyContent="space-between"
        >
          {/* Mode Switcher (Admin vs Cashier) */}
          {canViewAdminMode && (
            <ToggleButtonGroup
              size="small"
              exclusive
              value={mode}
              onChange={(_, val) => {
                if (val) setMode(val);
              }}
              color="primary"
            >
              <ToggleButton value="admin">Admin View</ToggleButton>
              <ToggleButton value="cashier">Cashier View</ToggleButton>
            </ToggleButtonGroup>
          )}

          {/* Date Presets */}
          <Stack direction="row" spacing={1} flexWrap="wrap" alignItems="center">
            <ToggleButtonGroup
              size="small"
              exclusive
              value={preset}
              onChange={(_, val) => {
                if (val) setPreset(val);
              }}
              color="primary"
            >
              {DATE_PRESETS.map((p) => (
                <ToggleButton key={p.value} value={p.value}>
                  {p.label}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>

            {preset === 'custom' && (
              <>
                <TextField
                  type="date"
                  size="small"
                  label="From"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                  sx={{ width: 150 }}
                />
                <TextField
                  type="date"
                  size="small"
                  label="To"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                  sx={{ width: 150 }}
                />
              </>
            )}
          </Stack>

          {/* Operator Filter (Admin Mode) */}
          {canViewAdminMode && mode === 'admin' && (
            <TextField
              select
              size="small"
              label="Cashier / Operator"
              value={cashierId}
              onChange={(e) => setCashierId(e.target.value)}
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="all">All Operators</MenuItem>
              {operators.map((op) => (
                <MenuItem key={op.id} value={String(op.id)}>
                  {`${op.firstName || ''} ${op.lastName || ''}`.trim() || op.email}
                </MenuItem>
              ))}
            </TextField>
          )}
        </Stack>
      </Card>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {loading && !report ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* KPI CARDS (SAR) */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card sx={{ p: 2.25, height: '100%' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={800}>
                  GROSS SALES
                </Typography>
                <Typography variant="h5" fontWeight={800} color="#1877F2" sx={{ my: 0.5 }}>
                  {formatDashboardSar(report?.grossSales ?? 0, currency)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {report?.orderCount ?? 0} Orders · AOV{' '}
                  {formatDashboardSar(report?.averageOrderValue ?? 0, currency)}
                </Typography>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card sx={{ p: 2.25, height: '100%' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={800}>
                  REFUNDS & NET SALES
                </Typography>
                <Typography variant="h5" fontWeight={800} color="#1C252E" sx={{ my: 0.5 }}>
                  {formatDashboardSar(report?.netSales ?? 0, currency)}
                </Typography>
                <Typography variant="caption" color="error.main" fontWeight={600}>
                  Refunds: {formatDashboardSar(report?.refunds ?? 0, currency)} (
                  {report?.refundCount ?? 0})
                </Typography>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card sx={{ p: 2.25, height: '100%' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={800}>
                  COGS & GROSS PROFIT
                </Typography>
                <Typography variant="h5" fontWeight={800} color="#00A76F" sx={{ my: 0.5 }}>
                  {formatDashboardSar(report?.grossProfit ?? 0, currency)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  COGS: {formatDashboardSar(report?.cogs ?? 0, currency)}
                </Typography>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card sx={{ p: 2.25, height: '100%' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={800}>
                  EXPENSES & NET PROFIT
                </Typography>
                <Typography
                  variant="h5"
                  fontWeight={800}
                  color={(report?.netProfit ?? 0) >= 0 ? '#00A76F' : '#FF5630'}
                  sx={{ my: 0.5 }}
                >
                  {formatDashboardSar(report?.netProfit ?? 0, currency)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Margin: {(report?.marginPercent ?? 0).toFixed(1)}% · Exp:{' '}
                  {formatDashboardSar(report?.expenses ?? 0, currency)}
                </Typography>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <Card sx={{ p: 2.25, height: '100%' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={800}>
                  ORDERS & AVERAGE ORDER VALUE
                </Typography>
                <Typography variant="h5" fontWeight={800} color="#8E33FF" sx={{ my: 0.5 }}>
                  {formatDashboardSar(report?.averageOrderValue ?? 0, currency)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {report?.orderCount ?? 0} Completed Orders · {report?.totalItemsSold ?? 0} Units
                  Sold
                </Typography>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <Card sx={{ p: 2.25, height: '100%' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={800}>
                  INVENTORY VALUATION
                </Typography>
                <Typography variant="h5" fontWeight={800} color="#FFAB00" sx={{ my: 0.5 }}>
                  {formatDashboardSar(report?.inventoryValuation ?? 0, currency)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {report?.totalStockItemsCount ?? 0} SKUs · {report?.lowStockCount ?? 0} Low ·{' '}
                  {report?.outOfStockCount ?? 0} Out of Stock
                </Typography>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, sm: 12, md: 4 }}>
              <Card
                sx={{
                  p: 2.25,
                  height: '100%',
                  bgcolor: '#EDF4FE',
                  border: '1px solid #1877F2',
                }}
              >
                <Typography variant="caption" color="primary.main" fontWeight={800}>
                  EXPECTED CASH IN DRAWER
                </Typography>
                <Typography variant="h5" fontWeight={800} color="primary.main" sx={{ my: 0.5 }}>
                  {formatDashboardSar(report?.expectedCashInDrawer ?? 0, currency)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Shift Status: <strong>{shift?.status || 'No Shift'}</strong> ·{' '}
                  {shift?.cashierName || firstName}
                </Typography>
              </Card>
            </Grid>
          </Grid>

          {/* CASHIER RECONCILIATION & FAST STOCK SEARCH */}
          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            {/* Expected Cash in Drawer Breakdown */}
            <Grid size={{ xs: 12, lg: 5 }}>
              <Card sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column' }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 1.5 }}
                >
                  <Box>
                    <Typography variant="h6" fontWeight={700}>
                      Cashier Shift Drawer Reconciliation
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {shift?.shiftId
                        ? `Shift #${shift.shiftId} · Started ${fDateTime(shift.shiftStart)}`
                        : 'No active or recorded shift for selected filter'}
                    </Typography>
                  </Box>
                  <Chip
                    label={shift?.status || 'NONE'}
                    size="small"
                    sx={{
                      fontWeight: 700,
                      bgcolor: shift?.status === 'Active' ? '#E6F8F0' : '#F4F6F8',
                      color: shift?.status === 'Active' ? '#00A76F' : '#637381',
                    }}
                  />
                </Stack>

                <Stack spacing={1.25} sx={{ flex: 1 }}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      Opening Float
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      {formatDashboardSar(shift?.openingFloat ?? 0, currency)}
                    </Typography>
                  </Stack>
                  <Divider />
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      (+) Cash Sales
                    </Typography>
                    <Typography variant="body2" fontWeight={700} color="success.main">
                      +{formatDashboardSar(shift?.cashSales ?? 0, currency)}
                    </Typography>
                  </Stack>
                  <Divider />
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      (-) Cash Refunds ({shift?.refundsCount ?? 0})
                    </Typography>
                    <Typography variant="body2" fontWeight={700} color="error.main">
                      -{formatDashboardSar(shift?.cashRefunds ?? 0, currency)}
                    </Typography>
                  </Stack>
                  <Divider />
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      (-) Cash Expenses
                    </Typography>
                    <Typography variant="body2" fontWeight={700} color="warning.dark">
                      -{formatDashboardSar(shift?.cashExpenses ?? 0, currency)}
                    </Typography>
                  </Stack>

                  <Box
                    sx={{
                      mt: 1,
                      p: 1.5,
                      borderRadius: 1.5,
                      bgcolor: '#EDF4FE',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <Typography variant="subtitle2" fontWeight={800} color="primary.main">
                      Expected Cash in Drawer
                    </Typography>
                    <Typography variant="h6" fontWeight={800} color="primary.main">
                      {formatDashboardSar(shift?.expectedCashInDrawer ?? 0, currency)}
                    </Typography>
                  </Box>
                </Stack>

                <Stack direction="row" spacing={1.5} sx={{ mt: 2 }}>
                  <Button
                    variant="contained"
                    color={shift?.status === 'Active' ? 'warning' : 'primary'}
                    fullWidth
                    onClick={() => setShiftDialogOpen(true)}
                    startIcon={
                      <Iconify
                        icon={
                          shift?.status === 'Active'
                            ? 'solar:clock-circle-bold'
                            : 'solar:play-circle-bold'
                        }
                      />
                    }
                  >
                    {shift?.status === 'Active'
                      ? 'Count & End Shift'
                      : 'Start / Manage Shift'}
                  </Button>
                  <Button
                    variant="outlined"
                    color="inherit"
                    onClick={() => router.push('/dashboard/settings/cashier-shifts')}
                  >
                    All Shifts
                  </Button>
                </Stack>
              </Card>
            </Grid>

            {/* Fast Stock Search Widget */}
            <Grid size={{ xs: 12, lg: 7 }}>
              <Card sx={{ p: 2.5, height: '100%' }}>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  spacing={1}
                  sx={{ mb: 1.5 }}
                >
                  <Box>
                    <Typography variant="h6" fontWeight={700}>
                      Fast Stock Search
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Instant SKU, Barcode, Price ({currency}), Stock Qty & VAT % lookup
                    </Typography>
                  </Box>

                  <TextField
                    size="small"
                    placeholder="Search SKU, Barcode, Product Name..."
                    value={stockSearchQuery}
                    onChange={(e) => handleStockSearchChange(e.target.value)}
                    sx={{ minWidth: { xs: '100%', sm: 290 } }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
                        </InputAdornment>
                      ),
                      endAdornment: searchingStock ? (
                        <InputAdornment position="end">
                          <CircularProgress size={16} />
                        </InputAdornment>
                      ) : undefined,
                    }}
                  />
                </Stack>

                <Scrollbar>
                  <TableContainer sx={{ maxHeight: 280 }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell>SKU</TableCell>
                          <TableCell>Product / Barcode</TableCell>
                          <TableCell align="right">Price ({currency})</TableCell>
                          <TableCell align="right">Stock Qty</TableCell>
                          <TableCell align="right">VAT %</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {stockResults.length > 0 ? (
                          stockResults.map((item) => (
                            <TableRow key={item.productId} hover>
                              <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                                {item.productId}
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" fontWeight={600}>
                                  {item.productName}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {item.barcode ? `Barcode: ${item.barcode}` : item.categoryName}
                                </Typography>
                              </TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700, color: '#1877F2' }}>
                                {formatDashboardSar(item.retailPrice, currency)}
                              </TableCell>
                              <TableCell align="right">
                                <Chip
                                  label={`${item.quantity} ${item.unit || 'PCS'}`}
                                  size="small"
                                  sx={{
                                    fontWeight: 700,
                                    bgcolor: item.quantity <= 0 ? '#FFEFEA' : '#E6F8F0',
                                    color: item.quantity <= 0 ? '#FF5630' : '#00A76F',
                                  }}
                                />
                              </TableCell>
                              <TableCell align="right">
                                {item.isTaxExempt ? '0% (Exempt)' : `${item.vatRate}%`}
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell
                              colSpan={5}
                              align="center"
                              sx={{ py: 4, color: 'text.secondary' }}
                            >
                              No matching stock items found.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Scrollbar>
              </Card>
            </Grid>
          </Grid>

          {/* ANALYTICS CHARTS (Admin Mode) & TENDER BREAKDOWN */}
          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            {effectiveMode === 'admin' && (
              <Grid size={{ xs: 12, lg: 8 }}>
                <Card sx={{ p: 2.5, height: '100%' }}>
                  <Typography variant="h6" fontWeight={700}>
                    Daily Sales & COGS Trend ({currency})
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {report?.fromDate ? String(report.fromDate).slice(0, 10) : ''} to{' '}
                    {report?.toDate ? String(report.toDate).slice(0, 10) : ''}
                  </Typography>
                  <Chart
                    type="bar"
                    series={dailySeries}
                    options={salesChartOptions}
                    sx={{ height: 320, mt: 1.5 }}
                  />
                </Card>
              </Grid>
            )}

            <Grid size={{ xs: 12, lg: effectiveMode === 'admin' ? 4 : 12 }}>
              <Card sx={{ p: 2.5, height: '100%' }}>
                <Typography variant="h6" fontWeight={700} sx={{ mb: 0.5 }}>
                  Tender Breakdown
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                  Payment channel distribution ({currency})
                </Typography>

                <Stack spacing={2}>
                  {report?.tenderBreakdown && report.tenderBreakdown.length > 0 ? (
                    report.tenderBreakdown.map((t, idx) => (
                      <Box key={t.tender}>
                        <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                          <Typography variant="body2" fontWeight={600}>
                            {t.tender} ({t.count} txns)
                          </Typography>
                          <Typography variant="body2" fontWeight={700}>
                            {formatDashboardSar(t.amount, currency)} ({t.percentage.toFixed(1)}%)
                          </Typography>
                        </Stack>
                        <LinearProgress
                          variant="determinate"
                          value={Math.min(100, Math.max(0, t.percentage))}
                          sx={{
                            height: 8,
                            borderRadius: 4,
                            bgcolor: '#F4F6F8',
                            '& .MuiLinearProgress-bar': {
                              bgcolor: TENDER_COLORS[idx % TENDER_COLORS.length],
                            },
                          }}
                        />
                      </Box>
                    ))
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      No tender transactions in this period.
                    </Typography>
                  )}
                </Stack>
              </Card>
            </Grid>
          </Grid>

          {/* ADMIN ANALYTICS TABLES: Category Share, Top Products, Cashier Leaderboard */}
          {effectiveMode === 'admin' && (
            <Grid container spacing={2.5} sx={{ mb: 3 }}>
              {/* Top Selling Products */}
              <Grid size={{ xs: 12, lg: 7 }}>
                <Card sx={{ p: 2.5, height: '100%' }}>
                  <Typography variant="h6" fontWeight={700} sx={{ mb: 1.5 }}>
                    Top Selling Products
                  </Typography>
                  <Scrollbar>
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>#</TableCell>
                            <TableCell>Product</TableCell>
                            <TableCell align="right">Qty Sold</TableCell>
                            <TableCell align="right">Revenue ({currency})</TableCell>
                            <TableCell align="right">Profit ({currency})</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {report?.topProducts && report.topProducts.length > 0 ? (
                            report.topProducts.map((p) => (
                              <TableRow key={p.productId} hover>
                                <TableCell sx={{ fontWeight: 700 }}>#{p.rank}</TableCell>
                                <TableCell>
                                  <Typography variant="body2" fontWeight={600}>
                                    {p.productName}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    {p.categoryName} · Stock: {p.currentStock}
                                  </Typography>
                                </TableCell>
                                <TableCell align="right" sx={{ fontWeight: 700 }}>
                                  {p.quantitySold}
                                </TableCell>
                                <TableCell align="right" sx={{ fontWeight: 700 }}>
                                  {formatDashboardSar(p.totalRevenue, currency)}
                                </TableCell>
                                <TableCell
                                  align="right"
                                  sx={{ fontWeight: 700, color: 'success.main' }}
                                >
                                  {formatDashboardSar(p.profit, currency)}
                                </TableCell>
                              </TableRow>
                            ))
                          ) : (
                            <TableRow>
                              <TableCell
                                colSpan={5}
                                align="center"
                                sx={{ py: 4, color: 'text.secondary' }}
                              >
                                No product sales in this period.
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Scrollbar>
                </Card>
              </Grid>

              {/* Category Share & Cashier Leaderboard */}
              <Grid size={{ xs: 12, lg: 5 }}>
                <Stack spacing={2.5} height="100%">
                  <Card sx={{ p: 2.5 }}>
                    <Typography variant="h6" fontWeight={700} sx={{ mb: 1.5 }}>
                      Category Share
                    </Typography>
                    <Stack spacing={1.5}>
                      {report?.categoryShare && report.categoryShare.length > 0 ? (
                        report.categoryShare.slice(0, 6).map((cat, idx) => (
                          <Box key={cat.categoryName}>
                            <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                              <Typography variant="body2" fontWeight={600}>
                                {cat.categoryName}
                              </Typography>
                              <Typography variant="body2" fontWeight={700}>
                                {formatDashboardSar(cat.totalRevenue, currency)} (
                                {cat.percentage.toFixed(1)}%)
                              </Typography>
                            </Stack>
                            <LinearProgress
                              variant="determinate"
                              value={Math.min(100, Math.max(0, cat.percentage))}
                              sx={{
                                height: 6,
                                borderRadius: 3,
                                bgcolor: '#F4F6F8',
                                '& .MuiLinearProgress-bar': {
                                  bgcolor: TENDER_COLORS[idx % TENDER_COLORS.length],
                                },
                              }}
                            />
                          </Box>
                        ))
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          No category breakdown available.
                        </Typography>
                      )}
                    </Stack>
                  </Card>

                  <Card sx={{ p: 2.5 }}>
                    <Typography variant="h6" fontWeight={700} sx={{ mb: 1.5 }}>
                      Cashier Leaderboard
                    </Typography>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Operator</TableCell>
                          <TableCell align="right">Orders</TableCell>
                          <TableCell align="right">Sales ({currency})</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {report?.cashierLeaderboard && report.cashierLeaderboard.length > 0 ? (
                          report.cashierLeaderboard.map((c, idx) => (
                            <TableRow key={`${c.cashierName}-${idx}`} hover>
                              <TableCell>
                                <Typography variant="body2" fontWeight={600}>
                                  {c.cashierName}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  Avg: {formatDashboardSar(c.averageBasket, currency)}
                                </Typography>
                              </TableCell>
                              <TableCell align="right">{c.orderCount}</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700, color: '#00A76F' }}>
                                {formatDashboardSar(c.totalSales, currency)}
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell
                              colSpan={3}
                              align="center"
                              sx={{ py: 3, color: 'text.secondary' }}
                            >
                              No cashier sales recorded.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </Card>
                </Stack>
              </Grid>
            </Grid>
          )}

          {/* CRITICAL STOCK ALERTS & RECENT ORDERS */}
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, lg: 5 }}>
              <Card sx={{ p: 2.5, height: '100%' }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 1.5 }}
                >
                  <Typography variant="h6" fontWeight={700}>
                    Critical Stock Alerts
                  </Typography>
                  <Chip
                    label={`${report?.criticalStockAlerts?.length ?? 0} Alerts`}
                    size="small"
                    sx={{ bgcolor: '#FFEFEA', color: '#FF5630', fontWeight: 700 }}
                  />
                </Stack>
                <Scrollbar>
                  <TableContainer sx={{ maxHeight: 320 }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell>Product</TableCell>
                          <TableCell align="right">Qty / Reorder</TableCell>
                          <TableCell align="center">Status</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {report?.criticalStockAlerts && report.criticalStockAlerts.length > 0 ? (
                          report.criticalStockAlerts.map((a) => (
                            <TableRow key={a.productId} hover>
                              <TableCell>
                                <Typography variant="body2" fontWeight={600}>
                                  {a.productName}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {a.productId} · {formatDashboardSar(a.retailPrice, currency)}
                                </Typography>
                              </TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700 }}>
                                {a.quantity} / {a.reorderLevel} {a.unit}
                              </TableCell>
                              <TableCell align="center">
                                <Chip
                                  label={a.alertStatus}
                                  size="small"
                                  sx={{
                                    fontWeight: 700,
                                    bgcolor:
                                      a.alertStatus === 'Out of Stock' ? '#FFEFEA' : '#FFF7E6',
                                    color:
                                      a.alertStatus === 'Out of Stock' ? '#FF5630' : '#B76E00',
                                  }}
                                />
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell
                              colSpan={3}
                              align="center"
                              sx={{ py: 4, color: 'text.secondary' }}
                            >
                              All stock levels are healthy.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Scrollbar>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, lg: 7 }}>
              <Card sx={{ p: 2.5, height: '100%' }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 1.5 }}
                >
                  <Typography variant="h6" fontWeight={700}>
                    Recent Orders
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => router.push('/dashboard/order/manage')}
                  >
                    All Orders
                  </Button>
                </Stack>
                <Scrollbar>
                  <TableContainer sx={{ maxHeight: 320 }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell>Order #</TableCell>
                          <TableCell>Customer</TableCell>
                          <TableCell>Tender</TableCell>
                          <TableCell align="right">Total ({currency})</TableCell>
                          <TableCell align="center">Status</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {report?.recentOrders && report.recentOrders.length > 0 ? (
                          report.recentOrders.map((o) => (
                            <TableRow key={o.orderId} hover>
                              <TableCell>
                                <Typography variant="body2" fontWeight={700} color="primary.main">
                                  {o.orderNumber}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {fDateTime(o.orderDate)}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" fontWeight={600}>
                                  {o.customerName}
                                </Typography>
                                {o.cashierName && (
                                  <Typography variant="caption" color="text.secondary">
                                    By {o.cashierName}
                                  </Typography>
                                )}
                              </TableCell>
                              <TableCell>
                                <Chip label={o.paymentType || 'Cash'} size="small" variant="outlined" />
                              </TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700 }}>
                                {formatDashboardSar(o.totalPayable, currency)}
                              </TableCell>
                              <TableCell align="center">
                                <Chip
                                  label={o.orderStatus || o.paymentStatus}
                                  size="small"
                                  sx={{
                                    fontWeight: 700,
                                    bgcolor: '#E6F8F0',
                                    color: '#00A76F',
                                  }}
                                />
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell
                              colSpan={5}
                              align="center"
                              sx={{ py: 4, color: 'text.secondary' }}
                            >
                              No recent orders found in this window.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Scrollbar>
              </Card>
            </Grid>
          </Grid>
        </>
      )}

      <CashierShiftDialog
        open={shiftDialogOpen}
        onClose={() => setShiftDialogOpen(false)}
        onShiftStatusChanged={fetchDashboard}
        companyId={activeCompanyId}
      />
    </DashboardContent>
  );
}
