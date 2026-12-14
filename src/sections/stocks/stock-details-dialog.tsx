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
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Dialog from '@mui/material/Dialog';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';

import { getAppImageUrl } from 'src/services/uploadService';

import { Label } from 'src/components/label';

import { formatSar } from './stock-service';

import type { StockItem } from './types';

interface StockDetailsDialogProps {
  open: boolean;
  onClose: () => void;
  stock: StockItem | null;
  categoryName?: string;
  supplierName?: string;
}

export function StockDetailsDialog({
  open,
  onClose,
  stock,
  categoryName,
  supplierName,
}: StockDetailsDialogProps) {
  if (!stock) return null;

  const reorderThreshold = Number(stock.reorderLevel ?? 5);
  const isLowStock = stock.quantity > 0 && stock.quantity <= reorderThreshold;
  const isOutOfStock = stock.quantity <= 0;
  const imageUrl = getAppImageUrl(stock.imageUrl);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        <Typography variant="h5">{stock.productName}</Typography>
        <Typography variant="caption" color="text.secondary">
          Product ID: {stock.productId}
          {stock.barcode ? ` · Barcode: ${stock.barcode}` : ''}
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Grid container spacing={2}>
          {imageUrl && (
            <Grid size={{ xs: 12 }} display="flex" justifyContent="center">
              <Box
                component="img"
                src={imageUrl}
                alt={stock.productName}
                sx={{
                  maxHeight: 180,
                  maxWidth: '100%',
                  objectFit: 'contain',
                  borderRadius: 1.5,
                  border: '1px solid',
                  borderColor: 'divider',
                  p: 1,
                  bgcolor: 'background.neutral',
                }}
              />
            </Grid>
          )}

          <Grid size={{ xs: 12 }}>
            <Typography variant="subtitle2" color="text.secondary">
              Description
            </Typography>
            <Typography variant="body2">
              {stock.description || 'No description provided.'}
            </Typography>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Divider />
          </Grid>

          <Grid size={{ xs: 6, sm: 4 }}>
            <Typography variant="caption" color="text.secondary">
              Category
            </Typography>
            <Typography variant="body2" fontWeight="medium">
              {categoryName || stock.category?.categoryName || stock.categoryId || '-'}
            </Typography>
          </Grid>

          <Grid size={{ xs: 6, sm: 4 }}>
            <Typography variant="caption" color="text.secondary">
              Supplier
            </Typography>
            <Typography variant="body2" fontWeight="medium">
              {supplierName || stock.supplier?.name || stock.supplierName || '-'}
            </Typography>
          </Grid>

          <Grid size={{ xs: 6, sm: 4 }}>
            <Typography variant="caption" color="text.secondary">
              Status
            </Typography>
            <Box sx={{ mt: 0.5 }}>
              <Label color={isOutOfStock ? 'error' : isLowStock ? 'warning' : 'success'}>
                {isOutOfStock ? 'Out of Stock' : isLowStock ? 'Low Stock' : 'In Stock'}
              </Label>
            </Box>
          </Grid>

          <Grid size={{ xs: 6, sm: 4 }}>
            <Typography variant="caption" color="text.secondary">
              Quantity (Min: {reorderThreshold})
            </Typography>
            <Typography variant="body2" fontWeight="bold">
              {stock.quantity} {stock.units}
            </Typography>
          </Grid>

          <Grid size={{ xs: 6, sm: 4 }}>
            <Typography variant="caption" color="text.secondary">
              Cost Price
            </Typography>
            <Typography variant="body2" fontWeight="medium">
              {formatSar(stock.costPrice)}
            </Typography>
          </Grid>

          <Grid size={{ xs: 6, sm: 4 }}>
            <Typography variant="caption" color="text.secondary">
              Standard Cost
            </Typography>
            <Typography variant="body2" fontWeight="medium">
              {formatSar(stock.standardCost ?? stock.costPrice)}
            </Typography>
          </Grid>

          <Grid size={{ xs: 6, sm: 4 }}>
            <Typography variant="caption" color="text.secondary">
              Retail Price
            </Typography>
            <Typography variant="body2" fontWeight="bold" color="primary.main">
              {formatSar(stock.retailPrice)}
            </Typography>
          </Grid>

          <Grid size={{ xs: 6, sm: 4 }}>
            <Typography variant="caption" color="text.secondary">
              Discount
            </Typography>
            <Typography variant="body2">{stock.discount}%</Typography>
          </Grid>

          <Grid size={{ xs: 6, sm: 4 }}>
            <Typography variant="caption" color="text.secondary">
              Tax / VAT
            </Typography>
            <Typography variant="body2">
              {stock.isTaxExempt
                ? 'Tax Exempt (0%)'
                : `${stock.taxType || 'VAT'} ${stock.vatRate ?? stock.tax ?? 15}%`}
            </Typography>
          </Grid>

          <Grid size={{ xs: 6, sm: 4 }}>
            <Typography variant="caption" color="text.secondary">
              Location
            </Typography>
            <Typography variant="body2">
              Rack: {stock.rackNo || '-'} | Pos: {stock.position || '-'}
            </Typography>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
