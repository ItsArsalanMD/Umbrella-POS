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
import type { StockItem } from 'src/services/itemAlertService';

import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import Typography from '@mui/material/Typography';

import { Label } from 'src/components/label';

interface ItemAlertTableRowProps {
  row: StockItem;
}

// Safely extract string/number property from primitive or object value
function renderValue(value: any, preferredKeys: string[], fallback = '-'): string {
  if (value === null || value === undefined) {
    return fallback;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }
  if (typeof value === 'object') {
    for (const key of preferredKeys) {
      if (value[key] !== undefined && value[key] !== null) {
        return String(value[key]);
      }
    }
  }
  return fallback;
}

export function ItemAlertTableRow({ row }: ItemAlertTableRowProps) {
  // Stock Status logic
  // Quantity <= 0 -> Out of Stock (Red)
  // Quantity > 0 && Quantity <= 10 -> Low Stock (Orange)
  // Quantity > 10 -> In Stock (Green)
  const isOutOfStock = row.quantity <= 0;
  const isLowStock = row.quantity > 0 && row.quantity <= 10;

  const stockStatusLabel = isOutOfStock ? 'Out of Stock' : isLowStock ? 'Low Stock' : 'In Stock';
  const stockStatusColor = isOutOfStock ? 'error' : isLowStock ? 'warning' : 'success';

  // Extract Product Name safely
  const productNameStr = renderValue(
    row.productName,
    ['productName', 'name'],
    renderValue(row.productId, ['productName', 'name'])
  );

  // Extract Product ID safely
  const productIdStr = renderValue(row.productId, ['productId', 'id'], renderValue(row.id, ['id']));

  // Extract Category safely
  const categoryStr = renderValue(
    row.categoryName,
    [],
    renderValue(
      row.category,
      ['categoryName', 'name', 'categoryId'],
      renderValue(row.categoryId, [])
    )
  );

  // Extract Supplier safely
  const supplierStr = renderValue(
    row.supplierName,
    [],
    renderValue(row.supplier, ['supplierName', 'name', 'supplierId'])
  );

  // Extract Units safely
  const unitsStr = renderValue(row.units, ['units', 'name']);

  // Extract Rack No safely
  const rackNoStr = renderValue(
    row.rackNo,
    ['rackNo', 'name'],
    renderValue(row.rack, ['rackNo', 'name'])
  );

  // Extract Position safely
  const positionStr = renderValue(row.position, ['positionName', 'name']);

  return (
    <TableRow hover>
      {/* Product Name */}
      <TableCell>
        <Typography variant="body2" fontWeight="medium" noWrap>
          {productNameStr}
        </Typography>
      </TableCell>

      {/* Product ID */}
      <TableCell>
        <Typography variant="subtitle2" noWrap>
          {productIdStr}
        </Typography>
      </TableCell>

      {/* Category */}
      <TableCell>{categoryStr}</TableCell>

      {/* Supplier */}
      <TableCell>{supplierStr}</TableCell>

      {/* Quantity */}
      <TableCell>
        <Typography
          variant="body2"
          fontWeight="bold"
          color={isOutOfStock ? 'error.main' : isLowStock ? 'warning.main' : 'text.primary'}
        >
          {row.quantity}
        </Typography>
      </TableCell>

      {/* Units */}
      <TableCell>{unitsStr}</TableCell>

      {/* Rack No */}
      <TableCell>{rackNoStr}</TableCell>

      {/* Position */}
      <TableCell>{positionStr}</TableCell>

      {/* Status */}
      <TableCell>
        <Label color={stockStatusColor} variant="soft">
          {stockStatusLabel}
        </Label>
      </TableCell>
    </TableRow>
  );
}
