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
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';

import { Iconify } from 'src/components/iconify';

interface ItemAlertFiltersProps {
  activeFilter: 'all' | 'out_of_stock' | 'low_stock';
  onFilterChange: (filter: 'all' | 'out_of_stock' | 'low_stock') => void;
  counts: {
    outOfStock: number;
    lowStock: number;
    total: number;
  };
  onRefreshClick: () => void;
}

export function ItemAlertFilters({
  activeFilter,
  onFilterChange,
  counts,
  onRefreshClick,
}: ItemAlertFiltersProps) {
  const handleToggleFilter = (filterType: 'out_of_stock' | 'low_stock') => {
    if (activeFilter === filterType) {
      onFilterChange('all');
    } else {
      onFilterChange(filterType);
    }
  };

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      justifyContent="space-between"
      alignItems={{ xs: 'stretch', sm: 'center' }}
      spacing={2}
      sx={{ mb: 3 }}
    >
      {/* Quick Filters (Left side) */}
      <Stack direction="row" spacing={1} flexWrap="wrap" gap={1} alignItems="center">
        <Button
          variant={activeFilter === 'all' ? 'contained' : 'outlined'}
          color="primary"
          onClick={() => onFilterChange('all')}
          sx={{
            borderRadius: 2,
            px: { xs: 1.5, sm: 2 },
            py: 0.75,
            fontWeight: 600,
            textTransform: 'none',
            flexGrow: { xs: 1, sm: 0 },
          }}
        >
          All Items ({counts.total})
        </Button>

        <Button
          variant={activeFilter === 'out_of_stock' ? 'contained' : 'outlined'}
          color="error"
          onClick={() => handleToggleFilter('out_of_stock')}
          sx={{
            borderRadius: 2,
            px: { xs: 1.5, sm: 2 },
            py: 0.75,
            fontWeight: 600,
            textTransform: 'none',
            flexGrow: { xs: 1, sm: 0 },
          }}
        >
          🔴 Out of Stock ({counts.outOfStock})
        </Button>

        <Button
          variant={activeFilter === 'low_stock' ? 'contained' : 'outlined'}
          color="warning"
          onClick={() => handleToggleFilter('low_stock')}
          sx={{
            borderRadius: 2,
            px: { xs: 1.5, sm: 2 },
            py: 0.75,
            fontWeight: 600,
            textTransform: 'none',
            flexGrow: { xs: 1, sm: 0 },
          }}
        >
          🟠 Low Stock ({counts.lowStock})
        </Button>

        {activeFilter !== 'all' && (
          <Button
            variant="text"
            color="inherit"
            onClick={() => onFilterChange('all')}
            sx={{
              borderRadius: 2,
              px: 1.5,
              py: 0.75,
              fontWeight: 500,
              textTransform: 'none',
            }}
          >
            Clear Filter
          </Button>
        )}
      </Stack>

      {/* Action Buttons: Refresh & Disabled Export (Right side) */}
      <Stack
        direction="row"
        spacing={1.5}
        alignItems="center"
        justifyContent={{ xs: 'space-between', sm: 'flex-end' }}
      >
        <Button
          variant="outlined"
          color="inherit"
          startIcon={<Iconify icon="solar:restart-bold" width={18} />}
          onClick={onRefreshClick}
          sx={{
            borderRadius: 2,
            px: 2,
            py: 0.75,
            fontWeight: 600,
            textTransform: 'none',
            flexGrow: { xs: 1, sm: 0 },
          }}
        >
          Refresh
        </Button>

        <Tooltip title="Export will be available in the next release.">
          <span style={{ width: '100%', flex: 1, display: 'inline-block' }}>
            <Button
              disabled
              fullWidth
              variant="contained"
              color="inherit"
              startIcon={<Iconify icon="solar:export-bold" width={18} />}
              sx={{
                borderRadius: 2,
                px: 2.5,
                py: 0.75,
                fontWeight: 600,
                textTransform: 'none',
              }}
            >
              Export
            </Button>
          </span>
        </Tooltip>
      </Stack>
    </Stack>
  );
}
