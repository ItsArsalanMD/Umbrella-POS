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
import type { SupplierItem } from 'src/sections/supplier/supplier-types';

import { useNavigate } from 'react-router-dom';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Table from '@mui/material/Table';
import TableRow from '@mui/material/TableRow';
import Snackbar from '@mui/material/Snackbar';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';
import { purchaseService, type PurchaseRecord } from 'src/services/purchase-service';

import { Iconify } from 'src/components/iconify';

import { useAuth } from 'src/auth/auth-context';

import { PurchaseTableRow } from '../purchase-table-row';
import { PurchaseTableToolbar } from '../purchase-table-toolbar';
import { PurchaseDeleteDialog } from '../purchase-delete-dialog';
import { PurchaseDetailsDialog } from '../purchase-details-dialog';

const getApiErrorMessage = (err: any, fallbackMessage: string) => {
  const status = err?.status || err?.response?.status;
  const serverMsg =
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.response?.data?.title ||
    (typeof err?.response?.data === 'string' ? err.response.data : null) ||
    err?.message;

  if (status === 400) return serverMsg || 'Bad Request: Invalid request parameters.';
  if (status === 401) return 'Unauthorized: Your session has expired. Please log in again.';
  if (status === 403) return 'Forbidden: You do not have permission to access purchases.';
  if (status === 404) return 'Not Found: The purchase record was not found.';
  if (status === 500) return 'Internal Server Error: A backend server error occurred.';

  return serverMsg || fallbackMessage;
};

export function ManagePurchaseView() {
  const navigate = useNavigate();
  const { companyId: defaultCompanyId, role: userRole } = useAuth();
  const isSuperAdmin = userRole === 'SuperAdmin';

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId || 1));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [loading, setLoading] = useState(true);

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

  // Filters state
  const [filterSearch, setFilterSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [supplierFilter, setSupplierFilter] = useState<string | number>('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [purchaseStatusFilter, setPurchaseStatusFilter] = useState('all');

  // Pagination state
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Dialog states
  const [viewRecord, setViewRecord] = useState<PurchaseRecord | null>(null);
  const [deleteId, setDeleteId] = useState<string | number | null>(null);

  // Notifications state
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error';
  }>({
    open: false,
    message: '',
    severity: 'success',
  });

  // Load real suppliers for filter dropdown
  const loadSuppliers = useCallback(async () => {
    if (!activeCompanyId || isNaN(Number(activeCompanyId))) {
      setSuppliers([]);
      return;
    }
    try {
      const supList = await purchaseService.getSuppliers(activeCompanyId);
      setSuppliers(supList);
    } catch {
      // Ignore supplier list load error for filter dropdown
    }
  }, [activeCompanyId]);

  // Fetch real purchases from backend API
  const loadPurchases = useCallback(async () => {
    if (!activeCompanyId || isNaN(Number(activeCompanyId))) {
      setPurchases([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const params: any = {};
      if (filterSearch.trim()) params.search = filterSearch.trim();
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (supplierFilter !== 'all') params.supplierId = supplierFilter;
      if (paymentStatusFilter !== 'all') params.paymentStatus = paymentStatusFilter;
      if (purchaseStatusFilter !== 'all') params.purchaseStatus = purchaseStatusFilter;

      const data = await purchaseService.getPurchases(params, activeCompanyId);

      // In-memory fallback filtering if backend API doesn't support all query params
      let filteredData = data;

      if (filterSearch.trim()) {
        const q = filterSearch.toLowerCase();
        filteredData = filteredData.filter((item) => {
          const po = (item.poNumber || item.purchaseNumber || String(item.id)).toLowerCase();
          const sup = (item.supplierName || '').toLowerCase();
          const paySt = (item.paymentStatus || '').toLowerCase();
          const purSt = (item.purchaseStatus || '').toLowerCase();
          const prods = (item.items || []).map((i) => (i.productName || '').toLowerCase()).join(' ');
          return (
            po.includes(q) ||
            sup.includes(q) ||
            paySt.includes(q) ||
            purSt.includes(q) ||
            prods.includes(q)
          );
        });
      }

      if (supplierFilter !== 'all') {
        filteredData = filteredData.filter(
          (item) => String(item.supplierId) === String(supplierFilter)
        );
      }

      if (paymentStatusFilter !== 'all') {
        filteredData = filteredData.filter(
          (item) => (item.paymentStatus || '').toLowerCase() === paymentStatusFilter.toLowerCase()
        );
      }

      if (purchaseStatusFilter !== 'all') {
        filteredData = filteredData.filter(
          (item) => (item.purchaseStatus || '').toLowerCase() === purchaseStatusFilter.toLowerCase()
        );
      }

      if (startDate) {
        filteredData = filteredData.filter(
          (item) => (item.purchaseDate || item.createdOn || '') >= startDate
        );
      }

      if (endDate) {
        filteredData = filteredData.filter(
          (item) => (item.purchaseDate || item.createdOn || '') <= endDate
        );
      }

      setPurchases(filteredData);
    } catch (err: any) {
      setSnackbar({
        open: true,
        message: getApiErrorMessage(err, 'Failed to fetch purchase records from server.'),
        severity: 'error',
      });
      setPurchases([]);
    } finally {
      setLoading(false);
    }
  }, [filterSearch, startDate, endDate, supplierFilter, paymentStatusFilter, purchaseStatusFilter, activeCompanyId]);

  useEffect(() => {
    void loadSuppliers();
  }, [loadSuppliers]);

  useEffect(() => {
    void loadPurchases();
  }, [loadPurchases]);

  // Handlers
  const handleFilterSearch = (event: React.ChangeEvent<HTMLInputElement>) => {
    setFilterSearch(event.target.value);
    setPage(0);
  };

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    setPage(0);
  };

  const handleEndDateChange = (val: string) => {
    setEndDate(val);
    setPage(0);
  };

  const handleSupplierFilterChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSupplierFilter(event.target.value);
    setPage(0);
  };

  const handlePaymentStatusFilterChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPaymentStatusFilter(event.target.value);
    setPage(0);
  };

  const handlePurchaseStatusFilterChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPurchaseStatusFilter(event.target.value);
    setPage(0);
  };

  const handleExport = () => {
    const headers = [
      'PO Number',
      'Purchase Date',
      'Supplier',
      'Grand Total',
      'Paid Amount',
      'Purchase Status',
      'Payment Status',
    ];
    const rows = purchases.map((p) => [
      `"${p.poNumber || p.purchaseNumber || p.id}"`,
      p.purchaseDate || (p.createdOn ? p.createdOn.split('T')[0] : ''),
      `"${p.supplierName || p.supplierId}"`,
      p.grandTotal ?? p.totalAmount ?? 0,
      p.paidAmount ?? 0,
      p.purchaseStatus || 'Pending',
      p.paymentStatus || 'Unpaid',
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Purchase_Records_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setSnackbar({
      open: true,
      message: 'Exported purchase records to CSV successfully.',
      severity: 'success',
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteId) return;
    try {
      await purchaseService.deletePurchase(deleteId);
      setSnackbar({ open: true, message: 'Purchase deleted successfully.', severity: 'success' });
      setDeleteId(null);
      await loadPurchases();
    } catch (err: any) {
      setSnackbar({
        open: true,
        message: getApiErrorMessage(err, 'Failed to delete purchase record.'),
        severity: 'error',
      });
    }
  };

  const paginatedPurchases = purchases.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <DashboardContent>
      {/* Header */}
      <Box mb={3}>
        <Typography variant="h4" gutterBottom>
          Manage Purchases
        </Typography>
        <Typography variant="body2" color="text.secondary">
          View, filter, and manage purchase records from backend
        </Typography>
      </Box>

      <Card>
        {/* Top Filters & Search Toolbar */}
        <Box data-tour="purchases-toolbar">
          <PurchaseTableToolbar
            filterSearch={filterSearch}
            onFilterSearch={handleFilterSearch}
            startDate={startDate}
            onStartDateChange={handleStartDateChange}
            endDate={endDate}
            onEndDateChange={handleEndDateChange}
            supplierFilter={supplierFilter}
            onSupplierFilterChange={handleSupplierFilterChange}
            paymentStatusFilter={paymentStatusFilter}
            onPaymentStatusFilterChange={handlePaymentStatusFilterChange}
            purchaseStatusFilter={purchaseStatusFilter}
            onPurchaseStatusFilterChange={handlePurchaseStatusFilterChange}
            suppliers={suppliers}
            isSuperAdmin={isSuperAdmin}
            selectedCompanyId={selectedCompanyId}
            companiesList={companiesList}
            onCompanyChange={setSelectedCompanyId}
            onExport={handleExport}
            onAddPurchase={() => navigate('/purchase/create')}
          />
        </Box>

        <TableContainer>
          <Table sx={{ minWidth: 900 }}>
            <TableHead>
              <TableRow>
                <TableCell>PO Number</TableCell>
                <TableCell>Purchase Date</TableCell>
                <TableCell>Supplier</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell align="right">Paid Amount</TableCell>
                <TableCell>Purchase Status</TableCell>
                <TableCell>Payment Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <CircularProgress />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                      Loading purchase records...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : paginatedPurchases.length > 0 ? (
                paginatedPurchases.map((row) => (
                  <PurchaseTableRow
                    key={row.id}
                    row={row}
                    onView={() => setViewRecord(row)}
                    onEdit={() => navigate(`/purchase/edit/${row.id}`)}
                    onDelete={() => setDeleteId(row.id)}
                  />
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                    <Box
                      display="flex"
                      flexDirection="column"
                      alignItems="center"
                      justifyContent="center"
                    >
                      <Iconify
                        icon="solar:box-minimalistic-bold-duotone"
                        width={64}
                        sx={{ color: 'text.disabled', mb: 1.5 }}
                      />
                      <Typography variant="h6" color="text.secondary">
                        No purchase records found.
                      </Typography>
                      <Typography variant="body2" color="text.disabled" sx={{ mt: 0.5 }}>
                        Try adjusting your filters or click &quot;Create Purchase&quot; to add a
                        record.
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          component="div"
          count={purchases.length}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </Card>

      {/* Details View Modal */}
      <PurchaseDetailsDialog
        open={Boolean(viewRecord)}
        onClose={() => setViewRecord(null)}
        purchase={viewRecord as any}
      />

      {/* Delete Confirmation Modal */}
      <PurchaseDeleteDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDeleteConfirm}
      />

      {/* Global Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        message={snackbar.message}
      />
    </DashboardContent>
  );
}
