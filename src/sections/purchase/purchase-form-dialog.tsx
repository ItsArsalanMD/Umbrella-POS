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
import type { SupplierItem } from 'src/sections/supplier/supplier-types';

import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { parseDateString, formatDateString } from 'src/utils/date-format-helper';

import {
  purchaseService,
  type PurchaseRecord,
  type PurchasePayload,
  type PurchaseRecordItem,
} from 'src/services/purchase-service';

import { Iconify } from 'src/components/iconify';

interface PurchaseFormDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: PurchasePayload) => Promise<void>;
  currentPurchase?: PurchaseRecord | null;
}

export function PurchaseFormDialog({
  open,
  onClose,
  onSubmit,
  currentPurchase,
}: PurchaseFormDialogProps) {
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [poNumber, setPoNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [supplierId, setSupplierId] = useState<number | string>('');
  const [paymentType, setPaymentType] = useState('Cash');
  const [discount, setDiscount] = useState<number>(0);
  const [shippingFee, setShippingFee] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [purchaseStatus, setPurchaseStatus] = useState('Completed');
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [comment, setComment] = useState('');
  const [items, setItems] = useState<
    (PurchaseRecordItem & { vatRate?: number })[]
  >([{ productId: '', productName: '', quantity: 1, purchasePrice: 0, taxRate: 0, vatRate: 15 }]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      purchaseService
        .getSuppliers()
        .then((list) => {
          setSuppliers(list);
          if (!currentPurchase && list.length > 0) {
            setSupplierId(list[0].supplierId);
          }
        })
        .catch(() => setSuppliers([]));
    }
  }, [open, currentPurchase]);

  useEffect(() => {
    if (currentPurchase) {
      setPoNumber(currentPurchase.poNumber || currentPurchase.purchaseNumber || '');
      setPurchaseDate(
        currentPurchase.purchaseDate
          ? currentPurchase.purchaseDate.split('T')[0]
          : new Date().toISOString().split('T')[0]
      );
      setSupplierId(currentPurchase.supplierId || '');
      setPaymentType(currentPurchase.paymentType || 'Cash');
      setDiscount(currentPurchase.totalDiscount || 0);
      setShippingFee(currentPurchase.shippingFee || 0);
      setPaidAmount(currentPurchase.paidAmount || 0);
      setPurchaseStatus(currentPurchase.purchaseStatus || 'Completed');
      setPaymentStatus(currentPurchase.paymentStatus || 'Paid');
      setComment(currentPurchase.comment || '');
      setItems(currentPurchase.items || []);
    } else {
      setPoNumber(`PUR-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`);
      setPurchaseDate(new Date().toISOString().split('T')[0]);
      setPaymentType('Cash');
      setDiscount(0);
      setShippingFee(0);
      setPaidAmount(0);
      setPurchaseStatus('Completed');
      setPaymentStatus('Paid');
      setComment('');
      setItems([
        { productId: '', productName: '', quantity: 1, purchasePrice: 0, taxRate: 0, vatRate: 15 },
      ]);
    }
  }, [currentPurchase]);

  const handleAddItem = () => {
    setItems([
      ...items,
      {
        productId: '',
        productName: '',
        quantity: 1,
        purchasePrice: 0,
        taxRate: 0,
        vatRate: 15,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const payload: PurchasePayload & { taxType?: string } = {
        paymentType,
        supplierId: Number(supplierId),
        purchaseDate,
        taxType: 'VAT',
        paidAmount: Number(paidAmount) || 0,
        totalDiscount: Number(discount) || 0,
        shippingFee: Number(shippingFee) || 0,
        purchaseStatus,
        paymentStatus,
        comment,
        items,
      };
      await onSubmit(payload);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{currentPurchase ? 'Edit Purchase' : 'Add New Purchase'}</DialogTitle>

      <DialogContent dividers>
        <Grid container spacing={2} sx={{ pt: 1 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="PO Number"
              fullWidth
              size="small"
              value={poNumber}
              onChange={(e) => setPoNumber(e.target.value)}
              required
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <DatePicker
              label="Purchase Date"
              value={parseDateString(purchaseDate)}
              onChange={(newValue) => setPurchaseDate(formatDateString(newValue))}
              slotProps={{
                textField: {
                  fullWidth: true,
                  size: 'small',
                  required: true,
                },
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              select
              label="Supplier"
              fullWidth
              size="small"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
            >
              {suppliers.map((s) => (
                <MenuItem key={s.supplierId} value={s.supplierId}>
                  {s.companyName || s.name}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              select
              label="Purchase Status"
              fullWidth
              size="small"
              value={purchaseStatus}
              onChange={(e) => setPurchaseStatus(e.target.value)}
            >
              <MenuItem value="Pending">Pending</MenuItem>
              <MenuItem value="Completed">Completed</MenuItem>
              <MenuItem value="Received">Received</MenuItem>
              <MenuItem value="Cancelled">Cancelled</MenuItem>
            </TextField>
          </Grid>
        </Grid>

        <Box
          sx={{
            mt: 3,
            mb: 1,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Typography variant="subtitle1" fontWeight="bold">
            Purchase Items
          </Typography>
          <Button
            size="small"
            variant="outlined"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={handleAddItem}
          >
            Add Item
          </Button>
        </Box>

        {items.map((item, idx) => (
          <Grid container spacing={1.5} key={idx} alignItems="center" sx={{ mb: 1 }}>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                size="small"
                fullWidth
                label="Product ID"
                value={item.productId}
                onChange={(e) => handleItemChange(idx, 'productId', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                size="small"
                fullWidth
                label="Product Name"
                value={item.productName}
                onChange={(e) => handleItemChange(idx, 'productName', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 4, sm: 2 }}>
              <TextField
                size="small"
                fullWidth
                type="number"
                label="Qty"
                value={item.quantity}
                onChange={(e) => handleItemChange(idx, 'quantity', Number(e.target.value))}
              />
            </Grid>
            <Grid size={{ xs: 5, sm: 2 }}>
              <TextField
                size="small"
                fullWidth
                type="number"
                label="Price (SAR)"
                value={item.purchasePrice}
                onChange={(e) => handleItemChange(idx, 'purchasePrice', Number(e.target.value))}
              />
            </Grid>
            <Grid size={{ xs: 3, sm: 1 }}>
              <TextField
                size="small"
                fullWidth
                type="number"
                label="VAT %"
                value={item.vatRate ?? item.taxRate ?? 15}
                onChange={(e) => handleItemChange(idx, 'vatRate', Number(e.target.value))}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 1 }} textAlign="right">
              <IconButton color="error" size="small" onClick={() => handleRemoveItem(idx)}>
                <Iconify icon="solar:trash-bin-trash-bold" />
              </IconButton>
            </Grid>
          </Grid>
        ))}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button onClick={handleSubmit} variant="contained" disabled={submitting}>
          {submitting ? 'Saving...' : 'Save Purchase'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
