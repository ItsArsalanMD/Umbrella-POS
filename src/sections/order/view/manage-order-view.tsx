/*
 * Project: Umbrella-POS
 * Orders & Invoices Management View:
 * KPI strip, Search/DocType/Status/Payment/Date filters, CSV Export,
 * Status Update modal (mandatory Reason min 3 chars), Debit Note (383),
 * Document Switcher detail modal, ZATCA Print & Launch Return.
 */
import type { PrintLayoutFormat, PrintableZatcaDoc, PrintableDocument } from 'src/components/invoice-print';

import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Alert from '@mui/material/Alert';
import Select from '@mui/material/Select';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import FormControl from '@mui/material/FormControl';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';

import { useRouter } from 'src/routes/hooks';

import { fDateTime } from 'src/utils/format-time';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { SearchableAutocomplete } from 'src/components/common';
import { PrintDocumentModal } from 'src/components/invoice-print';

import { useAuth } from 'src/auth/auth-context';

import { OrderViewDialog } from './order-view-dialog';
import { OrderDeleteDialog } from './order-delete-dialog';
import {
  formatSar,
  orderService,
  getApiErrorMessage,
  mapZatcaDtoToPrintable,
  mapOrderToPrintableDocument,
} from '../order-service';

import type { Order, OrderKpiDto } from '../order-type';

// ----------------------------------------------------------------------

const CARD_SX = {
  bgcolor: '#FFFFFF',
  borderRadius: '16px',
  border: '1px solid #E5E8EB',
  boxShadow: '0 1px 3px rgba(28,37,46,0.06), 0 8px 24px rgba(28,37,46,0.04)',
};

const DATE_PRESETS = [
  { value: '', label: 'All Dates' },
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'This Month' },
  { value: 'year', label: 'This Year' },
  { value: 'custom', label: 'Custom Range' },
];

export function ManageOrderView() {
  const router = useRouter();
  const { companyId: authCompanyId, isSuperAdmin } = useAuth();

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(
    authCompanyId ? String(authCompanyId) : ''
  );
  const [companiesList, setCompaniesList] = useState<Company[]>([]);
  const activeCompanyId = isSuperAdmin
    ? selectedCompanyId
      ? Number(selectedCompanyId)
      : authCompanyId
        ? Number(authCompanyId)
        : undefined
    : authCompanyId
      ? Number(authCompanyId)
      : undefined;

  useEffect(() => {
    if (isSuperAdmin) {
      companyService
        .getCompanies()
        .then((list) => {
          setCompaniesList(list);
          if (!selectedCompanyId && list.length > 0) {
            setSelectedCompanyId(String(list[0].companyId ?? list[0].id));
          }
        })
        .catch(() => setCompaniesList([]));
    }
  }, [isSuperAdmin, selectedCompanyId]);

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [documentType, setDocumentType] = useState('All');
  const [orderStatus, setOrderStatus] = useState('All');
  const [paymentType, setPaymentType] = useState('All');
  const [datePreset, setDatePreset] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  // Data
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [kpis, setKpis] = useState<OrderKpiDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  // Modals
  const [viewOpen, setViewOpen] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Status Update Modal (Reason min 3 chars)
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<Order | null>(null);
  const [nextOrderStatus, setNextOrderStatus] = useState('Completed');
  const [nextPaymentStatus, setNextPaymentStatus] = useState('Paid');
  const [statusReason, setStatusReason] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusError, setStatusError] = useState('');

  // Print Modal
  const [printOpen, setPrintOpen] = useState(false);
  const [printDoc, setPrintDoc] = useState<PrintableDocument | null>(null);
  const [printZatcas, setPrintZatcas] = useState<PrintableZatcaDoc[]>([]);
  const [printLayout, setPrintLayout] = useState<PrintLayoutFormat>('80mm');

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({ open: false, message: '', severity: 'success' });

  const buildFilterParams = useCallback(
    (includePaging: boolean) => ({
      companyId: activeCompanyId,
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(documentType !== 'All' ? { documentType } : {}),
      ...(orderStatus !== 'All' ? { orderStatus } : {}),
      ...(paymentType !== 'All' ? { paymentType } : {}),
      ...(datePreset && datePreset !== 'custom' ? { datePreset } : {}),
      ...(datePreset === 'custom' && fromDate ? { fromDate } : {}),
      ...(datePreset === 'custom' && toDate ? { toDate } : {}),
      ...(includePaging ? { page: page + 1, pageSize: rowsPerPage } : {}),
    }),
    [activeCompanyId, datePreset, documentType, fromDate, orderStatus, page, paymentType, rowsPerPage, search, toDate]
  );

  const loadData = useCallback(async () => {
    if (!activeCompanyId) {
      setOrders([]);
      setTotalCount(0);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [paged, kpiData] = await Promise.all([
        orderService.getOrdersPaged(buildFilterParams(true)),
        orderService.getOrderKpis(buildFilterParams(false)),
      ]);
      setOrders(paged.items);
      setTotalCount(paged.totalCount);
      setKpis(kpiData);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load orders & KPIs.'));
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId, buildFilterParams]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await orderService.exportOrdersCsv(buildFilterParams(false));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setSnackbar({
        open: true,
        message: getApiErrorMessage(err, 'CSV export failed.'),
        severity: 'error',
      });
    } finally {
      setExporting(false);
    }
  };

  const handlePrintOrder = async (order: Order) => {
    try {
      const [detailed, zatca] = await Promise.all([
        orderService.getOrderById(order.id, activeCompanyId).catch(() => order),
        orderService.getZatcaDocByOrder(order.id, activeCompanyId),
      ]);
      const docs: PrintableZatcaDoc[] = [];
      const primaryZ = mapZatcaDtoToPrintable(zatca);
      if (primaryZ) docs.push(primaryZ);

      setPrintZatcas(docs);
      setPrintLayout(detailed.saleRegime === 'B2B' ? 'a4' : '80mm');
      setPrintDoc(mapOrderToPrintableDocument(detailed, zatca));
      setPrintOpen(true);
    } catch (err) {
      setSnackbar({
        open: true,
        message: getApiErrorMessage(err, 'Unable to prepare invoice for printing.'),
        severity: 'error',
      });
    }
  };

  const handleOpenStatusModal = (order: Order) => {
    setStatusTarget(order);
    setNextOrderStatus(order.orderStatus || 'Completed');
    setNextPaymentStatus(order.paymentStatus || 'Paid');
    setStatusReason('');
    setStatusError('');
    setStatusModalOpen(true);
  };

  const handleSubmitStatusUpdate = async () => {
    if (!statusTarget) return;
    if (statusReason.trim().length < 3) {
      setStatusError('Reason is required (minimum 3 characters).');
      return;
    }

    setStatusSaving(true);
    setStatusError('');
    try {
      await orderService.updateOrderStatus(statusTarget.id, {
        companyId: activeCompanyId,
        orderStatus: nextOrderStatus,
        paymentStatus: nextPaymentStatus,
        reason: statusReason.trim(),
      });
      setStatusModalOpen(false);
      setSnackbar({
        open: true,
        message: `Order ${statusTarget.orderNumber} status updated to ${nextOrderStatus}.`,
        severity: 'success',
      });
      await loadData();
    } catch (err) {
      setStatusError(getApiErrorMessage(err, 'Failed to update status.'));
    } finally {
      setStatusSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedOrder) return;
    try {
      await orderService.deleteOrder(selectedOrder.id, activeCompanyId);
      setDeleteOpen(false);
      setSelectedOrder(null);
      setSnackbar({ open: true, message: 'Order deleted.', severity: 'info' });
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete order.'));
    }
  };

  return (
    <DashboardContent maxWidth="xl" sx={{ pb: 5 }}>
      {/* Header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
        gap={2}
        mb={3}
      >
        <Box>
          <Typography variant="h4" fontWeight={800} sx={{ color: '#1C252E' }}>
            Orders &amp; Fiscal Invoices
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Tax Invoices (388), Credit Notes (381), Debit Notes (383), Status Governance &amp; ZATCA Print
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.25} flexWrap="wrap">
          <Button
            variant="outlined"
            disabled={exporting}
            onClick={() => void handleExportCsv()}
            startIcon={
              exporting ? (
                <CircularProgress size={16} />
              ) : (
                <Iconify icon="solar:download-minimalistic-bold" />
              )
            }
            sx={{ borderRadius: '8px', borderColor: '#DFE3E8', color: '#1C252E', fontWeight: 700 }}
          >
            Export CSV
          </Button>
          <Button
            variant="contained"
            startIcon={<Iconify icon="solar:add-circle-bold" />}
            onClick={() => router.push('/orders/create')}
            sx={{
              borderRadius: '8px',
              bgcolor: '#1877F2',
              color: '#FFFFFF',
              fontWeight: 700,
              '&:hover': { bgcolor: '#0C63D4' },
            }}
          >
            POS Register
          </Button>
        </Stack>
      </Stack>

      {/* KPI Strip */}
      <Grid data-tour="orders-kpis" container spacing={2} sx={{ mb: 2.5 }}>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card sx={{ ...CARD_SX, p: 2, height: '100%' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              TOTAL DOCUMENTS
            </Typography>
            <Typography variant="h4" fontWeight={800} sx={{ mt: 0.5, color: '#1C252E' }}>
              {kpis?.totalOrders ?? 0}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Inv: {kpis?.invoiceCount ?? 0} · CN: {kpis?.creditNoteCount ?? 0} · DN: {kpis?.debitNoteCount ?? 0}
            </Typography>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card sx={{ ...CARD_SX, p: 2, height: '100%' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              GROSS SALES
            </Typography>
            <Typography variant="h5" fontWeight={800} sx={{ mt: 0.5, color: '#1877F2' }}>
              {formatSar(kpis?.grossSales ?? 0)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Includes Debit Notes: {formatSar(kpis?.debitNotesTotal ?? 0)}
            </Typography>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card sx={{ ...CARD_SX, p: 2, height: '100%' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              NET SALES
            </Typography>
            <Typography variant="h5" fontWeight={800} sx={{ mt: 0.5, color: '#00A76F' }}>
              {formatSar(kpis?.netSales ?? 0)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Credit Notes: - {formatSar(kpis?.creditNotesTotal ?? 0)}
            </Typography>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card sx={{ ...CARD_SX, p: 2, height: '100%' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              NET VAT (15%)
            </Typography>
            <Typography variant="h5" fontWeight={800} sx={{ mt: 0.5, color: '#B76E00' }}>
              {formatSar(kpis?.totalVat ?? 0)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Completed: {kpis?.completedCount ?? 0}
            </Typography>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card sx={{ ...CARD_SX, p: 2, height: '100%' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              COLLECTED / DUE
            </Typography>
            <Typography variant="h5" fontWeight={800} sx={{ mt: 0.5, color: '#1C252E' }}>
              {formatSar(kpis?.totalCollected ?? 0)}
            </Typography>
            <Typography variant="caption" sx={{ color: (kpis?.totalDue ?? 0) > 0 ? '#FF5630' : '#637381' }}>
              Due: {formatSar(kpis?.totalDue ?? 0)}
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Filter & Table Card */}
      <Card sx={{ ...CARD_SX, overflow: 'hidden' }}>
        <Box sx={{ p: 2.25, borderBottom: '1px solid #E5E8EB' }}>
          <Grid container spacing={1.5} alignItems="center">
            {isSuperAdmin && (
              <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
                <SearchableAutocomplete
                  size="small"
                  label="Company"
                  options={companiesList}
                  value={selectedCompanyId}
                  onChange={(val) => {
                    setSelectedCompanyId(String(val || ''));
                    setPage(0);
                  }}
                  getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId ?? comp.id})`}
                  getOptionValue={(comp) => String(comp.companyId ?? comp.id)}
                />
              </Grid>
            )}

            <Grid size={{ xs: 12, sm: 6, md: isSuperAdmin ? 3 : 4 }}>
              <TextField
                fullWidth
                size="small"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder="Search Order #, Customer, Phone, VAT, UUID..."
              />
            </Grid>

            <Grid size={{ xs: 6, sm: 4, md: 2 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Document Type</InputLabel>
                <Select
                  label="Document Type"
                  value={documentType}
                  onChange={(e) => {
                    setDocumentType(e.target.value);
                    setPage(0);
                  }}
                >
                  <MenuItem value="All">All Types</MenuItem>
                  <MenuItem value="Invoice">Retail Invoice (388)</MenuItem>
                  <MenuItem value="B2BInvoice">B2B Invoice (388)</MenuItem>
                  <MenuItem value="CreditNote">Credit Note (381)</MenuItem>
                  <MenuItem value="DebitNote">Debit Note (383)</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 6, sm: 4, md: 2 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select
                  label="Status"
                  value={orderStatus}
                  onChange={(e) => {
                    setOrderStatus(e.target.value);
                    setPage(0);
                  }}
                >
                  <MenuItem value="All">All Statuses</MenuItem>
                  <MenuItem value="Completed">Completed</MenuItem>
                  <MenuItem value="Paid">Paid</MenuItem>
                  <MenuItem value="Pending">Pending</MenuItem>
                  <MenuItem value="Refunded">Refunded</MenuItem>
                  <MenuItem value="Cancelled">Cancelled</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 6, sm: 4, md: 2 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Payment</InputLabel>
                <Select
                  label="Payment"
                  value={paymentType}
                  onChange={(e) => {
                    setPaymentType(e.target.value);
                    setPage(0);
                  }}
                >
                  <MenuItem value="All">All Methods</MenuItem>
                  <MenuItem value="Cash">Cash</MenuItem>
                  <MenuItem value="Card">Card</MenuItem>
                  <MenuItem value="Mada">Mada</MenuItem>
                  <MenuItem value="STC Pay">STC Pay</MenuItem>
                  <MenuItem value="Bank Transfer">Bank Transfer</MenuItem>
                  <MenuItem value="Credit">Credit</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 6, sm: 4, md: isSuperAdmin ? 2 : 2.5 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Date</InputLabel>
                <Select
                  label="Date"
                  value={datePreset}
                  onChange={(e) => {
                    setDatePreset(e.target.value);
                    setPage(0);
                  }}
                >
                  {DATE_PRESETS.map((dp) => (
                    <MenuItem key={dp.value || 'all'} value={dp.value}>
                      {dp.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {datePreset === 'custom' && (
              <>
                <Grid size={{ xs: 6, sm: 3, md: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="From Date"
                    InputLabelProps={{ shrink: true }}
                    value={fromDate}
                    onChange={(e) => {
                      setFromDate(e.target.value);
                      setPage(0);
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 6, sm: 3, md: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="To Date"
                    InputLabelProps={{ shrink: true }}
                    value={toDate}
                    onChange={(e) => {
                      setToDate(e.target.value);
                      setPage(0);
                    }}
                  />
                </Grid>
              </>
            )}
          </Grid>
        </Box>

        {loading ? (
          <Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <TableContainer sx={{ overflowX: 'auto' }}>
              <Table size="small" sx={{ '& th, & td': { px: 1 } }}>
                <TableHead sx={{ bgcolor: '#F4F6F8' }}>
                  <TableRow sx={{ height: 42 }}>
                    <TableCell sx={{ fontWeight: 700, color: '#637381' }}>Order #</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#637381' }}>Type</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#637381' }}>Date</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#637381' }}>Customer</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#637381' }}>Payment</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: '#637381' }}>
                      VAT
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: '#637381' }}>
                      Total (SAR)
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#637381' }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#637381' }}>ZATCA</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: '#637381', minWidth: 190 }}>
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {orders.map((order) => {
                    const isCn = order.documentType === 'CreditNote' || order.invoiceTypeCode === '381';
                    const isDn = order.documentType === 'DebitNote' || order.invoiceTypeCode === '383';
                    const isBase = !isCn && !isDn;

                    return (
                      <TableRow key={order.id} hover sx={{ height: 48 }}>
                        <TableCell>
                          <Typography
                            variant="body2"
                            fontWeight={800}
                            sx={{ color: '#1877F2', cursor: 'pointer' }}
                            onClick={() => {
                              setViewingOrder(order);
                              setViewOpen(true);
                            }}
                          >
                            {order.orderNumber}
                          </Typography>
                          {order.parentOrderNumber && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              Ref: {order.parentOrderNumber}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={
                              isCn
                                ? '381 CN'
                                : isDn
                                  ? '383 DN'
                                  : order.saleRegime === 'B2B'
                                    ? '388 B2B'
                                    : '388 Retail'
                            }
                            color={isCn ? 'warning' : isDn ? 'error' : order.saleRegime === 'B2B' ? 'primary' : 'default'}
                            sx={{ fontWeight: 700, fontSize: 11 }}
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption">{fDateTime(order.orderDate)}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {order.customerName || 'Walk-In Customer'}
                          </Typography>
                          {order.customerVatNumber && (
                            <Typography variant="caption" color="text.secondary">
                              VAT: {order.customerVatNumber}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{order.paymentType}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {order.paymentStatus}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          {formatSar((order.totalVatAmount || 0) + (order.totalTax || 0))}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800 }}>
                          {formatSar(order.totalPayable)}
                        </TableCell>
                        <TableCell>
                          <Label
                            color={
                              order.orderStatus === 'Completed' || order.orderStatus === 'Paid'
                                ? 'success'
                                : order.orderStatus === 'Cancelled' || order.orderStatus === 'Refunded'
                                  ? 'error'
                                  : 'warning'
                            }
                          >
                            {order.orderStatus || 'Completed'}
                          </Label>
                        </TableCell>
                        <TableCell>
                          {order.zatcaIcv ? (
                            <Chip
                              size="small"
                              label={`ICV #${order.zatcaIcv}`}
                              sx={{ bgcolor: '#E6F8F0', color: '#007867', fontWeight: 700, fontSize: 11 }}
                            />
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              -
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.25} justifyContent="flex-end">
                            <Tooltip title="View Details & Document Switcher (388/381/383)">
                              <IconButton
                                size="small"
                                color="info"
                                onClick={() => {
                                  setViewingOrder(order);
                                  setViewOpen(true);
                                }}
                              >
                                <Iconify icon="solar:eye-bold" width={18} />
                              </IconButton>
                            </Tooltip>

                            <Tooltip title="Print ZATCA (A4 / 80mm / 57mm)">
                              <IconButton
                                size="small"
                                color="primary"
                                onClick={() => void handlePrintOrder(order)}
                              >
                                <Iconify icon="solar:printer-bold" width={18} />
                              </IconButton>
                            </Tooltip>

                            <Tooltip title="Update Status (Reason Required)">
                              <IconButton
                                size="small"
                                sx={{ color: '#8E33FF' }}
                                onClick={() => handleOpenStatusModal(order)}
                              >
                                <Iconify icon="solar:tuning-2-bold" width={18} />
                              </IconButton>
                            </Tooltip>

                            {isBase && (
                              <Tooltip title="Launch Return / Credit Note (381)">
                                <IconButton
                                  size="small"
                                  color="warning"
                                  onClick={() =>
                                    router.push(`/dashboard/order/returns?orderId=${order.id}`)
                                  }
                                >
                                  <Iconify icon="solar:rewind-back-bold" width={18} />
                                </IconButton>
                              </Tooltip>
                            )}

                            <Tooltip title="Delete Order">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => {
                                  setSelectedOrder(order);
                                  setDeleteOpen(true);
                                }}
                              >
                                <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {orders.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={10} align="center" sx={{ py: 6 }}>
                        <Typography color="text.secondary">
                          No orders match the current filters.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={totalCount}
              page={page}
              onPageChange={(_, newPage) => setPage(newPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[10, 25, 50, 100]}
            />
          </>
        )}
      </Card>

      {/* Order Detail Modal (Document Switcher + Debit Note 383 + Launch Return + Print) */}
      <OrderViewDialog
        open={viewOpen}
        order={viewingOrder}
        onClose={() => {
          setViewOpen(false);
          setViewingOrder(null);
        }}
        onEdit={(id) => router.push(`/dashboard/order/edit/${id}`)}
        onOrderUpdated={() => void loadData()}
        onRequestStatusUpdate={(ord) => handleOpenStatusModal(ord)}
      />

      {/* Status Update Modal (Reason min 3 chars) */}
      <Dialog
        open={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: '14px' } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          Update Status · {statusTarget?.orderNumber}
        </DialogTitle>
        <DialogContent dividers>
          {statusError && (
            <Alert severity="error" sx={{ mb: 1.5 }}>
              {statusError}
            </Alert>
          )}
          <Stack spacing={2} sx={{ mt: 0.5 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Order Status</InputLabel>
              <Select
                label="Order Status"
                value={nextOrderStatus}
                onChange={(e) => setNextOrderStatus(e.target.value)}
              >
                <MenuItem value="Completed">Completed</MenuItem>
                <MenuItem value="Paid">Paid</MenuItem>
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="Cancelled">Cancelled</MenuItem>
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel>Payment Status</InputLabel>
              <Select
                label="Payment Status"
                value={nextPaymentStatus}
                onChange={(e) => setNextPaymentStatus(e.target.value)}
              >
                <MenuItem value="Paid">Paid</MenuItem>
                <MenuItem value="Partial">Partial</MenuItem>
                <MenuItem value="Unpaid">Unpaid</MenuItem>
              </Select>
            </FormControl>

            <TextField
              size="small"
              fullWidth
              required
              multiline
              minRows={2}
              label="Reason for Status Change (min 3 characters)"
              value={statusReason}
              onChange={(e) => setStatusReason(e.target.value)}
              placeholder="Explain why order status is being updated..."
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setStatusModalOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={statusSaving}
            onClick={() => void handleSubmitStatusUpdate()}
            sx={{ bgcolor: '#1877F2', color: '#FFFFFF', '&:hover': { bgcolor: '#0C63D4' } }}
          >
            {statusSaving ? <CircularProgress size={18} color="inherit" /> : 'Save Status'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ZATCA Print Modal */}
      <PrintDocumentModal
        open={printOpen}
        onClose={() => {
          setPrintOpen(false);
          setPrintDoc(null);
        }}
        document={printDoc}
        availableZatcaDocs={printZatcas}
        initialLayout={printLayout}
      />

      {/* Delete Dialog */}
      <OrderDeleteDialog
        open={deleteOpen}
        orderNumber={selectedOrder?.orderNumber}
        onClose={() => {
          setDeleteOpen(false);
          setSelectedOrder(null);
        }}
        onConfirm={handleDelete}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4500}
        onClose={() => setSnackbar((p) => ({ ...p, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar((p) => ({ ...p, open: false }))}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardContent>
  );
}
