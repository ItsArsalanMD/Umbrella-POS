/*
 * Project: Umbrella-POS
 * Barcode-First Return Items & Restocking POS Screen (Walk-In & Invoice-Linked Returns,
 * Per-Line RestockInventory Toggle, ZATCA Credit Note 381 Issuance & Return History)
 */
import type { PrintableDocument } from 'src/components/invoice-print';

import { useSearchParams } from 'react-router-dom';
import { useRef, useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Alert from '@mui/material/Alert';
import Switch from '@mui/material/Switch';
import Select from '@mui/material/Select';
import Button from '@mui/material/Button';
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
import InputAdornment from '@mui/material/InputAdornment';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';

import { fDateTime } from 'src/utils/format-time';
import { usePosShortcuts } from 'src/utils/shortcuts';
import { toSaudiRiyalsInWords } from 'src/utils/currency-words';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { SearchableAutocomplete } from 'src/components/common';
import { PrintDocumentModal } from 'src/components/invoice-print';

import { useAuth } from 'src/auth/auth-context';

import {
  formatSar,
  orderService,
  getApiErrorMessage,
  mapReturnBatchToPrintableDocument,
  mapReturnItemsToPrintableDocument,
} from '../order-service';

import type { Order, ReturnItemDto, PosBootstrapDto } from '../order-type';

// ----------------------------------------------------------------------

const CARD_SX = {
  bgcolor: '#FFFFFF',
  borderRadius: '16px',
  border: '1px solid #E5E8EB',
  boxShadow: '0 1px 3px rgba(28,37,46,0.06), 0 8px 24px rgba(28,37,46,0.04)',
};

interface ReturnCartLine {
  _key: string;
  orderItemId?: number;
  productId: string;
  barcode?: string;
  productName: string;
  unit: string;
  unitPrice: number;
  vatRate: number;
  discountRate: number;
  returnQty: number;
  maxReturnableQty?: number; // Defined only when invoice-linked
  restockInventory: boolean;
  reason: string;
}

let _retLineSeq = 1;

export function ReturnsListView() {
  const [searchParams] = useSearchParams();
  const initialOrderIdParam = searchParams.get('orderId');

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

  // Bootstrap (WalkInCustomerId & DefaultVatRate)
  const [bootstrap, setBootstrap] = useState<PosBootstrapDto | null>(null);

  // Return Mode: 'walkin' | 'invoice'
  const [returnMode, setReturnMode] = useState<'walkin' | 'invoice'>(
    initialOrderIdParam ? 'invoice' : 'walkin'
  );
  const [invoiceQuery, setInvoiceQuery] = useState(initialOrderIdParam || '');
  const [linkedOrder, setLinkedOrder] = useState<Order | null>(null);
  const [loadingInvoice, setLoadingInvoice] = useState(false);

  // Barcode scan input (F2)
  const barcodeInputRef = useRef<HTMLInputElement | null>(null);
  const [barcodeText, setBarcodeText] = useState('');
  const [scanLoading, setScanLoading] = useState(false);
  const [scanFeedback, setScanFeedback] = useState<{
    message: string;
    severity: 'success' | 'error' | 'info';
  } | null>(null);

  // Return Cart State
  const [returnLines, setReturnLines] = useState<ReturnCartLine[]>([]);
  const [paymentType, setPaymentType] = useState('Cash');
  const [generalReason, setGeneralReason] = useState('Customer Return');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Credit Note Banner & Print Modal
  const [lastCreditNote, setLastCreditNote] = useState<{
    number: string;
    total: number;
    icv?: number | null;
  } | null>(null);
  const [printOpen, setPrintOpen] = useState(false);
  const [printDoc, setPrintDoc] = useState<PrintableDocument | null>(null);

  // Return History Table
  const [returnsHistory, setReturnsHistory] = useState<ReturnItemDto[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning' | 'info';
  }>({ open: false, message: '', severity: 'success' });

  const notify = useCallback(
    (message: string, severity: 'success' | 'error' | 'warning' | 'info' = 'success') => {
      setSnackbar({ open: true, message, severity });
    },
    []
  );

  const defaultVatRate =
    bootstrap?.defaultVatRate && bootstrap.defaultVatRate > 0 ? bootstrap.defaultVatRate : 15;
  const currency = bootstrap?.currency || 'SAR';

  // F2 Shortcut to focus scan input
  usePosShortcuts({
    focusBarcode: () => {
      barcodeInputRef.current?.focus();
      barcodeInputRef.current?.select();
    },
    escape: () => {
      if (printOpen) setPrintOpen(false);
    },
  });

  const loadBootstrapAndHistory = useCallback(async () => {
    if (!activeCompanyId) return;
    setLoadingHistory(true);
    try {
      const [boot, hist] = await Promise.all([
        orderService.getPosBootstrap(activeCompanyId).catch(() => null),
        orderService.getReturns(activeCompanyId).catch(() => []),
      ]);
      if (boot) setBootstrap(boot);
      setReturnsHistory(hist);
    } finally {
      setLoadingHistory(false);
    }
  }, [activeCompanyId]);

  useEffect(() => {
    void loadBootstrapAndHistory();
  }, [loadBootstrapAndHistory]);

  // Load invoice by ID or OrderNumber
  const handleLoadInvoice = useCallback(
    async (queryInput?: string) => {
      const q = (queryInput ?? invoiceQuery).trim();
      if (!q || !activeCompanyId) return;

      setLoadingInvoice(true);
      setScanFeedback(null);
      try {
        let targetOrder: Order | null = null;
        if (/^\d+$/.test(q)) {
          targetOrder = await orderService
            .getOrderById(Number(q), activeCompanyId)
            .catch(() => null);
        }
        if (!targetOrder) {
          const searchRes = await orderService.getOrdersPaged({
            companyId: activeCompanyId,
            search: q,
            page: 1,
            pageSize: 5,
          });
          const match =
            searchRes.items.find((o) => o.orderNumber.toLowerCase() === q.toLowerCase()) ||
            searchRes.items[0];
          if (match) {
            targetOrder = await orderService.getOrderById(match.id, activeCompanyId);
          }
        }

        if (!targetOrder) {
          setScanFeedback({
            message: `Invoice "${q}" not found for this company.`,
            severity: 'error',
          });
          return;
        }

        if (
          targetOrder.documentType === 'CreditNote' ||
          targetOrder.invoiceTypeCode === '381'
        ) {
          setScanFeedback({
            message: `${targetOrder.orderNumber} is already a Credit Note (381). Load the original Tax Invoice (388).`,
            severity: 'error',
          });
          return;
        }

        setReturnMode('invoice');
        setLinkedOrder(targetOrder);

        const mappedLines: ReturnCartLine[] = (targetOrder.items || [])
          .filter((oi) => {
            const ret =
              oi.returnableQuantity !== undefined
                ? Number(oi.returnableQuantity)
                : Math.max(0, Number(oi.quantity) - Number(oi.returnedQuantity ?? 0));
            return ret > 0;
          })
          .map((oi) => {
            const maxRet =
              oi.returnableQuantity !== undefined
                ? Number(oi.returnableQuantity)
                : Math.max(0, Number(oi.quantity) - Number(oi.returnedQuantity ?? 0));
            const vatRate =
              oi.vatRate && oi.vatRate > 0
                ? oi.vatRate
                : (oi.tax1Rate || 0) + (oi.tax2Rate || 0) + (oi.tax3Rate || 0) || defaultVatRate;
            return {
              _key: `ret-${_retLineSeq++}`,
              orderItemId: oi.id,
              productId: oi.productId,
              productName: oi.productName,
              unit: oi.unit || 'PCS',
              unitPrice: Number(oi.retailPrice || 0),
              vatRate,
              discountRate: Number(oi.discountRate || 0),
              returnQty: maxRet,
              maxReturnableQty: maxRet,
              restockInventory: true,
              reason: '',
            };
          });

        setReturnLines(mappedLines);
        setScanFeedback({
          message:
            mappedLines.length > 0
              ? `Loaded ${mappedLines.length} returnable line(s) from ${targetOrder.orderNumber}.`
              : `All items on ${targetOrder.orderNumber} have already been returned.`,
          severity: mappedLines.length > 0 ? 'success' : 'info',
        });
      } catch (err) {
        setScanFeedback({
          message: getApiErrorMessage(err, 'Failed to load invoice.'),
          severity: 'error',
        });
      } finally {
        setLoadingInvoice(false);
        setTimeout(() => barcodeInputRef.current?.focus(), 50);
      }
    },
    [activeCompanyId, defaultVatRate, invoiceQuery]
  );

  // Auto-load if navigated from Orders with ?orderId=...
  useEffect(() => {
    if (initialOrderIdParam && activeCompanyId) {
      void handleLoadInvoice(initialOrderIdParam);
    }
  }, [initialOrderIdParam, activeCompanyId, handleLoadInvoice]);

  // Barcode scan handler (F2 -> Enter)
  const handleBarcodeReturnScan = async () => {
    const code = barcodeText.trim();
    if (!code) return;

    setScanLoading(true);
    try {
      const stock = await orderService.lookupStockByCode(code, activeCompanyId);
      const prodId = stock.productId || code;

      if (returnMode === 'invoice' && linkedOrder) {
        // Match on loaded invoice lines or cart
        const existingIdx = returnLines.findIndex(
          (l) => l.productId.toLowerCase() === prodId.toLowerCase()
        );
        if (existingIdx >= 0) {
          const line = returnLines[existingIdx];
          const maxQty = line.maxReturnableQty ?? Infinity;
          if (line.returnQty + 1 > maxQty) {
            setScanFeedback({
              message: `Max returnable quantity (${maxQty}) reached for "${line.productName}".`,
              severity: 'error',
            });
          } else {
            setReturnLines((prev) =>
              prev.map((it, idx) =>
                idx === existingIdx ? { ...it, returnQty: it.returnQty + 1 } : it
              )
            );
            setScanFeedback({
              message: `Incremented "${line.productName}" return qty to ${line.returnQty + 1}.`,
              severity: 'success',
            });
          }
        } else {
          // Check if item exists on linkedOrder with remaining returnable qty
          const orderLine = (linkedOrder.items || []).find(
            (oi) => oi.productId.toLowerCase() === prodId.toLowerCase()
          );
          if (!orderLine) {
            setScanFeedback({
              message: `Product "${stock.productName}" is not on Invoice ${linkedOrder.orderNumber}.`,
              severity: 'error',
            });
          } else {
            const maxRet =
              orderLine.returnableQuantity !== undefined
                ? Number(orderLine.returnableQuantity)
                : Math.max(0, Number(orderLine.quantity) - Number(orderLine.returnedQuantity ?? 0));
            if (maxRet <= 0) {
              setScanFeedback({
                message: `"${orderLine.productName}" has 0 returnable units left on this invoice.`,
                severity: 'error',
              });
            } else {
              const vatRate =
                orderLine.vatRate && orderLine.vatRate > 0 ? orderLine.vatRate : defaultVatRate;
              setReturnLines((prev) => [
                ...prev,
                {
                  _key: `ret-${_retLineSeq++}`,
                  orderItemId: orderLine.id,
                  productId: orderLine.productId,
                  barcode: (stock as any).barcode || code,
                  productName: orderLine.productName,
                  unit: orderLine.unit || stock.units || 'PCS',
                  unitPrice: Number(orderLine.retailPrice),
                  vatRate,
                  discountRate: Number(orderLine.discountRate || 0),
                  returnQty: 1,
                  maxReturnableQty: maxRet,
                  restockInventory: true,
                  reason: '',
                },
              ]);
              setScanFeedback({
                message: `Added "${orderLine.productName}" from ${linkedOrder.orderNumber}.`,
                severity: 'success',
              });
            }
          }
        }
      } else {
        // Walk-In Return mode
        const existingIdx = returnLines.findIndex(
          (l) => l.productId.toLowerCase() === prodId.toLowerCase()
        );
        if (existingIdx >= 0) {
          setReturnLines((prev) =>
            prev.map((it, idx) =>
              idx === existingIdx ? { ...it, returnQty: it.returnQty + 1 } : it
            )
          );
          setScanFeedback({
            message: `Incremented "${stock.productName}" return qty.`,
            severity: 'success',
          });
        } else {
          const isExempt = Boolean((stock as any).isTaxExempt);
          const stockVat = Number((stock as any).vatRate ?? 0);
          const vatRate = isExempt ? 0 : stockVat > 0 ? stockVat : defaultVatRate;
          setReturnLines((prev) => [
            ...prev,
            {
              _key: `ret-${_retLineSeq++}`,
              productId: prodId,
              barcode: (stock as any).barcode || code,
              productName: stock.productName,
              unit: stock.units || 'PCS',
              unitPrice: Number(stock.retailPrice ?? stock.costPrice ?? 0),
              vatRate,
              discountRate: 0,
              returnQty: 1,
              restockInventory: true,
              reason: '',
            },
          ]);
          setScanFeedback({
            message: `Scanned "${stock.productName}" into Walk-In Return cart.`,
            severity: 'success',
          });
        }
      }
      setBarcodeText('');
    } catch (err) {
      setScanFeedback({
        message: getApiErrorMessage(err, `Product / barcode "${code}" not found.`),
        severity: 'error',
      });
    } finally {
      setScanLoading(false);
      setTimeout(() => barcodeInputRef.current?.focus(), 40);
    }
  };

  // Totals
  const summary = useMemo(() => {
    let subTotal = 0;
    let totalVat = 0;
    let totalRefund = 0;
    let restockUnits = 0;
    let totalUnits = 0;

    returnLines.forEach((l) => {
      if (l.returnQty <= 0) return;
      const gross = l.unitPrice * l.returnQty;
      const disc = gross * ((l.discountRate || 0) / 100);
      const net = Math.max(0, gross - disc);
      const vat = Math.round(net * ((l.vatRate || 0) / 100) * 100) / 100;
      subTotal += net;
      totalVat += vat;
      totalRefund += net + vat;
      totalUnits += l.returnQty;
      if (l.restockInventory) restockUnits += l.returnQty;
    });

    return {
      subTotal: Math.round(subTotal * 100) / 100,
      totalVat: Math.round(totalVat * 100) / 100,
      totalRefund: Math.round(totalRefund * 100) / 100,
      restockUnits,
      totalUnits,
    };
  }, [returnLines]);

  const handleSubmitReturn = async () => {
    const validLines = returnLines.filter((l) => l.returnQty > 0);
    if (validLines.length === 0) {
      notify('Scan or add at least one item with quantity > 0.', 'warning');
      return;
    }

    if (returnMode === 'walkin' && !bootstrap?.walkInCustomerId) {
      notify('Walk-In Customer profile not resolved from POS bootstrap yet.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const batch = await orderService.processBatchReturn(
        {
          companyId: activeCompanyId,
          orderId: returnMode === 'invoice' && linkedOrder ? linkedOrder.id : null,
          customerId:
            returnMode === 'invoice' && linkedOrder
              ? linkedOrder.customerId
              : bootstrap?.walkInCustomerId ?? null,
          paymentType,
          reason: generalReason.trim() || 'Customer Return',
          note: notes.trim() || undefined,
          items: validLines.map((l) => ({
            orderItemId: l.orderItemId,
            productId: l.productId,
            qty: l.returnQty,
            restockInventory: l.restockInventory,
            unitPrice: l.unitPrice,
            vatRate: l.vatRate,
            reason: l.reason.trim() || generalReason.trim() || 'Customer Return',
          })),
        },
        activeCompanyId
      );

      setLastCreditNote({
        number: batch.creditNoteNumber,
        total: batch.totalRefund,
        icv: batch.zatcaIcv,
      });

      setPrintDoc(mapReturnBatchToPrintableDocument(batch));
      setPrintOpen(true);

      setReturnLines([]);
      setLinkedOrder(null);
      setInvoiceQuery('');
      notify(`Credit Note ${batch.creditNoteNumber} issued!`, 'success');
      await loadBootstrapAndHistory();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to process return.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Filtered History
  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return returnsHistory;
    return returnsHistory.filter(
      (r) =>
        r.productName?.toLowerCase().includes(q) ||
        r.productId?.toLowerCase().includes(q) ||
        r.creditNoteNumber?.toLowerCase().includes(q) ||
        r.custName?.toLowerCase().includes(q) ||
        String(r.orderId).includes(q)
    );
  }, [historySearch, returnsHistory]);

  const paginatedHistory = filteredHistory.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  return (
    <DashboardContent maxWidth="xl" sx={{ pb: 5 }}>
      {/* Page Header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
        gap={2}
        mb={2.5}
      >
        <Box>
          <Typography variant="h4" fontWeight={800} sx={{ color: '#1C252E' }}>
            Return Items &amp; Restocking (Credit Note 381)
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Barcode-first Walk-In &amp; Invoice-Linked returns · Per-line Restock toggle · ZATCA 381
          </Typography>
        </Box>

        {isSuperAdmin && (
          <Box sx={{ minWidth: 220 }}>
            <SearchableAutocomplete
              size="small"
              label="Company"
              options={companiesList}
              value={selectedCompanyId}
              onChange={(val) => setSelectedCompanyId(String(val || ''))}
              getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId ?? comp.id})`}
              getOptionValue={(comp) => String(comp.companyId ?? comp.id)}
            />
          </Box>
        )}
      </Stack>

      {lastCreditNote && (
        <Alert severity="success" onClose={() => setLastCreditNote(null)} sx={{ mb: 2.5 }}>
          Issued ZATCA Credit Note <strong>{lastCreditNote.number}</strong> for{' '}
          <strong>{formatSar(lastCreditNote.total, currency)}</strong>
          {lastCreditNote.icv ? ` (ICV #${lastCreditNote.icv})` : ''}.
        </Alert>
      )}

      {/* Barcode-First Return POS Workspace */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card sx={{ ...CARD_SX, p: 2.5 }}>
            {/* Mode Switcher + Invoice Loader */}
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1.5}
              alignItems={{ xs: 'stretch', md: 'center' }}
              justifyContent="space-between"
              mb={2}
            >
              <Box
                sx={{
                  display: 'inline-grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 0.5,
                  p: 0.5,
                  borderRadius: '10px',
                  bgcolor: '#F4F6F8',
                  border: '1px solid #E5E8EB',
                }}
              >
                <Button
                  size="small"
                  onClick={() => {
                    setReturnMode('walkin');
                    setLinkedOrder(null);
                    setReturnLines([]);
                  }}
                  sx={{
                    borderRadius: '6px',
                    px: 2,
                    fontWeight: 700,
                    bgcolor: returnMode === 'walkin' ? '#1877F2' : 'transparent',
                    color: returnMode === 'walkin' ? '#FFFFFF' : '#637381',
                    '&:hover': {
                      bgcolor: returnMode === 'walkin' ? '#0C63D4' : '#E5E8EB',
                    },
                  }}
                >
                  Walk-In Return
                </Button>
                <Button
                  size="small"
                  onClick={() => {
                    if (returnMode !== 'invoice') {
                      setReturnMode('invoice');
                      setLinkedOrder(null);
                      setReturnLines([]);
                    }
                  }}
                  sx={{
                    borderRadius: '6px',
                    px: 2,
                    fontWeight: 700,
                    bgcolor: returnMode === 'invoice' ? '#1C252E' : 'transparent',
                    color: returnMode === 'invoice' ? '#FFFFFF' : '#637381',
                    '&:hover': {
                      bgcolor: returnMode === 'invoice' ? '#2D3A47' : '#E5E8EB',
                    },
                  }}
                >
                  Invoice-Linked Return
                </Button>
              </Box>

              {returnMode === 'invoice' && (
                <Stack direction="row" spacing={1} sx={{ flex: 1, maxWidth: 420 }}>
                  <TextField
                    size="small"
                    fullWidth
                    value={invoiceQuery}
                    onChange={(e) => setInvoiceQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleLoadInvoice();
                      }
                    }}
                    placeholder="Order ID or Invoice # (e.g. ORD-2026...)"
                  />
                  <Button
                    variant="contained"
                    disabled={loadingInvoice || !invoiceQuery.trim()}
                    onClick={() => void handleLoadInvoice()}
                    sx={{
                      bgcolor: '#1C252E',
                      color: '#FFFFFF',
                      borderRadius: '8px',
                      whiteSpace: 'nowrap',
                      '&:hover': { bgcolor: '#2D3A47' },
                    }}
                  >
                    {loadingInvoice ? <CircularProgress size={18} color="inherit" /> : 'Load Invoice'}
                  </Button>
                </Stack>
              )}
            </Stack>

            {linkedOrder && returnMode === 'invoice' && (
              <Alert severity="info" sx={{ mb: 2, borderRadius: '8px' }}>
                Linked to Tax Invoice <strong>{linkedOrder.orderNumber}</strong> · Customer:{' '}
                <strong>{linkedOrder.customerName}</strong> · Original Total:{' '}
                <strong>{formatSar(linkedOrder.totalPayable, currency)}</strong>
              </Alert>
            )}

            {/* Barcode Scan Input (F2) */}
            <Stack direction="row" spacing={1.25} mb={2}>
              <TextField
                inputRef={barcodeInputRef}
                fullWidth
                size="small"
                value={barcodeText}
                onChange={(e) => setBarcodeText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleBarcodeReturnScan();
                  }
                }}
                placeholder={
                  returnMode === 'invoice'
                    ? 'Scan barcode to select/increment item from loaded invoice (F2)...'
                    : 'Scan barcode or product code for Walk-In Return and press Enter (F2)...'
                }
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Iconify icon="solar:scanner-bold-duotone" width={22} sx={{ color: '#FF5630' }} />
                    </InputAdornment>
                  ),
                }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px', height: 42 } }}
              />
              <Button
                variant="contained"
                disabled={scanLoading || !barcodeText.trim()}
                onClick={() => void handleBarcodeReturnScan()}
                sx={{
                  minWidth: 120,
                  height: 42,
                  borderRadius: '8px',
                  bgcolor: '#1877F2',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  '&:hover': { bgcolor: '#0C63D4' },
                }}
              >
                {scanLoading ? <CircularProgress size={18} color="inherit" /> : 'Scan Add'}
              </Button>
            </Stack>

            {scanFeedback && (
              <Alert
                severity={scanFeedback.severity}
                onClose={() => setScanFeedback(null)}
                sx={{ mb: 2 }}
              >
                {scanFeedback.message}
              </Alert>
            )}

            {/* Return Lines Table */}
            <TableContainer sx={{ border: '1px solid #E5E8EB', borderRadius: '10px' }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F4F6F8' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
                    {returnMode === 'invoice' && (
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        Max
                      </TableCell>
                    )}
                    <TableCell align="center" sx={{ fontWeight: 700, width: 115 }}>
                      Return Qty
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      Unit Price
                    </TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700 }}>
                      Restock
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Line Reason</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      Refund
                    </TableCell>
                    <TableCell align="center" sx={{ width: 44 }} />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {returnLines.map((line) => {
                    const gross = line.unitPrice * line.returnQty;
                    const disc = gross * ((line.discountRate || 0) / 100);
                    const net = Math.max(0, gross - disc);
                    const vat = net * ((line.vatRate || 0) / 100);
                    const total = net + vat;

                    return (
                      <TableRow key={line._key} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={700}>
                            {line.productName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {line.productId} · {line.unit} · VAT {line.vatRate}%
                          </Typography>
                        </TableCell>
                        {returnMode === 'invoice' && (
                          <TableCell align="right" sx={{ fontWeight: 700, color: '#00A76F' }}>
                            {line.maxReturnableQty ?? '-'}
                          </TableCell>
                        )}
                        <TableCell align="center">
                          <TextField
                            type="number"
                            size="small"
                            value={line.returnQty}
                            onChange={(e) => {
                              const raw = parseFloat(e.target.value) || 0;
                              const max = line.maxReturnableQty ?? Infinity;
                              const clamped = Math.min(Math.max(0, raw), max);
                              setReturnLines((prev) =>
                                prev.map((it) =>
                                  it._key === line._key ? { ...it, returnQty: clamped } : it
                                )
                              );
                            }}
                            inputProps={{
                              min: 0,
                              max: line.maxReturnableQty,
                              step: 'any',
                              style: { textAlign: 'center', fontWeight: 700, width: 64 },
                            }}
                          />
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                          {formatSar(line.unitPrice, currency)}
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip
                            title={
                              line.restockInventory
                                ? 'Restock into inventory (+qty)'
                                : 'Damaged / Write-off (do not restock)'
                            }
                          >
                            <Switch
                              size="small"
                              color="success"
                              checked={line.restockInventory}
                              onChange={(e) =>
                                setReturnLines((prev) =>
                                  prev.map((it) =>
                                    it._key === line._key
                                      ? { ...it, restockInventory: e.target.checked }
                                      : it
                                  )
                                )
                              }
                            />
                          </Tooltip>
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            fullWidth
                            placeholder="Reason..."
                            value={line.reason}
                            onChange={(e) =>
                              setReturnLines((prev) =>
                                prev.map((it) =>
                                  it._key === line._key ? { ...it, reason: e.target.value } : it
                                )
                              )
                            }
                          />
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, color: '#B71D18' }}>
                          {formatSar(total, currency)}
                        </TableCell>
                        <TableCell align="center">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() =>
                              setReturnLines((prev) => prev.filter((it) => it._key !== line._key))
                            }
                          >
                            <Iconify icon="solar:trash-bin-trash-bold" width={17} />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {returnLines.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={returnMode === 'invoice' ? 8 : 7} align="center" sx={{ py: 5 }}>
                        <Typography variant="body2" color="text.secondary">
                          {returnMode === 'invoice'
                            ? 'Enter an Order # / ID above and click Load Invoice, or scan a barcode.'
                            : 'Scan a barcode (F2) to add Walk-In return items.'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>

        {/* Right Summary Panel */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card sx={{ ...CARD_SX, p: 2.5 }}>
            <Typography variant="h6" fontWeight={800} sx={{ mb: 2 }}>
              Credit Note (381) Settlement
            </Typography>

            <Stack spacing={1.75} sx={{ mb: 2 }}>
              <Box
                sx={{
                  p: 1.25,
                  borderRadius: '8px',
                  bgcolor: '#F9FAFB',
                  border: '1px solid #E5E8EB',
                }}
              >
                <Typography variant="caption" color="text.secondary" display="block">
                  Customer Account
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {returnMode === 'invoice' && linkedOrder
                    ? linkedOrder.customerName
                    : bootstrap?.walkInCustomerName || 'Walk-In Customer'}
                </Typography>
              </Box>

              <FormControl fullWidth size="small">
                <InputLabel>Refund Payment Mode</InputLabel>
                <Select
                  label="Refund Payment Mode"
                  value={paymentType}
                  onChange={(e) => setPaymentType(e.target.value)}
                >
                  <MenuItem value="Cash">Cash</MenuItem>
                  <MenuItem value="Card">Card</MenuItem>
                  <MenuItem value="Mada">Mada</MenuItem>
                  <MenuItem value="Bank Transfer">Bank Transfer</MenuItem>
                  <MenuItem value="Credit">Credit</MenuItem>
                </Select>
              </FormControl>

              <TextField
                size="small"
                fullWidth
                label="Return Reason"
                value={generalReason}
                onChange={(e) => setGeneralReason(e.target.value)}
              />

              <TextField
                size="small"
                fullWidth
                multiline
                minRows={2}
                label="Notes (Optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Stack>

            <Divider sx={{ my: 1.5 }} />

            <Stack spacing={0.75} sx={{ mb: 2 }}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  Subtotal (Excl. VAT)
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {formatSar(summary.subTotal, currency)}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  VAT Refund
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {formatSar(summary.totalVat, currency)}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  Units Restocking
                </Typography>
                <Typography variant="body2" fontWeight={700} sx={{ color: '#00A76F' }}>
                  {summary.restockUnits} / {summary.totalUnits} units
                </Typography>
              </Stack>

              <Box
                sx={{
                  mt: 0.75,
                  p: 1.5,
                  borderRadius: '10px',
                  bgcolor: '#FFEFEA',
                  border: '1px solid #FF5630',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#B71D18' }}>
                  Total Refund
                </Typography>
                <Typography variant="h5" fontWeight={800} sx={{ color: '#B71D18' }}>
                  {formatSar(summary.totalRefund, currency)}
                </Typography>
              </Box>

              <Typography variant="caption" color="text.secondary">
                {toSaudiRiyalsInWords(summary.totalRefund)}
              </Typography>
            </Stack>

            <Button
              fullWidth
              size="large"
              variant="contained"
              disabled={submitting || summary.totalUnits <= 0}
              onClick={() => void handleSubmitReturn()}
              startIcon={
                submitting ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <Iconify icon="solar:check-read-bold" />
                )
              }
              sx={{
                height: 44,
                borderRadius: '8px',
                bgcolor: '#FF5630',
                color: '#FFFFFF',
                fontWeight: 800,
                '&:hover': { bgcolor: '#B71D18' },
              }}
            >
              Process Return &amp; Issue Credit Note (381)
            </Button>
          </Card>
        </Grid>
      </Grid>

      {/* Return History Table */}
      <Card sx={{ ...CARD_SX, overflow: 'hidden' }}>
        <Box
          sx={{
            p: 2.25,
            borderBottom: '1px solid #E5E8EB',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 2,
          }}
        >
          <Box>
            <Typography variant="h6" fontWeight={800}>
              Return History &amp; Credit Notes ({returnsHistory.length})
            </Typography>
          </Box>
          <TextField
            size="small"
            value={historySearch}
            onChange={(e) => {
              setHistorySearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search Credit Note #, Product, Customer..."
            sx={{ width: 320 }}
          />
        </Box>

        {loadingHistory ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Scrollbar>
              <TableContainer sx={{ minWidth: 850 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#F4F6F8' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Credit Note #</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Customer</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        Qty
                      </TableCell>
                      <TableCell align="center" sx={{ fontWeight: 700 }}>
                        Restocked
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                        Refund ({currency})
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>ZATCA</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        Print
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedHistory.map((row) => (
                      <TableRow key={row.returnId} hover>
                        <TableCell sx={{ fontWeight: 800, color: '#B71D18' }}>
                          {row.creditNoteNumber || `CN-${row.returnId}`}
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption">
                            {row.returnDate ? fDateTime(row.returnDate) : '-'}
                          </Typography>
                        </TableCell>
                        <TableCell>{row.custName || 'Walk-In Customer'}</TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {row.productName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {row.productId} · {row.reason || row.note || '-'}
                          </Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                          {row.qty} {row.unit || 'PCS'}
                        </TableCell>
                        <TableCell align="center">
                          <Chip
                            size="small"
                            label={row.restockInventory ? 'Restocked' : 'Write-off'}
                            color={row.restockInventory ? 'success' : 'default'}
                            sx={{ fontWeight: 700, fontSize: 11 }}
                          />
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, color: '#B71D18' }}>
                          {formatSar(row.total, currency)}
                        </TableCell>
                        <TableCell>
                          {row.zatcaIcv ? (
                            <Chip
                              size="small"
                              label={`ICV #${row.zatcaIcv}`}
                              sx={{ bgcolor: '#E6F8F0', color: '#007867', fontWeight: 700, fontSize: 11 }}
                            />
                          ) : (
                            '-'
                          )}
                        </TableCell>
                        <TableCell align="right">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => {
                              // Group all lines sharing the same creditNoteNumber when printing
                              const sameCn = row.creditNoteNumber
                                ? returnsHistory.filter(
                                    (r) => r.creditNoteNumber === row.creditNoteNumber
                                  )
                                : [row];
                              setPrintDoc(mapReturnItemsToPrintableDocument(sameCn));
                              setPrintOpen(true);
                            }}
                          >
                            <Iconify icon="solar:printer-bold" width={18} />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                    {paginatedHistory.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={9} align="center" sx={{ py: 5 }}>
                          <Typography color="text.secondary">
                            No sales return records found.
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
              count={filteredHistory.length}
              page={page}
              onPageChange={(_, newPage) => setPage(newPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[10, 25, 50]}
            />
          </>
        )}
      </Card>

      <PrintDocumentModal
        open={printOpen}
        onClose={() => {
          setPrintOpen(false);
          setPrintDoc(null);
        }}
        document={printDoc}
        initialLayout="80mm"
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
