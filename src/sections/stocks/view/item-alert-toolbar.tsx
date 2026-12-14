import type { Company } from 'src/services/company-service';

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
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { SearchableAutocomplete } from 'src/components/common';

interface ItemAlertToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  isSuperAdmin?: boolean;
  selectedCompanyId?: string;
  companiesList?: Company[];
  onCompanyChange?: (companyId: string) => void;
}

export function ItemAlertToolbar({
  searchQuery,
  onSearchChange,
  isSuperAdmin,
  selectedCompanyId,
  companiesList,
  onCompanyChange,
}: ItemAlertToolbarProps) {
  return (
    <Card sx={{ p: { xs: 2, sm: 2.5 }, mb: 3 }}>
      <Grid container spacing={2} alignItems="center">
        {isSuperAdmin && (
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <SearchableAutocomplete
              fullWidth
              size="small"
              label="Select Company (Tenant)"
              placeholder="Search company..."
              options={companiesList || []}
              value={selectedCompanyId || ''}
              onChange={(val) => onCompanyChange?.(String(val || ''))}
              getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
              getOptionValue={(comp) => String(comp.companyId)}
            />
          </Grid>
        )}

        {/* Search Input (Left side) */}
        <Grid size={{ xs: 12, sm: isSuperAdmin ? 6 : 12, md: isSuperAdmin ? 4 : 6 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search by Product Name, Product ID, or Supplier Name"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Iconify
                    icon="solar:magnifer-linear"
                    width={20}
                    sx={{ color: 'text.disabled' }}
                  />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        {/* Legend Cards (Right side) */}
        <Grid size={{ xs: 12, md: isSuperAdmin ? 4 : 6 }}>
          <Stack
            direction="row"
            spacing={1}
            flexWrap="wrap"
            gap={1}
            justifyContent={{ xs: 'flex-start', md: 'flex-end' }}
            alignItems="center"
          >
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, mr: 0.5 }}>
              Legend:
            </Typography>
            <Label color="success" variant="soft" sx={{ px: 1.5, py: 1.5 }}>
              🟢 In Stock (&gt; 10)
            </Label>
            <Label color="warning" variant="soft" sx={{ px: 1.5, py: 1.5 }}>
              🟡 Low Stock (&le; 10)
            </Label>
            <Label color="error" variant="soft" sx={{ px: 1.5, py: 1.5 }}>
              🔴 Out of Stock (0)
            </Label>
          </Stack>
        </Grid>
      </Grid>
    </Card>
  );
}
