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
import type { TerminalLocation } from 'src/services/terminal-service';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

import { Label } from 'src/components/label';

// ----------------------------------------------------------------------

type Props = {
  open: boolean;
  terminal: TerminalLocation | null;
  onClose: () => void;
};

export function TerminalViewDialog({ open, terminal, onClose }: Props) {
  if (!terminal) return null;

  const displayId = terminal.shopId || terminal.id || '-';

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">Terminal Details</Typography>
        {terminal.status && (
          <Label color={terminal.status === 'Active' ? 'success' : 'default'}>
            {terminal.status}
          </Label>
        )}
      </DialogTitle>

      <DialogContent dividers>
        <Box
          sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' }, gap: 2 }}
        >
          <Box>
            <Typography variant="body2" color="text.secondary">
              Shop ID / Terminal ID
            </Typography>
            <Typography variant="body1" sx={{ fontWeight: 600 }}>
              {displayId}
            </Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary">
              Branch / Terminal Name
            </Typography>
            <Typography variant="body1" sx={{ fontWeight: 600 }}>
              {terminal.branchName || '-'}
            </Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary">
              Company Name
            </Typography>
            <Typography variant="body1">{terminal.companyName || '-'}</Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary">
              Phone
            </Typography>
            <Typography variant="body1">{terminal.phone || '-'}</Typography>
          </Box>

          <Box sx={{ gridColumn: { sm: 'span 2' } }}>
            <Typography variant="body2" color="text.secondary">
              Address
            </Typography>
            <Typography variant="body1">{terminal.address || '-'}</Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary">
              Fax
            </Typography>
            <Typography variant="body1">{terminal.fax || '-'}</Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary">
              Website
            </Typography>
            <Typography variant="body1">{terminal.web || '-'}</Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary">
              Email
            </Typography>
            <Typography variant="body1">{terminal.email || '-'}</Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary">
              VAT Registration No
            </Typography>
            <Typography variant="body1">{terminal.vatregino || '-'}</Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary">
              TAX 1 Name
            </Typography>
            <Typography variant="body1">{terminal.tax1Name || '-'}</Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary">
              TAX 2 Name
            </Typography>
            <Typography variant="body1">{terminal.tax2Name || '-'}</Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary">
              TAX 3 Name
            </Typography>
            <Typography variant="body1">{terminal.tax3Name || '-'}</Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary">
              Currency Code / Sign
            </Typography>
            <Typography variant="body1">{terminal.currencySign || '-'}</Typography>
          </Box>

          <Box sx={{ gridColumn: { sm: 'span 2' } }}>
            <Typography variant="body2" color="text.secondary">
              Footer Message
            </Typography>
            <Typography variant="body1">{terminal.footerMsg || '-'}</Typography>
          </Box>
        </Box>
      </DialogContent>

      <DialogActions>
        <Button variant="outlined" color="inherit" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
