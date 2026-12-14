import type { Company } from 'src/services/company-service';
import type { SupplierItem } from 'src/sections/supplier/supplier-types';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { parseDateString, formatDateString } from 'src/utils/date-format-helper';

import { Iconify } from 'src/components/iconify';
import { SearchableAutocomplete } from 'src/components/common';

interface PurchaseTableToolbarProps {
  filterSearch: string;
  onFilterSearch: (event: React.ChangeEvent<HTMLInputElement>) => void;
  startDate: string;
  onStartDateChange: (value: string) => void;
  endDate: string;
  onEndDateChange: (value: string) => void;
  supplierFilter: string | number;
  onSupplierFilterChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  paymentStatusFilter: string;
  onPaymentStatusFilterChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  purchaseStatusFilter: string;
  onPurchaseStatusFilterChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  suppliers: SupplierItem[];
  isSuperAdmin?: boolean;
  selectedCompanyId?: string;
  companiesList?: Company[];
  onCompanyChange?: (companyId: string) => void;
  onExport: () => void;
  onAddPurchase: () => void;
}

export function PurchaseTableToolbar({
  filterSearch,
  onFilterSearch,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  supplierFilter,
  onSupplierFilterChange,
  paymentStatusFilter,
  onPaymentStatusFilterChange,
  purchaseStatusFilter,
  onPurchaseStatusFilterChange,
  suppliers,
  isSuperAdmin,
  selectedCompanyId,
  companiesList,
  onCompanyChange,
  onExport,
  onAddPurchase,
}: PurchaseTableToolbarProps) {
  const supplierOptions = [
    { supplierId: 'all', name: 'All Suppliers', companyName: 'All Suppliers' },
    ...suppliers,
  ];

  return (
    <Stack spacing={2} sx={{ p: 2.5 }}>
      {/* Search & Action Bar */}
      <Stack
        spacing={2}
        direction={{ xs: 'column', md: 'row' }}
        alignItems={{ xs: 'stretch', md: 'center' }}
        justifyContent="space-between"
      >
        <TextField
          value={filterSearch}
          onChange={onFilterSearch}
          placeholder="Search Supplier, PO #, Product, Status..."
          size="small"
          fullWidth
          sx={{ maxWidth: { md: 360 } }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
              </InputAdornment>
            ),
          }}
        />

        <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="flex-end">
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<Iconify icon="solar:export-bold" />}
            onClick={onExport}
            sx={{ whitespace: 'nowrap' }}
          >
            Export to Excel
          </Button>

          <Button
            variant="contained"
            color="primary"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={onAddPurchase}
            sx={{ whitespace: 'nowrap' }}
          >
            Create Purchase
          </Button>
        </Stack>
      </Stack>

      {/* Secondary Filters Bar */}
      <Stack
        spacing={1.5}
        direction={{ xs: 'column', sm: 'row' }}
        flexWrap="wrap"
        alignItems="center"
      >
        {isSuperAdmin && (
          <Box sx={{ minWidth: 200, width: { xs: 1, sm: 'auto' } }}>
            <SearchableAutocomplete
              size="small"
              label="Select Company (Tenant)"
              placeholder="Search company..."
              options={companiesList || []}
              value={selectedCompanyId || ''}
              onChange={(val) => onCompanyChange?.(String(val || ''))}
              getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
              getOptionValue={(comp) => String(comp.companyId)}
              sx={{ minWidth: 200 }}
            />
          </Box>
        )}

        <Box sx={{ minWidth: 180, width: { xs: 1, sm: 'auto' } }}>
          <SearchableAutocomplete
            size="small"
            label="Supplier"
            placeholder="Search supplier..."
            options={supplierOptions}
            value={String(supplierFilter || 'all')}
            onChange={(val) =>
              onSupplierFilterChange({ target: { value: String(val || 'all') } } as any)
            }
            getOptionLabel={(sup: any) => sup.companyName || sup.supplierName || sup.name || `Supplier #${sup.supplierId || sup.id}`}
            getOptionValue={(sup: any) => String(sup.supplierId ?? sup.id ?? '')}
            sx={{ minWidth: 180 }}
          />
        </Box>

        <TextField
          label="Purchase Status"
          select
          size="small"
          value={purchaseStatusFilter}
          onChange={onPurchaseStatusFilterChange}
          sx={{ minWidth: 160, width: { xs: 1, sm: 'auto' } }}
        >
          <MenuItem value="all">All Purchase Statuses</MenuItem>
          <MenuItem value="Pending">Pending</MenuItem>
          <MenuItem value="Completed">Completed</MenuItem>
          <MenuItem value="Received">Received</MenuItem>
          <MenuItem value="Cancelled">Cancelled</MenuItem>
        </TextField>

        <TextField
          label="Payment Status"
          select
          size="small"
          value={paymentStatusFilter}
          onChange={onPaymentStatusFilterChange}
          sx={{ minWidth: 160, width: { xs: 1, sm: 'auto' } }}
        >
          <MenuItem value="all">All Payment Statuses</MenuItem>
          <MenuItem value="Paid">Paid</MenuItem>
          <MenuItem value="Partial">Partial</MenuItem>
          <MenuItem value="Unpaid">Unpaid</MenuItem>
          <MenuItem value="Pending">Pending</MenuItem>
        </TextField>

        <DatePicker
          label="From Date"
          value={parseDateString(startDate)}
          onChange={(newValue) => onStartDateChange(formatDateString(newValue))}
          slotProps={{
            textField: {
              size: 'small',
              sx: { minWidth: 150, width: { xs: 1, sm: 'auto' } },
            },
          }}
        />

        <DatePicker
          label="To Date"
          value={parseDateString(endDate)}
          onChange={(newValue) => onEndDateChange(formatDateString(newValue))}
          slotProps={{
            textField: {
              size: 'small',
              sx: { minWidth: 150, width: { xs: 1, sm: 'auto' } },
            },
          }}
        />
      </Stack>
    </Stack>
  );
}
