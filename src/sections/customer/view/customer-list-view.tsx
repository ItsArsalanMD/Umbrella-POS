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
import { useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import Skeleton from '@mui/material/Skeleton';
import Snackbar from '@mui/material/Snackbar';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TextField from '@mui/material/TextField';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import TableContainer from '@mui/material/TableContainer';
import InputAdornment from '@mui/material/InputAdornment';
import TablePagination from '@mui/material/TablePagination';

import { useRouter } from 'src/routes/hooks';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';

import { customerService } from '../customer-service';
import { CustomerViewDialog } from '../customer-view-dialog';
import { CustomerDeleteDialog } from './customer-delete-dialog';

import type { Customer } from '../customer-type';

// ----------------------------------------------------------------------

const TABLE_COLUMNS = [
  { id: 'customerId', label: 'ID', minWidth: 60 },
  { id: 'name', label: 'Customer Name', minWidth: 200 },
  { id: 'customerType', label: 'Type', minWidth: 110 },
  { id: 'phone', label: 'Phone', minWidth: 120 },
  { id: 'city', label: 'City', minWidth: 110 },
  { id: 'vatNumber', label: 'VAT Number', minWidth: 150 },
  { id: 'crNumber', label: 'CR Number', minWidth: 120 },
  { id: 'status', label: 'Status', minWidth: 100 },
  { id: 'actions', label: 'Actions', minWidth: 120, align: 'right' as const },
];

// ----------------------------------------------------------------------

export function CustomerListView() {
  const router = useRouter();
  const { companyId: defaultCompanyId, isSuperAdmin } = useAuth();
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId || 1));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  const activeCompanyId = isSuperAdmin ? Number(selectedCompanyId) : defaultCompanyId;

  useEffect(() => {
    if (isSuperAdmin) {
      companyService
        .getCompanies()
        .then((list) => setCompaniesList(list))
        .catch(() => setCompaniesList([]));
    }
  }, [isSuperAdmin]);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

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

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await customerService.getCustomers(activeCompanyId);
      setCustomers(data);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load customers';
      showSnackbar(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [showSnackbar, activeCompanyId]);

  useEffect(() => {
    void fetchCustomers();
  }, [fetchCustomers]);

  const sortedCustomers = useMemo(
    () => [...customers].sort((a, b) => a.customerId - b.customerId),
    [customers]
  );

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return sortedCustomers.filter((customer) => {
      const matchesType =
        typeFilter === 'All' ||
        (customer.customerType || 'WalkIn').toLowerCase() === typeFilter.toLowerCase();

      if (!matchesType) return false;
      if (!q) return true;

      return (
        customer.name.toLowerCase().includes(q) ||
        (customer.legalNameAr && customer.legalNameAr.toLowerCase().includes(q)) ||
        (customer.phone && customer.phone.toLowerCase().includes(q)) ||
        (customer.emailAddress && customer.emailAddress.toLowerCase().includes(q)) ||
        (customer.city && customer.city.toLowerCase().includes(q)) ||
        (customer.vatNumber && customer.vatNumber.toLowerCase().includes(q)) ||
        (customer.crNumber && customer.crNumber.toLowerCase().includes(q))
      );
    });
  }, [sortedCustomers, searchQuery, typeFilter]);

  const paginatedCustomers = useMemo(
    () => filteredCustomers.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filteredCustomers, page, rowsPerPage]
  );

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [activeCustomer, setActiveCustomer] = useState<Customer | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [viewingCustomer, setViewingCustomer] = useState<Customer | null>(null);

  const handleViewOpen = (customer: Customer) => {
    setViewingCustomer(customer);
    setViewDialogOpen(true);
  };

  const handleViewClose = () => {
    setViewDialogOpen(false);
    setViewingCustomer(null);
  };

  const handleDeleteOpen = (customer: Customer) => {
    setActiveCustomer(customer);
    setDeleteDialogOpen(true);
  };

  const handleDeleteClose = () => {
    setDeleteDialogOpen(false);
    setActiveCustomer(null);
  };

  const handleDeleteConfirm = async () => {
    if (!activeCustomer) return;
    setIsDeleting(true);
    try {
      await customerService.deleteCustomer(activeCustomer.customerId, activeCompanyId);
      showSnackbar('Customer deleted successfully.', 'success');
      handleDeleteClose();
      await fetchCustomers();
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to delete customer.';
      showSnackbar(msg, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAddCustomer = () => {
    router.push('/dashboard/customer/add');
  };

  const handleEditCustomer = (id: number) => {
    router.push(`/dashboard/customer/edit/${id}`);
  };

  return (
    <DashboardContent maxWidth="xl">
      {/* Header */}
      <Box
        sx={{
          mb: 4,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ mb: 0.5 }}>
            Customers
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage Walk-In (B2C) and Corporate (B2B) customer records &amp; Saudi VAT numbers
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<Iconify icon="solar:add-circle-bold" />}
          onClick={handleAddCustomer}
        >
          Add Customer
        </Button>
      </Box>

      {/* Search & Filters */}
      <Card sx={{ p: 2.5, mb: 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
          {isSuperAdmin && (
            <Box sx={{ minWidth: 220 }}>
              <SearchableAutocomplete
                size="small"
                label="Select Company (Tenant)"
                placeholder="Search company..."
                options={companiesList}
                value={selectedCompanyId}
                onChange={(val) => {
                  setSelectedCompanyId(String(val || ''));
                  setPage(0);
                }}
                getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
                getOptionValue={(comp) => String(comp.companyId)}
                sx={{ minWidth: 220 }}
              />
            </Box>
          )}

          <Box sx={{ minWidth: 170 }}>
            <SearchableAutocomplete
              size="small"
              label="Customer Type"
              options={['All', 'WalkIn', 'B2B', 'WalkInSystem']}
              value={typeFilter}
              onChange={(val) => {
                setTypeFilter(String(val || 'All'));
                setPage(0);
              }}
              disableClearable
              sx={{ minWidth: 170 }}
            />
          </Box>

          <TextField
            fullWidth
            size="small"
            placeholder="Search name, Arabic name, phone, VAT, CR, city..."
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
              endAdornment: searchQuery ? (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    onClick={() => {
                      setSearchQuery('');
                      setPage(0);
                    }}
                  >
                    <Iconify icon="solar:close-circle-bold" width={18} />
                  </IconButton>
                </InputAdornment>
              ) : null,
            }}
          />
        </Stack>
      </Card>

      {/* Table */}
      <Card>
        <Scrollbar>
          <TableContainer sx={{ minWidth: 1050 }}>
            <Table>
              <TableHead>
                <TableRow>
                  {TABLE_COLUMNS.map((column) => (
                    <TableCell
                      key={column.id}
                      align={column.align ?? 'left'}
                      sx={{ minWidth: column.minWidth, fontWeight: 600 }}
                    >
                      {column.label}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>

              <TableBody>
                {loading &&
                  Array.from({ length: 6 }).map((_, index) => (
                    <TableRow key={index}>
                      {TABLE_COLUMNS.map((column) => (
                        <TableCell key={column.id}>
                          <Skeleton height={28} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}

                {!loading && filteredCustomers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={TABLE_COLUMNS.length} align="center" sx={{ py: 8 }}>
                      <Typography color="text.secondary">No customers found.</Typography>
                    </TableCell>
                  </TableRow>
                )}

                {!loading &&
                  paginatedCustomers.map((customer) => {
                    const isSystem = customer.customerType === 'WalkInSystem';
                    const isB2B = customer.customerType === 'B2B';
                    return (
                      <TableRow hover key={customer.customerId}>
                        <TableCell>#{customer.customerId}</TableCell>

                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {customer.name}
                          </Typography>
                          {customer.legalNameAr && (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              display="block"
                              dir="rtl"
                            >
                              {customer.legalNameAr}
                            </Typography>
                          )}
                        </TableCell>

                        <TableCell>
                          <Label color={isB2B ? 'secondary' : isSystem ? 'warning' : 'info'}>
                            {isB2B ? 'Corporate B2B' : isSystem ? 'System Walk-In' : 'Walk-In'}
                          </Label>
                        </TableCell>

                        <TableCell>{customer.phone || '-'}</TableCell>
                        <TableCell>{customer.city || '-'}</TableCell>

                        <TableCell sx={{ fontFamily: 'monospace' }}>
                          {customer.vatNumber || customer.gstin || '-'}
                        </TableCell>

                        <TableCell sx={{ fontFamily: 'monospace' }}>
                          {customer.crNumber || '-'}
                        </TableCell>

                        <TableCell>
                          <Label color={customer.status === 'Active' ? 'success' : 'default'}>
                            {customer.status}
                          </Label>
                        </TableCell>

                        <TableCell align="right">
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                            <Tooltip title="View">
                              <IconButton
                                size="small"
                                color="info"
                                onClick={() => handleViewOpen(customer)}
                              >
                                <Iconify icon="solar:eye-bold" width={18} />
                              </IconButton>
                            </Tooltip>

                            <Tooltip title="Edit">
                              <IconButton
                                size="small"
                                onClick={() => handleEditCustomer(customer.customerId)}
                              >
                                <Iconify icon="solar:pen-bold" width={18} />
                              </IconButton>
                            </Tooltip>

                            {!isSystem && (
                              <Tooltip title="Delete">
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={() => handleDeleteOpen(customer)}
                                >
                                  <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </TableContainer>
        </Scrollbar>

        <TablePagination
          component="div"
          count={filteredCustomers.length}
          page={page}
          rowsPerPage={rowsPerPage}
          onPageChange={(_, newPage) => setPage(newPage)}
          onRowsPerPageChange={(event) => {
            setRowsPerPage(parseInt(event.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </Card>

      <CustomerViewDialog
        open={viewDialogOpen}
        customer={viewingCustomer}
        onClose={handleViewClose}
      />

      <CustomerDeleteDialog
        open={deleteDialogOpen}
        customerName={activeCustomer?.name ?? ''}
        onClose={handleDeleteClose}
        onConfirm={handleDeleteConfirm}
        isSubmitting={isDeleting}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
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
