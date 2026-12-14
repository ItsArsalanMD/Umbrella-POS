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

import Chip from '@mui/material/Chip';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';

import { Iconify } from 'src/components/iconify';

function formatSar(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return 'SAR 0.00';
  return `SAR ${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

interface PurchaseTableRowProps {
  row: PurchaseRecord;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function PurchaseTableRow({ row, onView, onEdit, onDelete }: PurchaseTableRowProps) {
  const getPurchaseStatusColor = (status?: string) => {
    switch (status) {
      case 'Completed':
      case 'Received':
        return 'success';
      case 'Pending':
        return 'warning';
      case 'Cancelled':
        return 'error';
      default:
        return 'default';
    }
  };

  const getPaymentStatusColor = (status?: string) => {
    switch (status) {
      case 'Paid':
        return 'success';
      case 'Partial':
        return 'warning';
      case 'Unpaid':
        return 'error';
      default:
        return 'info';
    }
  };

  const poDisplay = row.poNumber || row.purchaseNumber || `PUR-${row.id}`;
  const totalDisplay = Number(row.totalPayable ?? row.grandTotal ?? row.totalAmount ?? 0);
  const paidDisplay = Number(row.paidAmount ?? 0);

  return (
    <TableRow hover tabIndex={-1}>
      <TableCell sx={{ fontWeight: 'subtitle2.fontWeight' }}>
        <Typography variant="body2" fontWeight={600}>
          {poDisplay}
        </Typography>
      </TableCell>

      <TableCell>
        {row.purchaseDate ? row.purchaseDate.split('T')[0] : row.createdOn ? row.createdOn.split('T')[0] : '—'}
      </TableCell>

      <TableCell>
        <Typography variant="body2" fontWeight={500}>
          {row.supplierName || `Supplier #${row.supplierId}`}
        </Typography>
      </TableCell>

      <TableCell align="right" sx={{ fontWeight: 'bold' }}>
        {formatSar(totalDisplay)}
      </TableCell>

      <TableCell align="right">{formatSar(paidDisplay)}</TableCell>

      <TableCell>
        <Chip
          label={row.purchaseStatus || 'Completed'}
          size="small"
          color={getPurchaseStatusColor(row.purchaseStatus)}
          variant="filled"
        />
      </TableCell>

      <TableCell>
        <Chip
          label={row.paymentStatus || 'Paid'}
          size="small"
          color={getPaymentStatusColor(row.paymentStatus)}
          variant="outlined"
        />
      </TableCell>

      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
        <Tooltip title="View Details" placement="top">
          <IconButton color="info" onClick={onView}>
            <Iconify icon="solar:eye-bold" />
          </IconButton>
        </Tooltip>

        <Tooltip title="Edit Purchase" placement="top">
          <IconButton color="primary" onClick={onEdit}>
            <Iconify icon="solar:pen-bold" />
          </IconButton>
        </Tooltip>

        <Tooltip title="Delete Purchase" placement="top">
          <IconButton color="error" onClick={onDelete}>
            <Iconify icon="solar:trash-bin-trash-bold" />
          </IconButton>
        </Tooltip>
      </TableCell>
    </TableRow>
  );
}
