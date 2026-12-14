/*
 * Project: Umbrella-POS
 * Invoice-Linked Return Process Modal with Per-Line RestockInventory Toggle & ZATCA Credit Note (381)
 */
import type { PrintableDocument } from 'src/components/invoice-print';

import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Alert from '@mui/material/Alert';
import Switch from '@mui/material/Switch';
import Select from '@mui/material/Select';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import InputLabel from '@mui/material/InputLabel';
import Typography from '@mui/material/Typography';
import FormControl from '@mui/material/FormControl';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import CircularProgress from '@mui/material/CircularProgress';

import { toSaudiRiyalsInWords } from 'src/utils/currency-words';

import { Iconify } from 'src/components/iconify';
import { PrintDocumentModal } from 'src/components/invoice-print';

import { useAuth } from 'src/auth/auth-context';

import {
  formatSar,
  orderService,
  getApiErrorMessage,
  mapReturnBatchToPrintableDocument,
} from '../order-service';

import type { Order } from '../order-type';

// ----------------------------------------------------------------------

interface ItemReturnState {
  orderItemId: number;
  productId: string;
  productName: string;
  purchasedQty: number;
  alreadyReturnedQty: number;
  maxReturnableQty: number;
  returnQty: number;
  unitPrice: number;
  vatRate: number;
  discountRate: number;
  restockInventory: boolean;
  reason: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  order: Order | null;
  onReturnProcessed?: () => void;
}

export function ReturnProcessDialog({ open, onClose, order, onReturnProcessed }: Props) {
  const { companyId } = useAuth();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [itemsState, setItemsState] = useState<ItemReturnState[]>([]);
  const [orderReason, setOrderReason] = useState('Customer Return');
  const [paymentType, setPaymentType] = useState('Cash');

  const [printOpen, setPrintOpen] = useState(false);
  const [printDoc, setPrintDoc] = useState<PrintableDocument | null>(null);

  const loadOrderAndReturns = useCallback(async () => {
    if (!order) return;
    setLoading(true);
    setError('');
    try {
      const [fullOrder, existingReturns] = await Promise.all([
        orderService.getOrderById(order.id, order.companyId ?? companyId).catch(() => order),
        orderService.getReturnsByOrderId(order.id, order.companyId ?? companyId).catch(() => []),
      ]);

      const items: ItemReturnState[] = (fullOrder?.items || order.items || []).map((oi) => {
        const legacyReturned = existingReturns
          .filter((r) => r.productId === oi.productId)
          .reduce((sum, r) => sum + (r.qty || 0), 0);
        const alreadyReturned = Math.max(Number(oi.returnedQuantity ?? 0), legacyReturned);
        const maxReturnable = Math.max(
          0,
          oi.returnableQuantity !== undefined
            ? Number(oi.returnableQuantity)
            : Number(oi.quantity || 0) - alreadyReturned
        );
        const vatRate =
          oi.vatRate && oi.vatRate > 0
            ? oi.vatRate
            : (oi.tax1Rate || 0) + (oi.tax2Rate || 0) + (oi.tax3Rate || 0) || 15;

        return {
          orderItemId: oi.id,
          productId: oi.productId,
          productName: oi.productName,
          purchasedQty: Number(oi.quantity || 0),
          alreadyReturnedQty: alreadyReturned,
          maxReturnableQty: maxReturnable,
          returnQty: 0,
          unitPrice: Number(oi.retailPrice || 0),
          vatRate,
          discountRate: Number(oi.discountRate || 0),
          restockInventory: true,
          reason: '',
        };
      });

      setItemsState(items);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load order return details.'));
    } finally {
      setLoading(false);
    }
  }, [order, companyId]);

  useEffect(() => {
    if (open && order) {
      void loadOrderAndReturns();
    }
  }, [open, order, loadOrderAndReturns]);

  if (!order) return null;

  const totalReturnUnits = itemsState.reduce((sum, it) => sum + it.returnQty, 0);
  const totalRefundValue = itemsState.reduce((sum, it) => {
    if (it.returnQty <= 0) return sum;
    const gross = it.returnQty * it.unitPrice;
    const disc = gross * (it.discountRate / 100);
    const net = Math.max(0, gross - disc);
    const vat = net * (it.vatRate / 100);
    return sum + net + vat;
  }, 0);

  const handleSubmitReturn = async () => {
    const itemsToReturn = itemsState.filter((it) => it.returnQty > 0);
    if (itemsToReturn.length === 0) {
      setError('Select at least 1 unit to return.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const targetCompanyId = order.companyId ?? (companyId ? Number(companyId) : undefined);
      const batchRes = await orderService.processBatchReturn(
        {
          companyId: targetCompanyId,
          orderId: order.id,
          customerId: order.customerId,
          paymentType,
          reason: orderReason.trim() || 'Customer Return',
          items: itemsToReturn.map((it) => ({
            orderItemId: it.orderItemId,
            productId: it.productId,
            qty: it.returnQty,
            restockInventory: it.restockInventory,
            reason: it.reason.trim() || orderReason.trim() || 'Customer Return',
          })),
        },
        targetCompanyId
      );

      setPrintDoc(mapReturnBatchToPrintableDocument(batchRes));
      setPrintOpen(true);
      if (onReturnProcessed) onReturnProcessed();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to process return.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog
        open={open && !printOpen}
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
            bgcolor: '#1C252E',
            color: '#FFFFFF',
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1}>
            <Iconify icon="solar:rewind-back-bold" width={22} sx={{ color: '#FFAB00' }} />
            <Typography variant="h6" fontWeight={800} sx={{ color: '#FFFFFF' }}>
              Process Return &amp; Credit Note (381)
            </Typography>
          </Stack>
          <Typography variant="subtitle2" sx={{ color: '#919EAB' }}>
            Invoice #{order.orderNumber}
          </Typography>
        </DialogTitle>

        <DialogContent dividers>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Card sx={{ p: 2, mb: 2.5, bgcolor: '#F9FAFB', border: '1px solid #E5E8EB' }}>
            <Stack direction="row" justifyContent="space-between" flexWrap="wrap" gap={2}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Customer
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {order.customerName || 'Walk-In Customer'}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Invoice Total
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {formatSar(order.totalPayable)}
                </Typography>
              </Box>
              <FormControl size="small" sx={{ minWidth: 160 }}>
                <InputLabel>Refund Payment</InputLabel>
                <Select
                  label="Refund Payment"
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
            </Stack>
          </Card>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
              <CircularProgress />
            </Box>
          ) : (
            <>
              <Table size="small" sx={{ mb: 2.5, border: '1px solid #E5E8EB' }}>
                <TableHead sx={{ bgcolor: '#F4F6F8' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      Purchased
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      Returnable
                    </TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700, width: 100 }}>
                      Return Qty
                    </TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700 }}>
                      Restock?
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, width: 170 }}>Reason</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {itemsState.map((row) => (
                    <TableRow key={row.orderItemId || row.productId} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>
                          {row.productName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {row.productId} · {formatSar(row.unitPrice)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">{row.purchasedQty}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#00A76F' }}>
                        {row.maxReturnableQty}
                      </TableCell>
                      <TableCell align="center">
                        <TextField
                          type="number"
                          size="small"
                          disabled={row.maxReturnableQty <= 0}
                          value={row.returnQty || ''}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 0;
                            const clamped = Math.min(Math.max(0, val), row.maxReturnableQty);
                            setItemsState((prev) =>
                              prev.map((it) =>
                                it.productId === row.productId ? { ...it, returnQty: clamped } : it
                              )
                            );
                          }}
                          inputProps={{
                            min: 0,
                            max: row.maxReturnableQty,
                            style: { textAlign: 'center', fontWeight: 700 },
                          }}
                          sx={{ width: 80 }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Switch
                          size="small"
                          checked={row.restockInventory}
                          onChange={(e) =>
                            setItemsState((prev) =>
                              prev.map((it) =>
                                it.productId === row.productId
                                  ? { ...it, restockInventory: e.target.checked }
                                  : it
                              )
                            )
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          fullWidth
                          placeholder="Reason..."
                          disabled={row.returnQty <= 0}
                          value={row.reason}
                          onChange={(e) =>
                            setItemsState((prev) =>
                              prev.map((it) =>
                                it.productId === row.productId
                                  ? { ...it, reason: e.target.value }
                                  : it
                              )
                            )
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <TextField
                fullWidth
                size="small"
                label="Return Reason"
                value={orderReason}
                onChange={(e) => setOrderReason(e.target.value)}
                sx={{ mb: 2 }}
              />

              <Box
                sx={{
                  p: 2,
                  borderRadius: '10px',
                  bgcolor: '#FFF7E6',
                  border: '1px solid #FFAB00',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Box>
                  <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#7A4100' }}>
                    Credit Note (381) Total ({totalReturnUnits} units)
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#92400E' }}>
                    {toSaudiRiyalsInWords(totalRefundValue)}
                  </Typography>
                </Box>
                <Typography variant="h5" fontWeight={800} sx={{ color: '#B71D18' }}>
                  {formatSar(totalRefundValue)}
                </Typography>
              </Box>
            </>
          )}
        </DialogContent>

        <Divider />
        <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between' }}>
          <Button onClick={onClose} variant="outlined" color="inherit">
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={submitting || totalReturnUnits <= 0}
            onClick={() => void handleSubmitReturn()}
            sx={{
              bgcolor: '#FF5630',
              color: '#FFFFFF',
              fontWeight: 700,
              borderRadius: '8px',
              '&:hover': { bgcolor: '#B71D18' },
            }}
          >
            {submitting ? <CircularProgress size={18} color="inherit" /> : 'Issue Credit Note (381)'}
          </Button>
        </DialogActions>
      </Dialog>

      <PrintDocumentModal
        open={printOpen}
        onClose={() => {
          setPrintOpen(false);
          onClose();
        }}
        document={printDoc}
        initialLayout="80mm"
      />
    </>
  );
}
