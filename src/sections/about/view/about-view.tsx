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
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';

export function AboutView() {
  return (
    <DashboardContent>
      <Box sx={{ mb: 5 }}>
        <Typography variant="h4" gutterBottom>
          About System
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          System information, ownership, and software license details.
        </Typography>
      </Box>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card sx={{ p: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: 2,
                  bgcolor: 'primary.lighter',
                  color: 'primary.main',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Iconify icon="solar:shield-check-bold" width={32} />
              </Box>
              <Box>
                <Typography variant="h5">Umbrella-POS</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  Enterprise Point of Sale & Invoicing Solution
                </Typography>
              </Box>
              <Chip
                label="Proprietary"
                color="primary"
                variant="filled"
                sx={{ ml: 'auto', fontWeight: 600 }}
              />
            </Box>

            <Divider sx={{ my: 3 }} />

            <Stack spacing={2.5}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
                  Product:
                </Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  Umbrella-POS
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
                  Company:
                </Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  Umbrella Intelligence Private Limited
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
                  Version:
                </Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  1.0.0
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
                  Ownership:
                </Typography>
                <Typography variant="body2" sx={{ textAlign: 'right', maxWidth: 360 }}>
                  This project is fully owned and maintained by Umbrella Intelligence Private
                  Limited.
                </Typography>
              </Box>
            </Stack>

            <Divider sx={{ my: 3 }} />

            <Typography
              variant="caption"
              sx={{ color: 'text.secondary', display: 'block', textAlign: 'center' }}
            >
              © 2026 Umbrella Intelligence Private Limited. All Rights Reserved.
            </Typography>
          </Card>
        </Grid>
      </Grid>
    </DashboardContent>
  );
}
