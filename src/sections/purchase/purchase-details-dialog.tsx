/*
 * Project: Umbrella-POS
 * Company: Umbrella Intelligence Private Limited
 * Copyright (c) 2026 Umbrella Intelligence Private Limited
 * All Rights Reserved.
 *
 * Unauthorized copying, distribution, or modification of this file
 * is strictly prohibited.
 *
 * Developed by: Umbrella Intelligence Private Limited
 * Date: 2026-04-15
 */
import type { PurchaseRecord } from 'src/services/purchase-service';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';

function formatSar(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return 'SAR 0.00';
  return `SAR ${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

interface PurchaseDetailsDialogProps {
  open: boolean;
  onClose: () => void;
  purchase: (PurchaseRecord & { taxType?: string }) | null;
}

export function PurchaseDetailsDialog({ open, onClose, purchase }: PurchaseDetailsDialogProps) {
  if (!purchase) return null;

  const poDisplay = purchase.poNumber || purchase.purchaseNumber || `PUR-${purchase.id}`;
  const purStatus = purchase.purchaseStatus || 'Completed';
  const payStatus = purchase.paymentStatus || 'Paid';
  const taxLabel = purchase.taxType === 'GST' ? 'GST' : 'VAT';
  const grandTotal = Number(
    purchase.totalPayable ?? purchase.grandTotal ?? purchase.totalAmount ?? 0
  );

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle
        sx={{ pb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
      >
        <Box>
          <Typography variant="h6">Purchase Information</Typography>
          <Typography variant="caption" color="text.secondary">
            PO NO: {poDisplay}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Chip label={purStatus} color="success" size="small" />
          <Chip label={payStatus} variant="outlined" color="success" size="small" />
        </Stack>
      </DialogTitle>

      <DialogContent dividers>
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="subtitle2" color="text.secondary">
              Supplier
            </Typography>
            <Typography variant="body1" fontWeight="600">
              {purchase.supplierName || `Supplier #${purchase.supplierId}`}
            </Typography>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="subtitle2" color="text.secondary">
              PO Number
            </Typography>
            <Typography variant="body1" fontWeight="600">
              {poDisplay}
            </Typography>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="subtitle2" color="text.secondary">
              Purchase Date
            </Typography>
            <Typography variant="body1">
              {purchase.purchaseDate
                ? purchase.purchaseDate.split('T')[0]
                : purchase.createdOn
                  ? purchase.createdOn.split('T')[0]
                  : '—'}
            </Typography>
          </Grid>

          {purchase.paymentType && (
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="subtitle2" color="text.secondary">
                Payment Type
              </Typography>
              <Typography variant="body1">{purchase.paymentType}</Typography>
            </Grid>
          )}
        </Grid>

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle1" sx={{ mb: 1.5, fontWeight: 'bold' }}>
          Purchased Items
        </Typography>

        <TableContainer component={Paper} variant="outlined" sx={{ mb: 3 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Product Name</TableCell>
                <TableCell align="center">Quantity</TableCell>
                <TableCell align="right">Price (SAR)</TableCell>
                <TableCell align="center">{taxLabel} %</TableCell>
                <TableCell align="right">Total (SAR)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {purchase.items && purchase.items.length > 0 ? (
                purchase.items.map((item: any, idx) => {
                  const itemPrice = item.purchasePrice ?? item.unitPrice ?? 0;
                  const rate = taxLabel === 'VAT' ? (item.vatRate ?? item.taxRate ?? 0) : (item.taxRate ?? 0);
                  const lineSub = item.quantity * itemPrice;
                  const lineTax = (lineSub * rate) / 100;
                  const lineTotal = item.total ?? lineSub + lineTax;
                  return (
                    <TableRow key={idx}>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {item.productName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          ID: {item.productId}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">{item.quantity}</TableCell>
                      <TableCell align="right">{formatSar(itemPrice)}</TableCell>
                      <TableCell align="center">{rate}%</TableCell>
                      <TableCell align="right">{formatSar(lineTotal)}</TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={5} align="center">
                    No detailed item records.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Box sx={{ ml: 'auto', maxWidth: 300 }}>
          <Stack spacing={1}>
            {purchase.totalDiscount !== undefined && purchase.totalDiscount > 0 && (
              <Box display="flex" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">
                  Discount:
                </Typography>
                <Typography variant="body2" color="error.main">
                  -{formatSar(Number(purchase.totalDiscount))}
                </Typography>
              </Box>
            )}

            <Box display="flex" justifyContent="space-between">
              <Typography variant="subtitle1" fontWeight="bold">
                Grand Total:
              </Typography>
              <Typography variant="subtitle1" fontWeight="bold" color="primary.main">
                {formatSar(grandTotal)}
              </Typography>
            </Box>
          </Stack>
        </Box>

        {purchase.comment && (
          <Box sx={{ mt: 2, p: 1.5, bgcolor: 'background.neutral', borderRadius: 1 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              Notes:
            </Typography>
            <Typography variant="body2">{purchase.comment}</Typography>
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} variant="outlined" color="inherit">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
