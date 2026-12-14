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
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { Label } from 'src/components/label';

import type { Customer } from './customer-type';

type Props = {
  open: boolean;
  customer: Customer | null;
  onClose: () => void;
};

export function CustomerViewDialog({ open, customer, onClose }: Props) {
  if (!customer) return null;

  const isB2B = customer.customerType === 'B2B';

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6" component="span">Customer Information</Typography>
        <Stack direction="row" spacing={1}>
          <Label color={isB2B ? 'secondary' : 'info'}>
            {isB2B ? 'Corporate B2B' : customer.customerType || 'Walk-In'}
          </Label>
          <Label color={customer.status === 'Active' ? 'success' : 'default'}>
            {customer.status}
          </Label>
        </Stack>
      </DialogTitle>

      <DialogContent dividers>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2 }}>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Customer ID
            </Typography>
            <Typography variant="body1" sx={{ fontWeight: 600 }}>
              #{customer.customerId}
            </Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Customer Name
            </Typography>
            <Typography variant="body1" sx={{ fontWeight: 600 }}>
              {customer.name}
            </Typography>
          </Box>
          <Box sx={{ gridColumn: 'span 2' }}>
            <Typography variant="body2" color="text.secondary">
              Legal Name (Arabic)
            </Typography>
            <Typography variant="body1" dir="rtl" sx={{ fontWeight: 600 }}>
              {customer.legalNameAr || '-'}
            </Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Phone
            </Typography>
            <Typography variant="body1">{customer.phone || '-'}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Email
            </Typography>
            <Typography variant="body1">{customer.emailAddress || '-'}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              VAT Number
            </Typography>
            <Typography variant="body1" sx={{ fontFamily: 'monospace' }}>
              {customer.vatNumber || customer.gstin || '-'}
            </Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              CR Number
            </Typography>
            <Typography variant="body1" sx={{ fontFamily: 'monospace' }}>
              {customer.crNumber || '-'}
            </Typography>
          </Box>
          <Box sx={{ gridColumn: 'span 2' }}>
            <Typography variant="body2" color="text.secondary">
              Address
            </Typography>
            <Typography variant="body1">{customer.address || '-'}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              City
            </Typography>
            <Typography variant="body1">{customer.city || '-'}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Date of Birth
            </Typography>
            <Typography variant="body1">
              {customer.dateOfBirth ? customer.dateOfBirth.split('T')[0] : '-'}
            </Typography>
          </Box>
        </Box>
      </DialogContent>

      <DialogActions>
        <Button variant="outlined" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
