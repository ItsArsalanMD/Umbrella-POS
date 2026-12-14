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
import type { Company } from 'src/services/company-service';
import type { SupplierItem } from 'src/sections/supplier/supplier-types';
import type { GeneralMaster } from 'src/sections/general-master/general-master-type';

import { useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Menu from '@mui/material/Menu';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import TableRow from '@mui/material/TableRow';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import TableContainer from '@mui/material/TableContainer';
import TableSortLabel from '@mui/material/TableSortLabel';
import InputAdornment from '@mui/material/InputAdornment';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';

import { DashboardContent } from 'src/layouts/dashboard';
import { getAppImageUrl } from 'src/services/uploadService';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { SearchableAutocomplete } from 'src/components/common';

import { generalMasterService } from 'src/sections/general-master/general-master-service';

import { formatSar } from './stock-service';

import type { StockItem, StockCategory } from './types';

interface StockTableProps {
  stocks: StockItem[];
  categories: StockCategory[];
  suppliers: SupplierItem[];
  loading: boolean;
  isSuperAdmin?: boolean;
  selectedCompanyId?: string;
  companiesList?: Company[];
  onCompanyChange?: (companyId: string) => void;
  onAddStock: () => void;
  onBulkImport?: () => void;
  onEditStock: (stock: StockItem) => void;
  onDeleteStock: (stock: StockItem) => void;
  onViewStock: (stock: StockItem) => void;
  onPrintLabel?: (stock: StockItem) => void;
  onRefresh: () => void;
  lookupLoading?: boolean;
  lookupResult?: StockItem | null;
  lookupError?: string | null;
  onBarcodeLookup?: (code: string) => void;
  onClearLookup?: () => void;
  onReturnScannedItem?: (stock: StockItem) => void;
}

type Order = 'asc' | 'desc';

export function StockTableView({
  stocks,
  categories,
  suppliers,
  loading,
  isSuperAdmin,
  selectedCompanyId,
  companiesList,
  onCompanyChange,
  onAddStock,
  onBulkImport,
  onEditStock,
  onDeleteStock,
  onViewStock,
  onPrintLabel,
  onRefresh,
  lookupLoading = false,
  lookupResult = null,
  lookupError = null,
  onBarcodeLookup,
  onClearLookup,
  onReturnScannedItem,
}: StockTableProps) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSupplier, setSelectedSupplier] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  const [stockStatuses, setStockStatuses] = useState<GeneralMaster[]>([]);

  const [orderBy, setOrderBy] = useState<keyof StockItem>('productName');
  const [order, setOrder] = useState<Order>('asc');

  // Menu action state
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [activeStock, setActiveStock] = useState<StockItem | null>(null);

  useEffect(() => {
    const loadStockStatuses = async () => {
      try {
        const companyId = Number(localStorage.getItem('companyId')) || 1;
        const masters = await generalMasterService.getAll({
          companyId,
          includeInactive: false,
        });
        setStockStatuses(masters);
      } catch (error) {
        console.error('Failed to load General Master values:', error);
        setStockStatuses([]);
      }
    };

    void loadStockStatuses();
  }, []);

  const categoryMap = useMemo(() => {
    const map = new Map<number, string>();
    categories.forEach((cat) => map.set(cat.categoryId, cat.categoryName));
    return map;
  }, [categories]);

  const supplierMap = useMemo(() => {
    const map = new Map<number, string>();
    suppliers.forEach((sup) => {
      if (sup.supplierId) {
        map.set(sup.supplierId, sup.name);
      }
    });
    return map;
  }, [suppliers]);

  const getSupplierDisplayName = useCallback(
    (stock: StockItem) => {
      if (stock.supplier?.name) {
        return stock.supplier.name;
      }
      if (stock.supplierId && supplierMap.has(stock.supplierId)) {
        return supplierMap.get(stock.supplierId)!;
      }
      return stock.supplierName || '-';
    },
    [supplierMap]
  );

  const handleRequestSort = (property: keyof StockItem) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleOpenMenu = (event: React.MouseEvent<HTMLElement>, stock: StockItem) => {
    setAnchorEl(event.currentTarget);
    setActiveStock(stock);
  };

  const handleCloseMenu = () => {
    setAnchorEl(null);
  };

  const handleExport = () => {
    const headers = [
      'Product ID',
      'Barcode',
      'Product Name',
      'Category',
      'Supplier',
      'Quantity',
      'Reorder Level',
      'Units',
      'Cost Price (SAR)',
      'Retail Price (SAR)',
      'Discount %',
      'VAT %',
      'Tax Exempt',
      'Rack',
      'Position',
      'Status',
    ];

    const rows = filteredStocks.map((s) => [
      `"${s.productId}"`,
      `"${s.barcode || ''}"`,
      `"${s.productName}"`,
      `"${categoryMap.get(s.categoryId) || s.category?.categoryName || s.categoryId}"`,
      `"${getSupplierDisplayName(s)}"`,
      s.quantity,
      s.reorderLevel ?? 5,
      `"${s.units}"`,
      s.costPrice,
      s.retailPrice,
      s.discount,
      s.isTaxExempt ? 0 : (s.vatRate ?? s.tax ?? 15),
      s.isTaxExempt ? 'Yes' : 'No',
      `"${s.rackNo || ''}"`,
      `"${s.position || ''}"`,
      `"${s.status || (s.isActive === false ? 'Inactive' : 'Active')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `stocks_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter & Sort Logic
  const filteredStocks = useMemo(
    () =>
      stocks.filter((item) => {
        const supDisplayName = getSupplierDisplayName(item);
        const q = searchQuery.toLowerCase();

        const matchesSearch =
          !q ||
          item.productName.toLowerCase().includes(q) ||
          item.productId.toLowerCase().includes(q) ||
          (item.barcode && item.barcode.toLowerCase().includes(q)) ||
          supDisplayName.toLowerCase().includes(q);

        const matchesCategory =
          selectedCategory === 'all' || item.categoryId === Number(selectedCategory);

        const matchesSupplier =
          selectedSupplier === 'all' ||
          String(item.supplierId) === selectedSupplier ||
          item.supplier?.name === selectedSupplier ||
          supDisplayName === selectedSupplier;

        const matchesStatus = selectedStatus === 'all' || item.status === selectedStatus;

        return matchesSearch && matchesCategory && matchesSupplier && matchesStatus;
      }),
    [
      stocks,
      searchQuery,
      selectedCategory,
      selectedSupplier,
      selectedStatus,
      getSupplierDisplayName,
    ]
  );

  const sortedStocks = useMemo(
    () =>
      [...filteredStocks].sort((a, b) => {
        const aValue = a[orderBy] ?? '';
        const bValue = b[orderBy] ?? '';

        if (aValue < bValue) {
          return order === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return order === 'asc' ? 1 : -1;
        }
        return 0;
      }),
    [filteredStocks, orderBy, order]
  );

  const paginatedStocks = useMemo(
    () => sortedStocks.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [sortedStocks, page, rowsPerPage]
  );

  const triggerLookup = () => {
    onBarcodeLookup?.(barcodeInput);
  };

  return (
    <DashboardContent>
      {/* Top Header */}
      <Box
        data-tour="stocks-header"
        sx={{
          mb: 3,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ mb: 0.5 }}>
            Stock Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage inventory, Standard Units, barcodes, pricing, and VAT rules
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} flexWrap="wrap" gap={1} alignItems="center">
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<Iconify icon="solar:refresh-bold" />}
            onClick={onRefresh}
            sx={{ flexGrow: { xs: 1, sm: 0 } }}
          >
            Refresh
          </Button>

          <Button
            variant="outlined"
            color="inherit"
            startIcon={<Iconify icon="solar:export-bold" />}
            onClick={handleExport}
            sx={{ flexGrow: { xs: 1, sm: 0 } }}
          >
            Export
          </Button>

          <Button
            variant="outlined"
            color="inherit"
            startIcon={<Iconify icon="solar:import-bold" />}
            onClick={onBulkImport}
            sx={{ flexGrow: { xs: 1, sm: 0 } }}
          >
            Bulk Import
          </Button>

          <Button
            variant="contained"
            color="primary"
            startIcon={<Iconify icon="solar:add-circle-bold" />}
            onClick={onAddStock}
            sx={{ flexGrow: { xs: 1, sm: 0 }, whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            Add Item
          </Button>
        </Stack>
      </Box>

      {/* Barcode Lookup Bar & Quick Return Action */}
      <Card
        sx={{
          p: 2.5,
          mb: 3,
          borderRadius: '16px',
          border: '1px solid #E5E8EB',
        }}
      >
        <Stack spacing={2}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            alignItems={{ xs: 'stretch', sm: 'center' }}
          >
            <TextField
              fullWidth
              size="small"
              label="Barcode / SKU Lookup"
              placeholder="Scan barcode or enter Product ID and press Enter..."
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  triggerLookup();
                }
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Iconify icon="solar:barcode-bold" width={20} sx={{ color: '#1877F2' }} />
                  </InputAdornment>
                ),
                endAdornment: barcodeInput ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => {
                        setBarcodeInput('');
                        onClearLookup?.();
                      }}
                    >
                      <Iconify icon="solar:close-circle-bold" width={16} />
                    </IconButton>
                  </InputAdornment>
                ) : undefined,
              }}
            />

            <Button
              variant="contained"
              color="primary"
              onClick={triggerLookup}
              disabled={lookupLoading || !barcodeInput.trim()}
              startIcon={
                lookupLoading ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <Iconify icon="solar:magnifer-bold" />
                )
              }
              sx={{ minWidth: 150, height: 40, flexShrink: 0 }}
            >
              {lookupLoading ? 'Searching...' : 'Lookup Item'}
            </Button>
          </Stack>

          {lookupError && <Alert severity="warning">{lookupError}</Alert>}

          {lookupResult && (
            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                bgcolor: '#EDF4FE',
                border: '1px solid #A0C7FA',
                display: 'flex',
                flexDirection: { xs: 'column', md: 'row' },
                alignItems: { xs: 'flex-start', md: 'center' },
                justifyContent: 'space-between',
                gap: 2,
              }}
            >
              <Stack direction="row" spacing={2} alignItems="center">
                <Avatar
                  src={getAppImageUrl(lookupResult.imageUrl)}
                  variant="rounded"
                  sx={{ width: 48, height: 48, bgcolor: '#FFFFFF' }}
                >
                  <Iconify icon="solar:box-bold-duotone" width={26} />
                </Avatar>
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                    <Typography variant="subtitle1" fontWeight={700} color="#1C252E">
                      {lookupResult.productName}
                    </Typography>
                    <Chip
                      size="small"
                      label={`ID: ${lookupResult.productId}`}
                      sx={{ fontSize: 11, bgcolor: '#FFFFFF', fontWeight: 600 }}
                    />
                    {lookupResult.barcode && (
                      <Chip
                        size="small"
                        label={`Barcode: ${lookupResult.barcode}`}
                        sx={{ fontSize: 11, bgcolor: '#FFFFFF', fontWeight: 600 }}
                      />
                    )}
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    Stock: <strong>{lookupResult.quantity} {lookupResult.units}</strong> · Retail:{' '}
                    <strong>{formatSar(lookupResult.retailPrice)}</strong> ·{' '}
                    {lookupResult.isTaxExempt
                      ? 'Tax Exempt'
                      : `${lookupResult.taxType || 'VAT'} ${lookupResult.vatRate ?? lookupResult.tax ?? 15}%`}
                  </Typography>
                </Box>
              </Stack>

              <Stack direction="row" spacing={1} flexWrap="wrap">
                {onReturnScannedItem && (
                  <Button
                    variant="contained"
                    color="warning"
                    size="small"
                    startIcon={<Iconify icon="solar:rewind-back-bold" />}
                    onClick={() => onReturnScannedItem(lookupResult)}
                    sx={{ fontWeight: 700 }}
                  >
                    Return Scanned Item
                  </Button>
                )}
                {onPrintLabel && (
                  <Button
                    variant="outlined"
                    color="primary"
                    size="small"
                    startIcon={<Iconify icon="solar:printer-bold" />}
                    onClick={() => onPrintLabel(lookupResult)}
                  >
                    Print Label
                  </Button>
                )}
                <Button
                  variant="outlined"
                  color="inherit"
                  size="small"
                  startIcon={<Iconify icon="solar:pen-bold" />}
                  onClick={() => onEditStock(lookupResult)}
                >
                  Edit
                </Button>
              </Stack>
            </Box>
          )}
        </Stack>
      </Card>

      {/* Filters & Search Toolbar */}
      <Card sx={{ p: 2.5, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          {isSuperAdmin && (
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <SearchableAutocomplete
                fullWidth
                size="small"
                label="Select Company (Tenant)"
                options={companiesList || []}
                value={selectedCompanyId || ''}
                getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
                getOptionValue={(comp) => String(comp.companyId)}
                onChange={(val) => {
                  onCompanyChange?.(String(val || ''));
                  setPage(0);
                }}
                disableClearable
              />
            </Grid>
          )}

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search ID, Barcode, Name, Supplier..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(0);
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Iconify icon="solar:magnifer-linear" width={20} />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <SearchableAutocomplete
              fullWidth
              size="small"
              label="Filter by Category"
              options={[{ categoryId: 'all', categoryName: 'All Categories' }, ...categories]}
              value={selectedCategory}
              getOptionLabel={(cat) => cat.categoryName}
              getOptionValue={(cat) => cat.categoryId}
              onChange={(val) => {
                setSelectedCategory(val || 'all');
                setPage(0);
              }}
              disableClearable
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <SearchableAutocomplete
              fullWidth
              size="small"
              label="Filter by Supplier"
              options={[
                { name: 'all', label: 'All Suppliers' },
                ...suppliers.map((sup) => ({
                  name: sup.name,
                  label: sup.companyName ? `${sup.companyName} (${sup.name})` : sup.name,
                })),
              ]}
              value={selectedSupplier}
              getOptionLabel={(sup) => sup.label || sup.name}
              getOptionValue={(sup) => sup.name}
              onChange={(val) => {
                setSelectedSupplier(val || 'all');
                setPage(0);
              }}
              disableClearable
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <SearchableAutocomplete
              fullWidth
              size="small"
              label="Filter by Stock Status"
              options={[{ id: 'all', name: 'All Statuses' }, ...stockStatuses]}
              value={selectedStatus}
              getOptionLabel={(st) => st.name}
              getOptionValue={(st) => (st.id === 'all' ? 'all' : st.name)}
              onChange={(val) => {
                setSelectedStatus(val || 'all');
                setPage(0);
              }}
              disableClearable
            />
          </Grid>
        </Grid>
      </Card>

      {/* Main Stock Table Card */}
      <Card>
        <Scrollbar>
          <TableContainer
            sx={{
              overflowX: 'auto',
            }}
          >
            <Table size="small" sx={{ '& th, & td': { px: 1 } }}>
              <TableHead>
                <TableRow>
                  <TableCell>Image</TableCell>

                  <TableCell sortDirection={orderBy === 'productId' ? order : false}>
                    <TableSortLabel
                      active={orderBy === 'productId'}
                      direction={orderBy === 'productId' ? order : 'asc'}
                      onClick={() => handleRequestSort('productId')}
                    >
                      Product ID / Barcode
                    </TableSortLabel>
                  </TableCell>

                  <TableCell sortDirection={orderBy === 'productName' ? order : false}>
                    <TableSortLabel
                      active={orderBy === 'productName'}
                      direction={orderBy === 'productName' ? order : 'asc'}
                      onClick={() => handleRequestSort('productName')}
                    >
                      Product Name
                    </TableSortLabel>
                  </TableCell>

                  <TableCell>Category</TableCell>
                  <TableCell>Supplier</TableCell>

                  <TableCell sortDirection={orderBy === 'quantity' ? order : false}>
                    <TableSortLabel
                      active={orderBy === 'quantity'}
                      direction={orderBy === 'quantity' ? order : 'asc'}
                      onClick={() => handleRequestSort('quantity')}
                    >
                      Quantity
                    </TableSortLabel>
                  </TableCell>

                  <TableCell>Units</TableCell>

                  <TableCell sortDirection={orderBy === 'costPrice' ? order : false}>
                    <TableSortLabel
                      active={orderBy === 'costPrice'}
                      direction={orderBy === 'costPrice' ? order : 'asc'}
                      onClick={() => handleRequestSort('costPrice')}
                    >
                      Cost Price
                    </TableSortLabel>
                  </TableCell>

                  <TableCell sortDirection={orderBy === 'retailPrice' ? order : false}>
                    <TableSortLabel
                      active={orderBy === 'retailPrice'}
                      direction={orderBy === 'retailPrice' ? order : 'asc'}
                      onClick={() => handleRequestSort('retailPrice')}
                    >
                      Retail Price
                    </TableSortLabel>
                  </TableCell>

                  <TableCell>Discount</TableCell>
                  <TableCell>VAT / Tax</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, idx) => (
                    <TableRow key={idx}>
                      {Array.from({ length: 14 }).map((__, colIdx) => (
                        <TableCell key={colIdx}>
                          <Skeleton variant="text" height={28} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : paginatedStocks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={14} align="center" sx={{ py: 8 }}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Iconify
                          icon="solar:box-minimalistic-bold-duotone"
                          width={64}
                          sx={{ color: 'text.disabled', mb: 1 }}
                        />
                        <Typography variant="h6" color="text.secondary">
                          No Inventory Data Available
                        </Typography>
                        <Typography variant="body2" color="text.disabled" sx={{ mb: 2 }}>
                          No stock items match your search/filters or none have been created yet.
                        </Typography>
                        <Button
                          variant="contained"
                          color="primary"
                          startIcon={<Iconify icon="solar:add-circle-bold" />}
                          onClick={onAddStock}
                        >
                          Add First Item
                        </Button>
                      </Box>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedStocks.map((row) => {
                    const reorderThreshold = Number(row.reorderLevel ?? 5);
                    const isLow = row.quantity > 0 && row.quantity <= reorderThreshold;
                    const isOut = row.quantity <= 0;
                    const vatDisplay = row.isTaxExempt
                      ? 'Exempt (0%)'
                      : `${row.taxType || 'VAT'} ${row.vatRate ?? row.tax ?? 15}%`;

                    return (
                      <TableRow key={row.productId} hover>
                        <TableCell>
                          <Avatar
                            src={getAppImageUrl(row.imageUrl)}
                            variant="rounded"
                            sx={{
                              width: 40,
                              height: 40,
                              bgcolor: 'background.neutral',
                            }}
                          >
                            <Iconify icon="solar:box-bold-duotone" width={24} />
                          </Avatar>
                        </TableCell>

                        <TableCell>
                          <Typography variant="subtitle2">{row.productId}</Typography>
                          {row.barcode && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              {row.barcode}
                            </Typography>
                          )}
                        </TableCell>

                        <TableCell>
                          <Typography variant="body2" fontWeight="medium">
                            {row.productName}
                          </Typography>
                        </TableCell>

                        <TableCell>
                          {categoryMap.get(row.categoryId) ||
                            row.category?.categoryName ||
                            row.categoryName ||
                            row.categoryId ||
                            '-'}
                        </TableCell>

                        <TableCell>{getSupplierDisplayName(row)}</TableCell>

                        <TableCell>
                          <Typography
                            variant="body2"
                            fontWeight="bold"
                            color={isOut ? 'error.main' : isLow ? 'warning.main' : 'text.primary'}
                          >
                            {row.quantity}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block">
                            Min: {reorderThreshold}
                          </Typography>
                        </TableCell>

                        <TableCell>{row.units}</TableCell>

                        <TableCell>{formatSar(row.costPrice)}</TableCell>

                        <TableCell sx={{ fontWeight: 600 }}>{formatSar(row.retailPrice)}</TableCell>

                        <TableCell>{row.discount}%</TableCell>

                        <TableCell>
                          <Label color={row.isTaxExempt ? 'warning' : 'info'}>{vatDisplay}</Label>
                        </TableCell>

                        <TableCell>
                          {row.rackNo || '-'} / {row.position || '-'}
                        </TableCell>

                        <TableCell>
                          <Label color={isOut ? 'error' : isLow ? 'warning' : 'success'}>
                            {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                          </Label>
                        </TableCell>

                        <TableCell align="right">
                          <IconButton onClick={(e) => handleOpenMenu(e, row)}>
                            <Iconify icon="eva:more-vertical-fill" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Scrollbar>

        <TablePagination
          component="div"
          count={filteredStocks.length}
          page={page}
          rowsPerPage={rowsPerPage}
          onPageChange={(_, newPage) => setPage(newPage)}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </Card>

      {/* Action Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleCloseMenu}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem
          onClick={() => {
            if (activeStock) onViewStock(activeStock);
            handleCloseMenu();
          }}
        >
          <Iconify icon="solar:eye-bold" sx={{ mr: 1 }} /> View
        </MenuItem>

        <MenuItem
          onClick={() => {
            if (activeStock) onEditStock(activeStock);
            handleCloseMenu();
          }}
        >
          <Iconify icon="solar:pen-bold" sx={{ mr: 1 }} /> Edit
        </MenuItem>

        {onPrintLabel && (
          <MenuItem
            onClick={() => {
              if (activeStock) onPrintLabel(activeStock);
              handleCloseMenu();
            }}
          >
            <Iconify icon="solar:printer-bold" sx={{ mr: 1 }} /> Print Label
          </MenuItem>
        )}

        {onReturnScannedItem && (
          <MenuItem
            onClick={() => {
              if (activeStock) onReturnScannedItem(activeStock);
              handleCloseMenu();
            }}
          >
            <Iconify icon="solar:rewind-back-bold" sx={{ mr: 1 }} /> Return Item
          </MenuItem>
        )}

        <MenuItem
          onClick={() => {
            if (activeStock) onDeleteStock(activeStock);
            handleCloseMenu();
          }}
          sx={{ color: 'error.main' }}
        >
          <Iconify icon="solar:trash-bin-trash-bold" sx={{ mr: 1 }} /> Delete
        </MenuItem>
      </Menu>
    </DashboardContent>
  );
}
