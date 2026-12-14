/*
 * Project: Umbrella-POS
 * Order Detail Dialog with ZATCA Document Switcher (388 / 381 / 383),
 * Issue Debit Note (383), Update Status, Launch Return, and PrintDocumentModal
 */
import type {
  PrintLayoutFormat,
  PrintableZatcaDoc,
  PrintableDocument,
} from 'src/components/invoice-print';

import { useNavigate } from 'react-router-dom';
import { useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';

import { fDateTime } from 'src/utils/format-time';
import { toSaudiRiyalsInWords } from 'src/utils/currency-words';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { QrCodeSvg, PrintDocumentModal } from 'src/components/invoice-print';

import {
  formatSar,
  orderService,
  getApiErrorMessage,
  mapZatcaDtoToPrintable,
  mapOrderToPrintableDocument,
} from '../order-service';

import type { Order, ZatcaDocDto, LinkedOrderSummary } from '../order-type';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  order: Order | null;
  onClose: () => void;
  onEdit?: (id: number) => void;
  onOrderUpdated?: () => void;
  onRequestStatusUpdate?: (order: Order) => void;
};

interface SwitcherTabEntry {
  key: string;
  label: string;
  kind: '388' | '381' | '383';
  orderId: number;
  orderNumber: string;
  summary?: LinkedOrderSummary;
}

export function OrderViewDialog({
  open,
  order: orderProp,
  onClose,
  onEdit,
  onOrderUpdated,
  onRequestStatusUpdate,
}: Props) {
  const navigate = useNavigate();

  const [fullOrder, setFullOrder] = useState<Order | null>(orderProp);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [activeTabKey, setActiveTabKey] = useState<string>('primary');

  // Cached child orders & ZATCA docs
  const [childOrdersMap, setChildOrdersMap] = useState<Record<number, Order>>({});
  const [zatcaDocsMap, setZatcaDocsMap] = useState<Record<number, ZatcaDocDto | null>>({});

  // Print Modal
  const [printOpen, setPrintOpen] = useState(false);
  const [printLayout, setPrintLayout] = useState<PrintLayoutFormat>('a4');

  // Issue Debit Note (383) Modal
  const [dnModalOpen, setDnModalOpen] = useState(false);
  const [dnAmount, setDnAmount] = useState('');
  const [dnVatRate, setDnVatRate] = useState('15');
  const [dnReason, setDnReason] = useState('');
  const [dnNotes, setDnNotes] = useState('');
  const [dnSubmitting, setDnSubmitting] = useState(false);
  const [dnError, setDnError] = useState('');

  const loadFullOrderAndZatca = useCallback(async (target: Order) => {
    setLoadingDetail(true);
    try {
      const detailed = await orderService.getOrderById(target.id, target.companyId);
      setFullOrder(detailed);

      const linkedList = [...(detailed.creditNotes || []), ...(detailed.debitNotes || [])];
      const docIds = [detailed.id, ...linkedList.map((l) => l.id)];

      const [primaryZatca, ...linkedZatcas] = await Promise.all([
        orderService.getZatcaDocByOrder(detailed.id, detailed.companyId),
        ...linkedList.map((l) => orderService.getZatcaDocByOrder(l.id, detailed.companyId)),
      ]);

      const nextZatcaMap: Record<number, ZatcaDocDto | null> = {};
      docIds.forEach((docId, idx) => {
        nextZatcaMap[docId] = idx === 0 ? primaryZatca : linkedZatcas[idx - 1] ?? null;
      });
      setZatcaDocsMap(nextZatcaMap);
    } catch {
      setFullOrder(target);
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (open && orderProp) {
      setFullOrder(orderProp);
      setActiveTabKey('primary');
      setChildOrdersMap({});
      void loadFullOrderAndZatca(orderProp);
    }
  }, [open, orderProp, loadFullOrderAndZatca]);

  const order = fullOrder || orderProp;

  const switcherTabs: SwitcherTabEntry[] = useMemo(() => {
    if (!order) return [];
    const primaryCode: '388' | '381' | '383' =
      order.invoiceTypeCode === '381' || order.documentType === 'CreditNote'
        ? '381'
        : order.invoiceTypeCode === '383' || order.documentType === 'DebitNote'
          ? '383'
          : '388';

    const list: SwitcherTabEntry[] = [
      {
        key: 'primary',
        label:
          primaryCode === '381'
            ? `Credit Note (${order.orderNumber})`
            : primaryCode === '383'
              ? `Debit Note (${order.orderNumber})`
              : order.saleRegime === 'B2B'
                ? `B2B Invoice 388 (${order.orderNumber})`
                : `Tax Invoice 388 (${order.orderNumber})`,
        kind: primaryCode,
        orderId: order.id,
        orderNumber: order.orderNumber,
      },
    ];

    (order.creditNotes || []).forEach((cn) => {
      list.push({
        key: `cn-${cn.id}`,
        label: `Credit Note 381 (${cn.orderNumber})`,
        kind: '381',
        orderId: cn.id,
        orderNumber: cn.orderNumber,
        summary: cn,
      });
    });

    (order.debitNotes || []).forEach((dn) => {
      list.push({
        key: `dn-${dn.id}`,
        label: `Debit Note 383 (${dn.orderNumber})`,
        kind: '383',
        orderId: dn.id,
        orderNumber: dn.orderNumber,
        summary: dn,
      });
    });

    return list;
  }, [order]);

  const activeEntry = useMemo(
    () => switcherTabs.find((t) => t.key === activeTabKey) || switcherTabs[0],
    [switcherTabs, activeTabKey]
  );

  // Lazy load full details of a child CN/DN order when its tab is clicked
  useEffect(() => {
    if (!activeEntry || activeEntry.key === 'primary' || !order) return;
    if (childOrdersMap[activeEntry.orderId]) return;

    orderService
      .getOrderById(activeEntry.orderId, order.companyId)
      .then((childOrder) => {
        setChildOrdersMap((prev) => ({ ...prev, [activeEntry.orderId]: childOrder }));
      })
      .catch(() => {
        // Summary data remains available
      });
  }, [activeEntry, childOrdersMap, order]);

  const displayedOrder: Order | null = useMemo(() => {
    if (!order) return null;
    if (!activeEntry || activeEntry.key === 'primary') return order;
    if (childOrdersMap[activeEntry.orderId]) return childOrdersMap[activeEntry.orderId];
    const s = activeEntry.summary!;
    return {
      ...order,
      id: s.id,
      orderNumber: s.orderNumber,
      orderDate: s.orderDate,
      documentType: s.documentType,
      invoiceTypeCode: s.invoiceTypeCode,
      invoiceSubType: s.invoiceSubType,
      totalVatAmount: s.totalVatAmount,
      totalPayable: s.totalPayable,
      paidAmount: s.totalPayable,
      dueAmount: 0,
      totalDiscount: 0,
      totalTax: 0,
      statusReason: s.statusReason,
      zatcaUuid: s.zatcaUuid,
      zatcaIcv: s.zatcaIcv,
      zatcaQrBase64: s.zatcaQrBase64,
      zatcaStatus: s.zatcaStatus,
      parentOrderId: order.id,
      parentOrderNumber: order.orderNumber,
      items: [],
    };
  }, [activeEntry, childOrdersMap, order]);

  const activeZatca = displayedOrder ? (zatcaDocsMap[displayedOrder.id] ?? null) : null;

  const availableZatcaDocs: PrintableZatcaDoc[] = useMemo(() => {
    const docs: PrintableZatcaDoc[] = [];
    Object.values(zatcaDocsMap).forEach((zd) => {
      const mapped = mapZatcaDtoToPrintable(zd);
      if (mapped && !docs.some((d) => d.uuid === mapped.uuid)) {
        docs.push(mapped);
      }
    });
    return docs;
  }, [zatcaDocsMap]);

  const printableDoc: PrintableDocument | null = useMemo(
    () => (displayedOrder ? mapOrderToPrintableDocument(displayedOrder, activeZatca) : null),
    [displayedOrder, activeZatca]
  );

  if (!order || !displayedOrder || !printableDoc) return null;

  const isBaseTaxInvoice =
    order.documentType !== 'CreditNote' &&
    order.documentType !== 'DebitNote' &&
    order.invoiceTypeCode !== '381' &&
    order.invoiceTypeCode !== '383';

  const handleOpenDebitNoteModal = () => {
    setDnAmount('');
    setDnVatRate('15');
    setDnReason('');
    setDnNotes('');
    setDnError('');
    setDnModalOpen(true);
  };

  const handleSubmitDebitNote = async () => {
    const amt = parseFloat(dnAmount);
    const vat = parseFloat(dnVatRate);
    if (!Number.isFinite(amt) || amt <= 0) {
      setDnError('Debit amount must be greater than zero.');
      return;
    }
    if (dnReason.trim().length < 3) {
      setDnError('Reason is required (minimum 3 characters).');
      return;
    }

    setDnSubmitting(true);
    setDnError('');
    try {
      const createdDn = await orderService.issueDebitNote(order.id, {
        companyId: order.companyId,
        debitAmount: amt,
        vatRate: Number.isFinite(vat) && vat >= 0 ? vat : 15,
        reason: dnReason.trim(),
        paymentType: 'Debit Adjustment',
        notes: dnNotes.trim() || undefined,
      });

      setDnModalOpen(false);
      await loadFullOrderAndZatca(order);
      setActiveTabKey(`dn-${createdDn.id}`);
      if (onOrderUpdated) onOrderUpdated();
    } catch (err) {
      setDnError(getApiErrorMessage(err, 'Failed to issue Debit Note (383).'));
    } finally {
      setDnSubmitting(false);
    }
  };

  const qrValue = activeZatca?.qr || displayedOrder.zatcaQrBase64;
  const zatcaUuid = activeZatca?.uuid || displayedOrder.zatcaUuid;
  const zatcaIcv = activeZatca?.icv ?? displayedOrder.zatcaIcv;

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: '16px' } }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1.5,
            bgcolor: '#1C252E',
            color: '#FFFFFF',
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1.25}>
            <Typography variant="h6" fontWeight={800} sx={{ color: '#FFFFFF' }}>
              Document #{displayedOrder.orderNumber}
            </Typography>
            <Chip
              size="small"
              label={
                displayedOrder.invoiceTypeCode === '381' || displayedOrder.documentType === 'CreditNote'
                  ? 'Credit Note (381)'
                  : displayedOrder.invoiceTypeCode === '383' || displayedOrder.documentType === 'DebitNote'
                    ? 'Debit Note (383)'
                    : displayedOrder.saleRegime === 'B2B'
                      ? 'B2B Standard (388)'
                      : 'Retail Simplified (388)'
              }
              color={
                displayedOrder.invoiceTypeCode === '381'
                  ? 'warning'
                  : displayedOrder.invoiceTypeCode === '383'
                    ? 'error'
                    : 'primary'
              }
              sx={{ fontWeight: 700 }}
            />
          </Stack>

          <Stack direction="row" spacing={1} alignItems="center">
            <Label
              color={
                displayedOrder.orderStatus === 'Completed' || displayedOrder.orderStatus === 'Paid'
                  ? 'success'
                  : displayedOrder.orderStatus === 'Cancelled'
                    ? 'error'
                    : 'warning'
              }
            >
              {displayedOrder.orderStatus || 'Completed'}
            </Label>
          </Stack>
        </DialogTitle>

        {/* Document Switcher Tabs (388 / 381 / 383) */}
        {switcherTabs.length > 1 && (
          <Box sx={{ px: 2.5, bgcolor: '#F4F6F8', borderBottom: '1px solid #E5E8EB' }}>
            <Tabs
              value={activeTabKey}
              onChange={(_, v) => setActiveTabKey(v)}
              variant="scrollable"
              scrollButtons="auto"
            >
              {switcherTabs.map((t) => (
                <Tab
                  key={t.key}
                  value={t.key}
                  label={t.label}
                  sx={{ fontWeight: 700, textTransform: 'none', minHeight: 44 }}
                />
              ))}
            </Tabs>
          </Box>
        )}

        <DialogContent dividers sx={{ bgcolor: '#F9FAFB' }}>
          {loadingDetail && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
              <CircularProgress size={24} />
            </Box>
          )}

          {displayedOrder.parentOrderNumber && (
            <Alert severity="info" sx={{ mb: 2, borderRadius: '10px' }}>
              Linked to parent Tax Invoice: <strong>{displayedOrder.parentOrderNumber}</strong>.
              Parent invoice amounts remain unchanged.
            </Alert>
          )}

          {/* Summary Grid */}
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, md: 8 }}>
              <Box
                sx={{
                  p: 2,
                  bgcolor: '#FFFFFF',
                  borderRadius: '12px',
                  border: '1px solid #E5E8EB',
                }}
              >
                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary">
                      Date
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      {fDateTime(displayedOrder.orderDate)}
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary">
                      Customer
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      {displayedOrder.customerName || 'Walk-In Customer'}
                    </Typography>
                    {displayedOrder.customerVatNumber && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        VAT: {displayedOrder.customerVatNumber}
                      </Typography>
                    )}
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary">
                      Payment Mode
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {displayedOrder.paymentType || 'Cash'} ({displayedOrder.paymentStatus || 'Paid'})
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary">
                      Cashier / Regime
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {displayedOrder.createdByName || '-'} · {displayedOrder.saleRegime || 'Retail'}
                    </Typography>
                  </Grid>
                  {(displayedOrder.statusReason || displayedOrder.comment) && (
                    <Grid size={{ xs: 12 }}>
                      <Typography variant="caption" color="text.secondary">
                        Reason / Notes
                      </Typography>
                      <Typography variant="body2">
                        {displayedOrder.statusReason || displayedOrder.comment}
                      </Typography>
                    </Grid>
                  )}
                </Grid>

                <Divider sx={{ my: 1.5 }} />

                <Stack spacing={0.5}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      VAT Total
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      {formatSar((displayedOrder.totalVatAmount || 0) + (displayedOrder.totalTax || 0))}
                    </Typography>
                  </Stack>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="subtitle2" fontWeight={800}>
                      Total Payable
                    </Typography>
                    <Typography variant="subtitle1" fontWeight={800} color="primary.main">
                      {formatSar(displayedOrder.totalPayable || 0)}
                    </Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {displayedOrder.totalPayableInWord ||
                      toSaudiRiyalsInWords(displayedOrder.totalPayable)}
                  </Typography>
                </Stack>
              </Box>
            </Grid>

            {/* ZATCA Verification Box */}
            <Grid size={{ xs: 12, md: 4 }}>
              <Box
                sx={{
                  p: 2,
                  height: '100%',
                  bgcolor: '#FFFFFF',
                  borderRadius: '12px',
                  border: '1px solid #E5E8EB',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                }}
              >
                {qrValue ? (
                  <Box sx={{ p: 1, border: '1px solid #DFE3E8', borderRadius: 1, mb: 1 }}>
                    <QrCodeSvg value={qrValue} size={110} />
                  </Box>
                ) : (
                  <Typography variant="caption" color="text.secondary" sx={{ mb: 1 }}>
                    No ZATCA QR available
                  </Typography>
                )}
                <Typography variant="caption" fontWeight={700} display="block">
                  ICV: {zatcaIcv ?? '-'} · {displayedOrder.zatcaStatus || activeZatca?.reportStatus || 'issued'}
                </Typography>
                {zatcaUuid && (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ fontFamily: 'monospace', fontSize: 10, wordBreak: 'break-all', mt: 0.5 }}
                  >
                    {zatcaUuid}
                  </Typography>
                )}
              </Box>
            </Grid>
          </Grid>

          {/* Line Items */}
          {displayedOrder.items && displayedOrder.items.length > 0 && (
            <Box
              sx={{
                bgcolor: '#FFFFFF',
                borderRadius: '12px',
                border: '1px solid #E5E8EB',
                overflow: 'hidden',
              }}
            >
              <Table size="small">
                <TableHead sx={{ bgcolor: '#F4F6F8' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Item</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      Qty
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      Returned
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      Price
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      VAT
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      Total
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {displayedOrder.items.map((it) => (
                    <TableRow key={it.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {it.productName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {it.productId} · {it.unit || 'PCS'}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">{it.quantity}</TableCell>
                      <TableCell align="right">{it.returnedQuantity ?? 0}</TableCell>
                      <TableCell align="right">{formatSar(it.retailPrice)}</TableCell>
                      <TableCell align="right">
                        {formatSar((it.vatAmount ?? 0) + (it.tax1Amount ?? 0) + (it.tax2Amount ?? 0) + (it.tax3Amount ?? 0))}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {formatSar(it.total)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          )}
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            py: 2,
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1,
          }}
        >
          <Stack direction="row" spacing={1} flexWrap="wrap">
            <Button
              variant="contained"
              startIcon={<Iconify icon="solar:printer-bold" />}
              onClick={() => {
                setPrintLayout(displayedOrder.saleRegime === 'B2B' ? 'a4' : '80mm');
                setPrintOpen(true);
              }}
              sx={{
                bgcolor: '#1877F2',
                color: '#FFFFFF',
                borderRadius: '8px',
                '&:hover': { bgcolor: '#0C63D4' },
              }}
            >
              Print ZATCA (A4 / 80mm / 57mm)
            </Button>

            {isBaseTaxInvoice && (
              <>
                <Button
                  variant="contained"
                  startIcon={<Iconify icon="solar:document-add-bold" />}
                  onClick={handleOpenDebitNoteModal}
                  sx={{
                    bgcolor: '#8E33FF',
                    color: '#FFFFFF',
                    borderRadius: '8px',
                    '&:hover': { bgcolor: '#721AD9' },
                  }}
                >
                  Issue Debit Note (383)
                </Button>

                <Button
                  variant="outlined"
                  color="warning"
                  startIcon={<Iconify icon="solar:rewind-back-bold" />}
                  onClick={() => {
                    onClose();
                    navigate(`/dashboard/order/returns?orderId=${order.id}`);
                  }}
                  sx={{ borderRadius: '8px', fontWeight: 700 }}
                >
                  Launch Return
                </Button>
              </>
            )}

            {onRequestStatusUpdate && (
              <Button
                variant="outlined"
                onClick={() => onRequestStatusUpdate(order)}
                sx={{ borderRadius: '8px', fontWeight: 700 }}
              >
                Update Status
              </Button>
            )}
          </Stack>

          <Stack direction="row" spacing={1}>
            {onEdit && !zatcaUuid && (
              <Button
                variant="outlined"
                onClick={() => {
                  onClose();
                  onEdit(order.id);
                }}
              >
                Edit
              </Button>
            )}
            <Button variant="outlined" color="inherit" onClick={onClose}>
              Close
            </Button>
          </Stack>
        </DialogActions>
      </Dialog>

      {/* Issue Debit Note (383) Modal */}
      <Dialog
        open={dnModalOpen}
        onClose={() => setDnModalOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: '14px' } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          Issue Debit Note (383) · {order.orderNumber}
        </DialogTitle>
        <DialogContent dividers>
          <Alert severity="info" sx={{ mb: 2 }}>
            Creates a separate <strong>{order.orderNumber}-DN</strong> ZATCA 383 document without
            altering the original Tax Invoice.
          </Alert>
          {dnError && (
            <Alert severity="error" sx={{ mb: 1.5 }}>
              {dnError}
            </Alert>
          )}
          <Stack spacing={1.75}>
            <TextField
              size="small"
              fullWidth
              required
              type="number"
              label="Debit Amount (Incl. VAT, SAR)"
              value={dnAmount}
              onChange={(e) => setDnAmount(e.target.value)}
              inputProps={{ min: 0.01, step: '0.01' }}
            />
            <TextField
              size="small"
              fullWidth
              type="number"
              label="VAT Rate (%)"
              value={dnVatRate}
              onChange={(e) => setDnVatRate(e.target.value)}
              inputProps={{ min: 0, max: 100 }}
            />
            <TextField
              size="small"
              fullWidth
              required
              label="Reason (minimum 3 characters)"
              value={dnReason}
              onChange={(e) => setDnReason(e.target.value)}
              placeholder="e.g., Additional freight / price difference"
            />
            <TextField
              size="small"
              fullWidth
              multiline
              minRows={2}
              label="Notes (Optional)"
              value={dnNotes}
              onChange={(e) => setDnNotes(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDnModalOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={dnSubmitting}
            onClick={() => void handleSubmitDebitNote()}
            sx={{ bgcolor: '#8E33FF', color: '#FFFFFF', '&:hover': { bgcolor: '#721AD9' } }}
          >
            {dnSubmitting ? <CircularProgress size={18} color="inherit" /> : 'Issue Debit Note (383)'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ZATCA Print Modal */}
      <PrintDocumentModal
        open={printOpen}
        onClose={() => setPrintOpen(false)}
        document={printableDoc}
        availableZatcaDocs={availableZatcaDocs}
        initialLayout={printLayout}
      />
    </>
  );
}
