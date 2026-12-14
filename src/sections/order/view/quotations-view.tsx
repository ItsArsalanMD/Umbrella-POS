/*
 * Project: Umbrella-POS
 * Price Quotations View (Non-Fiscal QTE Estimates, Create/Edit, Print A4 via PrintDocumentModal,
 * and Convert to Fiscal Tax Invoice 388)
 */
import type { StockItem } from 'src/sections/stocks/types';
import type { Customer } from 'src/sections/customer/customer-type';
import type {
  PrintLayoutFormat,
  PrintableZatcaDoc,
  PrintableDocument,
} from 'src/components/invoice-print';

import { useMemo, useState, useEffect, useCallback } from 'react';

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
import Divider from '@mui/material/Divider';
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
import Autocomplete from '@mui/material/Autocomplete';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';

import { fDate } from 'src/utils/format-time';
import { toSaudiRiyalsInWords } from 'src/utils/currency-words';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { SearchableAutocomplete } from 'src/components/common';
import { PrintDocumentModal } from 'src/components/invoice-print';

import { useAuth } from 'src/auth/auth-context';

import {
  formatSar,
  orderService,
  BUYER_VAT_REGEX,
  getApiErrorMessage,
  mapZatcaDtoToPrintable,
  mapOrderToPrintableDocument,
  mapQuotationToPrintableDocument,
} from '../order-service';

import type { SaleRegime, QuotationDto } from '../order-type';

// ----------------------------------------------------------------------

const CARD_SX = {
  bgcolor: '#FFFFFF',
  borderRadius: '16px',
  border: '1px solid #E5E8EB',
  boxShadow: '0 1px 3px rgba(28,37,46,0.06), 0 8px 24px rgba(28,37,46,0.04)',
};

interface QuoteEditorLine {
  _key: string;
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  discountRate: number;
  vatRate: number;
}

let _qLineSeq = 1;

export function QuotationsView() {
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

  // List & Filters
  const [quotations, setQuotations] = useState<QuotationDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [regimeFilter, setRegimeFilter] = useState('All');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);

  // Master data for editor
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [stocks, setStocks] = useState<StockItem[]>([]);

  // Create / Edit Quotation Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingQuote, setEditingQuote] = useState<QuotationDto | null>(null);
  const [saleRegime, setSaleRegime] = useState<SaleRegime>('Retail');
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [buyerName, setBuyerName] = useState('');
  const [buyerVatNumber, setBuyerVatNumber] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerAddress, setBuyerAddress] = useState('');
  const [validUntil, setValidUntil] = useState(() =>
    new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState('');
  const [editorLines, setEditorLines] = useState<QuoteEditorLine[]>([]);
  const [savingQuote, setSavingQuote] = useState(false);
  const [editorError, setEditorError] = useState('');

  // Convert to Tax Invoice Modal
  const [convertOpen, setConvertOpen] = useState(false);
  const [convertingQuote, setConvertingQuote] = useState<QuotationDto | null>(null);
  const [convPaymentType, setConvPaymentType] = useState('Cash');
  const [convPaidAmount, setConvPaidAmount] = useState('');
  const [convComment, setConvComment] = useState('');
  const [converting, setConverting] = useState(false);
  const [convertError, setConvertError] = useState('');

  // Print Modal
  const [printOpen, setPrintOpen] = useState(false);
  const [printDoc, setPrintDoc] = useState<PrintableDocument | null>(null);
  const [printZatcas, setPrintZatcas] = useState<PrintableZatcaDoc[]>([]);
  const [printLayout, setPrintLayout] = useState<PrintLayoutFormat>('a4');

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({ open: false, message: '', severity: 'success' });

  const loadQuotations = useCallback(async () => {
    if (!activeCompanyId) {
      setQuotations([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await orderService.getQuotations({
        companyId: activeCompanyId,
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
        ...(regimeFilter !== 'All' ? { saleRegime: regimeFilter } : {}),
        page: page + 1,
        pageSize: rowsPerPage,
      });
      setQuotations(res.items);
      setTotalCount(res.totalCount);
    } catch (err) {
      setSnackbar({
        open: true,
        message: getApiErrorMessage(err, 'Failed to load quotations.'),
        severity: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId, page, regimeFilter, rowsPerPage, search, statusFilter]);

  const loadMasterData = useCallback(async () => {
    if (!activeCompanyId) return;
    const [custs, stks] = await Promise.all([
      orderService.getCustomers(activeCompanyId).catch(() => []),
      orderService.getStocks(activeCompanyId).catch(() => []),
    ]);
    setCustomers(custs);
    setStocks(stks);
  }, [activeCompanyId]);

  useEffect(() => {
    void loadQuotations();
  }, [loadQuotations]);

  useEffect(() => {
    void loadMasterData();
  }, [loadMasterData]);

  // Editor calculations
  const editorTotals = useMemo(() => {
    let subTotal = 0;
    let totalDiscount = 0;
    let totalVat = 0;
    let totalPayable = 0;

    editorLines.forEach((l) => {
      const gross = l.unitPrice * l.quantity;
      const disc = Math.round(gross * ((l.discountRate || 0) / 100) * 100) / 100;
      const net = Math.max(0, gross - disc);
      const vat = Math.round(net * ((l.vatRate || 0) / 100) * 100) / 100;
      subTotal += net;
      totalDiscount += disc;
      totalVat += vat;
      totalPayable += net + vat;
    });

    return {
      subTotal: Math.round(subTotal * 100) / 100,
      totalDiscount: Math.round(totalDiscount * 100) / 100,
      totalVat: Math.round(totalVat * 100) / 100,
      totalPayable: Math.round(totalPayable * 100) / 100,
    };
  }, [editorLines]);

  const openCreateModal = () => {
    setEditingQuote(null);
    setSaleRegime('Retail');
    setCustomerId(null);
    setBuyerName('');
    setBuyerVatNumber('');
    setBuyerPhone('');
    setBuyerEmail('');
    setBuyerAddress('');
    setValidUntil(new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10));
    setNotes('');
    setEditorLines([]);
    setEditorError('');
    setEditorOpen(true);
  };

  const openEditModal = (q: QuotationDto) => {
    setEditingQuote(q);
    setSaleRegime(q.saleRegime === 'B2B' ? 'B2B' : 'Retail');
    setCustomerId(q.customerId ?? null);
    setBuyerName(q.buyerName || '');
    setBuyerVatNumber(q.buyerVatNumber || '');
    setBuyerPhone(q.buyerPhone || '');
    setBuyerEmail(q.buyerEmail || '');
    setBuyerAddress(q.buyerAddress || '');
    setValidUntil(q.validUntil ? q.validUntil.slice(0, 10) : '');
    setNotes(q.notes || '');
    setEditorLines(
      (q.items || []).map((it) => ({
        _key: `ql-${_qLineSeq++}`,
        productId: it.productId,
        productName: it.productName,
        unit: it.unit || 'PCS',
        quantity: Number(it.quantity),
        unitPrice: Number(it.unitPrice),
        discountRate: Number(it.discountRate || 0),
        vatRate: Number(it.vatRate ?? 15),
      }))
    );
    setEditorError('');
    setEditorOpen(true);
  };

  const handleAddStockToQuote = (stock: StockItem | null) => {
    if (!stock) return;
    const prodId = stock.productId || String(stock.id ?? '');
    const isExempt = Boolean((stock as any).isTaxExempt);
    const stockVat = Number((stock as any).vatRate ?? 0);
    const vatRate = isExempt ? 0 : stockVat > 0 ? stockVat : 15;

    setEditorLines((prev) => {
      const idx = prev.findIndex((l) => l.productId.toLowerCase() === prodId.toLowerCase());
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          _key: `ql-${_qLineSeq++}`,
          productId: prodId,
          productName: stock.productName,
          unit: stock.units || 'PCS',
          quantity: 1,
          unitPrice: Number(stock.retailPrice ?? stock.costPrice ?? 0),
          discountRate: Number(stock.discount ?? 0),
          vatRate,
        },
      ];
    });
  };

  const handleSaveQuotation = async () => {
    if (editorLines.length === 0) {
      setEditorError('Add at least one item to the quotation.');
      return;
    }
    if (buyerVatNumber.trim() && !BUYER_VAT_REGEX.test(buyerVatNumber.trim())) {
      setEditorError('Buyer VAT Number must be 15 digits matching ^3\\d{13}3$.');
      return;
    }

    setSavingQuote(true);
    setEditorError('');
    try {
      const payload = {
        companyId: activeCompanyId,
        validUntil: validUntil ? new Date(`${validUntil}T23:59:59Z`).toISOString() : undefined,
        customerId,
        buyerName: buyerName.trim() || undefined,
        buyerVatNumber: buyerVatNumber.trim() || undefined,
        buyerPhone: buyerPhone.trim() || undefined,
        buyerEmail: buyerEmail.trim() || undefined,
        buyerAddress: buyerAddress.trim() || undefined,
        saleRegime,
        notes: notes.trim() || undefined,
        items: editorLines.map((l) => ({
          productId: l.productId,
          productName: l.productName,
          unit: l.unit,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          discountRate: l.discountRate,
          discountAmount: 0,
          vatRate: l.vatRate,
        })),
      };

      if (editingQuote) {
        await orderService.updateQuotation(editingQuote.id, payload, activeCompanyId);
        setSnackbar({
          open: true,
          message: `Quotation ${editingQuote.quotationNumber} updated.`,
          severity: 'success',
        });
      } else {
        const created = await orderService.createQuotation(payload, activeCompanyId);
        setSnackbar({
          open: true,
          message: `Quotation ${created.quotationNumber} created (Non-Fiscal).`,
          severity: 'success',
        });
      }
      setEditorOpen(false);
      await loadQuotations();
    } catch (err) {
      setEditorError(getApiErrorMessage(err, 'Failed to save quotation.'));
    } finally {
      setSavingQuote(false);
    }
  };

  const handlePrintQuotation = (q: QuotationDto) => {
    setPrintZatcas([]);
    setPrintLayout('a4');
    setPrintDoc(mapQuotationToPrintableDocument(q));
    setPrintOpen(true);
  };

  const handleOpenConvertModal = (q: QuotationDto) => {
    setConvertingQuote(q);
    setConvPaymentType('Cash');
    setConvPaidAmount(Number(q.totalPayable || 0).toFixed(2));
    setConvComment(`Converted from Quotation ${q.quotationNumber}`);
    setConvertError('');
    setConvertOpen(true);
  };

  const handleConfirmConvert = async () => {
    if (!convertingQuote) return;
    setConverting(true);
    setConvertError('');
    try {
      const res = await orderService.convertQuotationToOrder(convertingQuote.id, {
        companyId: activeCompanyId,
        paymentType: convPaymentType,
        paidAmount: parseFloat(convPaidAmount) || 0,
        orderStatus: 'Completed',
        comment: convComment.trim() || undefined,
      });

      setConvertOpen(false);
      setSnackbar({
        open: true,
        message: `Converted ${res.quotationNumber} -> Tax Invoice ${res.orderNumber}!`,
        severity: 'success',
      });

      const zatca = await orderService.getZatcaDocByOrder(res.convertedOrderId, activeCompanyId);
      const mappedZ = mapZatcaDtoToPrintable(zatca);
      setPrintZatcas(mappedZ ? [mappedZ] : []);
      setPrintLayout(res.order?.saleRegime === 'B2B' ? 'a4' : '80mm');
      setPrintDoc(mapOrderToPrintableDocument(res.order, zatca));
      setPrintOpen(true);

      await loadQuotations();
    } catch (err) {
      setConvertError(getApiErrorMessage(err, 'Failed to convert quotation to Tax Invoice.'));
    } finally {
      setConverting(false);
    }
  };

  const handleDeleteQuotation = async (q: QuotationDto) => {
    try {
      await orderService.deleteQuotation(q.id, activeCompanyId);
      setSnackbar({
        open: true,
        message: `Quotation ${q.quotationNumber} deleted.`,
        severity: 'info',
      });
      await loadQuotations();
    } catch (err) {
      setSnackbar({
        open: true,
        message: getApiErrorMessage(err, 'Failed to delete quotation.'),
        severity: 'error',
      });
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
        mb={2.5}
      >
        <Box>
          <Stack direction="row" alignItems="center" spacing={1}>
            <Typography variant="h4" fontWeight={800} sx={{ color: '#1C252E' }}>
              Price Quotations
            </Typography>
            <Chip
              size="small"
              label="Non-Fiscal Estimate · No ZATCA QR / No Stock Deduction"
              sx={{ bgcolor: '#E6F8F0', color: '#007867', fontWeight: 700 }}
            />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Create formal A4 price estimates (QTE) and convert approved quotes to ZATCA Tax Invoices (388)
          </Typography>
        </Box>

        <Button
          variant="contained"
          onClick={openCreateModal}
          startIcon={<Iconify icon="solar:add-circle-bold" />}
          sx={{
            borderRadius: '8px',
            bgcolor: '#1877F2',
            color: '#FFFFFF',
            fontWeight: 700,
            '&:hover': { bgcolor: '#0C63D4' },
          }}
        >
          New Quotation
        </Button>
      </Stack>

      {/* Filters & Table */}
      <Card sx={{ ...CARD_SX, overflow: 'hidden' }}>
        <Box sx={{ p: 2.25, borderBottom: '1px solid #E5E8EB' }}>
          <Grid container spacing={1.5} alignItems="center">
            {isSuperAdmin && (
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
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
            <Grid size={{ xs: 12, sm: 6, md: isSuperAdmin ? 4 : 5 }}>
              <TextField
                fullWidth
                size="small"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder="Search Quotation #, Buyer Name, Phone, VAT..."
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 3, md: 2.5 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select
                  label="Status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(0);
                  }}
                >
                  <MenuItem value="All">All Statuses</MenuItem>
                  <MenuItem value="Draft">Draft</MenuItem>
                  <MenuItem value="Sent">Sent</MenuItem>
                  <MenuItem value="Accepted">Accepted</MenuItem>
                  <MenuItem value="Expired">Expired</MenuItem>
                  <MenuItem value="Converted">Converted</MenuItem>
                  <MenuItem value="Cancelled">Cancelled</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 6, sm: 3, md: 2.5 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Regime</InputLabel>
                <Select
                  label="Regime"
                  value={regimeFilter}
                  onChange={(e) => {
                    setRegimeFilter(e.target.value);
                    setPage(0);
                  }}
                >
                  <MenuItem value="All">All Regimes</MenuItem>
                  <MenuItem value="Retail">Retail</MenuItem>
                  <MenuItem value="B2B">Corporate B2B</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </Box>

        {loading ? (
          <Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F4F6F8' }}>
                  <TableRow sx={{ height: 42 }}>
                    <TableCell sx={{ fontWeight: 700, color: '#637381' }}>Quotation #</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#637381' }}>Date</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#637381' }}>Valid Until</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#637381' }}>Buyer</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#637381' }}>Regime</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: '#637381' }}>
                      VAT (15%)
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: '#637381' }}>
                      Est. Total (SAR)
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, color: '#637381' }}>Status</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: '#637381', minWidth: 190 }}>
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {quotations.map((q) => {
                    const isConverted = q.status === 'Converted';
                    const isCancelled = q.status === 'Cancelled';

                    return (
                      <TableRow key={q.id} hover sx={{ height: 48 }}>
                        <TableCell sx={{ fontWeight: 800, color: '#1877F2' }}>
                          {q.quotationNumber}
                        </TableCell>
                        <TableCell>{fDate(q.quotationDate)}</TableCell>
                        <TableCell>{q.validUntil ? fDate(q.validUntil) : '-'}</TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {q.buyerName || 'Walk-In Customer'}
                          </Typography>
                          {q.buyerVatNumber && (
                            <Typography variant="caption" color="text.secondary">
                              VAT: {q.buyerVatNumber}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={q.saleRegime}
                            color={q.saleRegime === 'B2B' ? 'primary' : 'default'}
                            sx={{ fontWeight: 700, fontSize: 11 }}
                          />
                        </TableCell>
                        <TableCell align="right">{formatSar(q.totalVatAmount)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800 }}>
                          {formatSar(q.totalPayable)}
                        </TableCell>
                        <TableCell>
                          <Label
                            color={
                              isConverted
                                ? 'success'
                                : isCancelled || q.status === 'Expired'
                                  ? 'error'
                                  : 'warning'
                            }
                          >
                            {q.status}
                          </Label>
                        </TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                            <Tooltip title="Print A4 Quotation (Non-Fiscal)">
                              <IconButton
                                size="small"
                                color="primary"
                                onClick={() => handlePrintQuotation(q)}
                              >
                                <Iconify icon="solar:printer-bold" width={18} />
                              </IconButton>
                            </Tooltip>

                            {!isConverted && !isCancelled && (
                              <Tooltip title="Convert to ZATCA Tax Invoice (388)">
                                <IconButton
                                  size="small"
                                  sx={{ color: '#00A76F' }}
                                  onClick={() => handleOpenConvertModal(q)}
                                >
                                  <Iconify icon="solar:transfer-horizontal-bold" width={18} />
                                </IconButton>
                              </Tooltip>
                            )}

                            {!isConverted && (
                              <Tooltip title="Edit Quotation">
                                <IconButton
                                  size="small"
                                  color="info"
                                  onClick={() => openEditModal(q)}
                                >
                                  <Iconify icon="solar:pen-bold" width={18} />
                                </IconButton>
                              </Tooltip>
                            )}

                            {!isConverted && (
                              <Tooltip title="Delete Quotation">
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={() => void handleDeleteQuotation(q)}
                                >
                                  <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {quotations.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                        <Typography color="text.secondary">
                          No price quotations found. Click &quot;New Quotation&quot; to create one.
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
              rowsPerPageOptions={[10, 20, 50]}
            />
          </>
        )}
      </Card>

      {/* Create / Edit Quotation Modal */}
      <Dialog
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: '16px' } }}
      >
        <DialogTitle sx={{ fontWeight: 800, bgcolor: '#1C252E', color: '#FFFFFF' }}>
          {editingQuote
            ? `Edit Quotation ${editingQuote.quotationNumber}`
            : 'Create Price Quotation (Non-Fiscal)'}
        </DialogTitle>
        <DialogContent dividers>
          <Alert severity="info" sx={{ mb: 2 }}>
            Non-fiscal price estimate: zero payment settlement, zero stock deduction, zero GL posting,
            and zero ZATCA QR/ICV until converted to a Tax Invoice.
          </Alert>

          {editorError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {editorError}
            </Alert>
          )}

          <Grid container spacing={1.5} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Sale Regime</InputLabel>
                <Select
                  label="Sale Regime"
                  value={saleRegime}
                  onChange={(e) => setSaleRegime(e.target.value as SaleRegime)}
                >
                  <MenuItem value="Retail">Retail</MenuItem>
                  <MenuItem value="B2B">Corporate B2B</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Autocomplete
                size="small"
                options={customers}
                value={customers.find((c) => c.customerId === customerId) || null}
                onChange={(_, c) => {
                  setCustomerId(c?.customerId ?? null);
                  if (c) {
                    setBuyerName(c.name || '');
                    setBuyerPhone(c.phone || '');
                    setBuyerEmail(c.emailAddress || '');
                    setBuyerAddress(c.address || '');
                    const vat = (c as any).vatNumber || c.gstin || '';
                    setBuyerVatNumber(vat);
                    if (BUYER_VAT_REGEX.test(vat)) setSaleRegime('B2B');
                  }
                }}
                getOptionLabel={(c) => `${c.name}${c.phone ? ` (${c.phone})` : ''}`}
                renderInput={(params) => <TextField {...params} label="Customer (Optional)" />}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="Valid Until"
                InputLabelProps={{ shrink: true }}
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="Buyer Name"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="Buyer VAT (15 digits: 3...3)"
                value={buyerVatNumber}
                onChange={(e) => setBuyerVatNumber(e.target.value)}
                error={Boolean(
                  buyerVatNumber.trim() && !BUYER_VAT_REGEX.test(buyerVatNumber.trim())
                )}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="Buyer Phone"
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
              />
            </Grid>
          </Grid>

          {/* Add Product */}
          <Box sx={{ mb: 2 }}>
            <Autocomplete
              size="small"
              options={stocks}
              value={null}
              onChange={(_, val) => handleAddStockToQuote(val)}
              getOptionLabel={(s) =>
                `${s.productName} (${s.productId}) — ${formatSar(s.retailPrice)}`
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Add Product to Quotation"
                  placeholder="Search product by name, code, or barcode..."
                />
              )}
            />
          </Box>

          <Table size="small" sx={{ mb: 2, border: '1px solid #E5E8EB' }}>
            <TableHead sx={{ bgcolor: '#F4F6F8' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Item</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, width: 90 }}>
                  Qty
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, width: 110 }}>
                  Unit Price
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, width: 80 }}>
                  Disc%
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, width: 80 }}>
                  VAT%
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, width: 110 }}>
                  Total
                </TableCell>
                <TableCell sx={{ width: 42 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {editorLines.map((l) => {
                const gross = l.unitPrice * l.quantity;
                const disc = gross * ((l.discountRate || 0) / 100);
                const net = Math.max(0, gross - disc);
                const total = net + net * ((l.vatRate || 0) / 100);
                return (
                  <TableRow key={l._key}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>
                        {l.productName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {l.productId} · {l.unit}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <TextField
                        size="small"
                        type="number"
                        value={l.quantity}
                        onChange={(e) => {
                          const v = Math.max(0.01, parseFloat(e.target.value) || 1);
                          setEditorLines((prev) =>
                            prev.map((x) => (x._key === l._key ? { ...x, quantity: v } : x))
                          );
                        }}
                        inputProps={{ min: 0.01, style: { textAlign: 'right' } }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <TextField
                        size="small"
                        type="number"
                        value={l.unitPrice}
                        onChange={(e) => {
                          const v = Math.max(0, parseFloat(e.target.value) || 0);
                          setEditorLines((prev) =>
                            prev.map((x) => (x._key === l._key ? { ...x, unitPrice: v } : x))
                          );
                        }}
                        inputProps={{ min: 0, step: '0.01', style: { textAlign: 'right' } }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <TextField
                        size="small"
                        type="number"
                        value={l.discountRate}
                        onChange={(e) => {
                          const v = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                          setEditorLines((prev) =>
                            prev.map((x) => (x._key === l._key ? { ...x, discountRate: v } : x))
                          );
                        }}
                        inputProps={{ min: 0, max: 100, style: { textAlign: 'right' } }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <TextField
                        size="small"
                        type="number"
                        value={l.vatRate}
                        onChange={(e) => {
                          const v = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                          setEditorLines((prev) =>
                            prev.map((x) => (x._key === l._key ? { ...x, vatRate: v } : x))
                          );
                        }}
                        inputProps={{ min: 0, max: 100, style: { textAlign: 'right' } }}
                      />
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      {formatSar(total)}
                    </TableCell>
                    <TableCell>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() =>
                          setEditorLines((prev) => prev.filter((x) => x._key !== l._key))
                        }
                      >
                        <Iconify icon="solar:trash-bin-trash-bold" width={16} />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}
              {editorLines.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
                    <Typography variant="body2" color="text.secondary">
                      Select products above to build the quotation.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                size="small"
                multiline
                minRows={2}
                label="Notes / Terms"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: '10px',
                  bgcolor: '#F9FAFB',
                  border: '1px solid #E5E8EB',
                }}
              >
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">
                    Subtotal (Excl. VAT)
                  </Typography>
                  <Typography variant="body2" fontWeight={700}>
                    {formatSar(editorTotals.subTotal)}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">
                    VAT (15%)
                  </Typography>
                  <Typography variant="body2" fontWeight={700}>
                    {formatSar(editorTotals.totalVat)}
                  </Typography>
                </Stack>
                <Divider sx={{ my: 0.75 }} />
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="subtitle2" fontWeight={800}>
                    Estimated Total
                  </Typography>
                  <Typography variant="h6" fontWeight={800} color="primary.main">
                    {formatSar(editorTotals.totalPayable)}
                  </Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  {toSaudiRiyalsInWords(editorTotals.totalPayable)}
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setEditorOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={savingQuote}
            onClick={() => void handleSaveQuotation()}
            sx={{ bgcolor: '#1877F2', color: '#FFFFFF', '&:hover': { bgcolor: '#0C63D4' } }}
          >
            {savingQuote ? (
              <CircularProgress size={18} color="inherit" />
            ) : editingQuote ? (
              'Update Quotation'
            ) : (
              'Save Quotation'
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Convert Quotation to Tax Invoice (388) Modal */}
      <Dialog
        open={convertOpen}
        onClose={() => setConvertOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: '14px' } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          Convert {convertingQuote?.quotationNumber} to Tax Invoice (388)
        </DialogTitle>
        <DialogContent dividers>
          <Alert severity="warning" sx={{ mb: 2 }}>
            Converting creates a fiscal ZATCA Tax Invoice (388), deducts stock, and posts GL
            journals. Total: <strong>{formatSar(convertingQuote?.totalPayable ?? 0)}</strong>
          </Alert>
          {convertError && (
            <Alert severity="error" sx={{ mb: 1.5 }}>
              {convertError}
            </Alert>
          )}
          <Stack spacing={1.75}>
            <FormControl fullWidth size="small">
              <InputLabel>Payment Method</InputLabel>
              <Select
                label="Payment Method"
                value={convPaymentType}
                onChange={(e) => setConvPaymentType(e.target.value)}
              >
                <MenuItem value="Cash">Cash</MenuItem>
                <MenuItem value="Card">Card</MenuItem>
                <MenuItem value="Mada">Mada</MenuItem>
                <MenuItem value="STC Pay">STC Pay</MenuItem>
                <MenuItem value="Bank Transfer">Bank Transfer</MenuItem>
                <MenuItem value="Credit">Credit</MenuItem>
              </Select>
            </FormControl>

            <TextField
              size="small"
              fullWidth
              type="number"
              label="Paid Amount (SAR)"
              value={convPaidAmount}
              onChange={(e) => setConvPaidAmount(e.target.value)}
            />

            <TextField
              size="small"
              fullWidth
              label="Comment / Reference"
              value={convComment}
              onChange={(e) => setConvComment(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConvertOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={converting}
            onClick={() => void handleConfirmConvert()}
            sx={{ bgcolor: '#00A76F', color: '#FFFFFF', '&:hover': { bgcolor: '#007867' } }}
          >
            {converting ? (
              <CircularProgress size={18} color="inherit" />
            ) : (
              'Convert & Issue Tax Invoice'
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Print Quotation / Converted Tax Invoice Modal */}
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
