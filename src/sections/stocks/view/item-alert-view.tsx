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

import { useMemo, useState, useEffect, useCallback } from 'react';

import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import TableRow from '@mui/material/TableRow';
import Snackbar from '@mui/material/Snackbar';
import Skeleton from '@mui/material/Skeleton';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';

import { DashboardContent } from 'src/layouts/dashboard';
import { itemAlertService } from 'src/services/itemAlertService';
import { type Company, companyService } from 'src/services/company-service';

import { Iconify } from 'src/components/iconify';

import { useAuth } from 'src/auth/auth-context';

import { ItemAlertFilters } from './item-alert-filters';
import { ItemAlertToolbar } from './item-alert-toolbar';
import { ItemAlertTableRow } from './item-alert-table-row';

function getSearchableString(val: any): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number') return String(val).toLowerCase();
  if (typeof val === 'object') {
    return Object.values(val)
      .filter((v) => typeof v === 'string' || typeof v === 'number')
      .join(' ')
      .toLowerCase();
  }
  return '';
}

export function ItemAlertView() {
  const { companyId: defaultCompanyId, role: userRole } = useAuth();
  const isSuperAdmin = userRole === 'SuperAdmin';

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId || 1));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  const [items, setItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'out_of_stock' | 'low_stock'>('all');
  const [page, setPage] = useState<number>(0);
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);

  // Active Target Company ID
  const activeCompanyId = isSuperAdmin ? Number(selectedCompanyId) : defaultCompanyId;

  // Fetch Companies if SuperAdmin
  useEffect(() => {
    if (isSuperAdmin) {
      companyService
        .getCompanies()
        .then((list) => setCompaniesList(list))
        .catch(() => setCompaniesList([]));
    }
  }, [isSuperAdmin]);

  // Snackbar State
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const showSnackbar = useCallback(
    (message: string, severity: 'success' | 'error' | 'warning' | 'info') => {
      setSnackbar({ open: true, message, severity });
    },
    []
  );

  const handleCloseSnackbar = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  // Fetch stock data from GET /api/Stocks
  const fetchData = useCallback(async () => {
    if (!activeCompanyId || isNaN(Number(activeCompanyId))) {
      setItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const data = await itemAlertService.getItemAlerts(activeCompanyId);
      setItems(Array.isArray(data) ? data : []);
    } catch (error: any) {
      showSnackbar(error?.message || 'Failed to load stock alerts', 'error');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [showSnackbar, activeCompanyId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Calculate counts for filters
  const counts = useMemo(() => {
    let outOfStock = 0;
    let lowStock = 0;

    items.forEach((item) => {
      const q = item.quantity ?? 0;
      if (q <= 0) {
        outOfStock += 1;
      } else if (q <= 10) {
        lowStock += 1;
      }
    });

    return { outOfStock, lowStock, total: items.length };
  }, [items]);

  // Filter & Search Logic
  const filteredItems = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();

    return items.filter((item) => {
      // 1. Search Query by Product Name, Product ID, Supplier Name safely handling objects
      const pName = getSearchableString(item.productName);
      const pId = getSearchableString(item.productId) || getSearchableString(item.id);
      const sName = getSearchableString(item.supplierName) || getSearchableString(item.supplier);

      const matchesSearch =
        !query || pName.includes(query) || pId.includes(query) || sName.includes(query);

      if (!matchesSearch) return false;

      // 2. Filter Tabs
      const q = item.quantity ?? 0;
      if (activeFilter === 'out_of_stock') {
        return q <= 0;
      }
      if (activeFilter === 'low_stock') {
        return q > 0 && q <= 10;
      }

      return true;
    });
  }, [items, searchQuery, activeFilter]);

  // Paginated Items
  const paginatedItems = useMemo(() => {
    const startIndex = page * rowsPerPage;
    return filteredItems.slice(startIndex, startIndex + rowsPerPage);
  }, [filteredItems, page, rowsPerPage]);

  const handleFilterChange = (filter: 'all' | 'out_of_stock' | 'low_stock') => {
    setActiveFilter(filter);
    setPage(0);
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    setPage(0);
  };

  return (
    <DashboardContent>
      {/* Title & Subtitle */}
      <Stack spacing={0.5} sx={{ mb: 4 }}>
        <Typography variant="h4">Item Alert</Typography>
        <Typography variant="body2" color="text.secondary">
          Monitor inventory alerts and stock availability.
        </Typography>
      </Stack>

      {/* Search Toolbar */}
      <ItemAlertToolbar
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        isSuperAdmin={isSuperAdmin}
        selectedCompanyId={selectedCompanyId}
        companiesList={companiesList}
        onCompanyChange={setSelectedCompanyId}
      />

      {/* Quick Filters & Actions */}
      <ItemAlertFilters
        activeFilter={activeFilter}
        onFilterChange={handleFilterChange}
        counts={counts}
        onRefreshClick={fetchData}
      />

      {/* Data Table */}
      <Card>
        <TableContainer sx={{ overflowX: 'auto', width: '100%' }}>
          <Table sx={{ minWidth: 650 }}>
            <TableHead>
              <TableRow>
                <TableCell>Product Name</TableCell>
                <TableCell width={130}>Product ID</TableCell>
                <TableCell width={140}>Category</TableCell>
                <TableCell width={150}>Supplier</TableCell>
                <TableCell width={100}>Quantity</TableCell>
                <TableCell width={90}>Units</TableCell>
                <TableCell width={100}>Rack No</TableCell>
                <TableCell width={100}>Position</TableCell>
                <TableCell width={140}>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                // Loading State with Skeletons
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={index}>
                    {Array.from({ length: 9 }).map((__, colIdx) => (
                      <TableCell key={colIdx}>
                        <Skeleton variant="text" height={28} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : filteredItems.length === 0 ? (
                // Empty State
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 10 }}>
                    <Stack alignItems="center" justifyContent="center" spacing={1.5}>
                      <Iconify
                        icon="solar:box-minimalistic-bold-duotone"
                        width={72}
                        height={72}
                        sx={{ color: 'text.disabled' }}
                      />
                      <Typography variant="h6" color="text.secondary">
                        No stock items found
                      </Typography>
                      <Typography variant="body2" color="text.disabled" sx={{ maxWidth: 400 }}>
                        {searchQuery || activeFilter !== 'all'
                          ? `We couldn't find any items matching your current search or filter. Try clearing filters or search terms.`
                          : `There are currently no stock records available in the system.`}
                      </Typography>
                    </Stack>
                  </TableCell>
                </TableRow>
              ) : (
                // Data Rows
                paginatedItems.map((row, idx) => (
                  <ItemAlertTableRow
                    key={
                      (typeof row.id === 'string' ? row.id : null) ||
                      (typeof row.productId === 'string' ? row.productId : null) ||
                      idx
                    }
                    row={row}
                  />
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination */}
        <TablePagination
          component="div"
          count={filteredItems.length}
          page={page}
          rowsPerPage={rowsPerPage}
          onPageChange={(_, newPage) => setPage(newPage)}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[10, 25, 50]}
        />
      </Card>

      {/* Snackbar Notification */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardContent>
  );
}
