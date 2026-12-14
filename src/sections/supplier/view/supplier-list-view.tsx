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
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Tooltip from '@mui/material/Tooltip';
import Skeleton from '@mui/material/Skeleton';
import Snackbar from '@mui/material/Snackbar';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';

import { useRouter } from 'src/routes/hooks';

import { DashboardContent } from 'src/layouts/dashboard';
import { getAppImageUrl } from 'src/services/uploadService';
import { type Company, companyService } from 'src/services/company-service';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';

import { supplierService } from '../supplier-service';
import { SupplierDeleteDialog } from '../supplier-delete-dialog';

import type { SupplierItem } from '../supplier-types';

// ----------------------------------------------------------------------

const TABLE_COLUMNS = [
  { id: 'logo', label: 'Logo', minWidth: 60 },
  { id: 'supplierId', label: 'ID', minWidth: 60 },
  { id: 'companyName', label: 'Company Name', minWidth: 160 },
  { id: 'name', label: 'Name', minWidth: 140 },
  { id: 'phone', label: 'Phone', minWidth: 120 },
  { id: 'emailAddress', label: 'Email Address', minWidth: 180 },
  { id: 'city', label: 'City', minWidth: 110 },
  { id: 'gstin', label: 'VAT / Tax Number', minWidth: 140 },
  { id: 'status', label: 'Status', minWidth: 90 },
  { id: 'actions', label: 'Actions', minWidth: 80, align: 'right' as const },
];

// ----------------------------------------------------------------------

export function SupplierListView() {
  const router = useRouter();
  const { companyId: defaultCompanyId, role: userRole } = useAuth();
  const isSuperAdmin = userRole === 'SuperAdmin';

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId || 1));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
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

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'error',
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

  const fetchSuppliers = useCallback(async () => {
    if (!activeCompanyId || isNaN(Number(activeCompanyId))) {
      setSuppliers([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const data = await supplierService.getSuppliers(activeCompanyId);
      setSuppliers(data);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to load suppliers.';
      showSnackbar(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [showSnackbar, activeCompanyId]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  // ── Always sort suppliers by supplierId ascending ──
  const sortedSuppliers = useMemo(
    () => [...suppliers].sort((a, b) => a.supplierId - b.supplierId),
    [suppliers]
  );

  // ── Real-time search across name, companyName, emailAddress, phone ──
  const filteredSuppliers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedSuppliers;
    return sortedSuppliers.filter(
      (s) =>
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.companyName && s.companyName.toLowerCase().includes(q)) ||
        (s.emailAddress && s.emailAddress.toLowerCase().includes(q)) ||
        (s.phone && s.phone.toLowerCase().includes(q))
    );
  }, [sortedSuppliers, searchQuery]);

  const paginatedSuppliers = useMemo(
    () => filteredSuppliers.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filteredSuppliers, page, rowsPerPage]
  );

  const [deleteDialogOpen, setDeleteDialogOpen] = useState<boolean>(false);
  const [activeSupplier, setActiveSupplier] = useState<SupplierItem | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const handleDeleteOpen = (supplier: SupplierItem) => {
    setActiveSupplier(supplier);
    setDeleteDialogOpen(true);
  };

  const handleDeleteClose = () => {
    setDeleteDialogOpen(false);
    setActiveSupplier(null);
  };

  const handleDeleteConfirm = async () => {
    if (!activeSupplier) return;
    setIsDeleting(true);
    try {
      await supplierService.deleteSupplier(activeSupplier.supplierId);
      showSnackbar('Supplier deleted successfully.', 'success');
      handleDeleteClose();
      await fetchSuppliers();
    } catch (error: unknown) {
      let msg = 'Failed to delete supplier.';
      if (error instanceof Error) {
        msg = error.message;
      }
      if (
        msg.toLowerCase().includes('foreign key') ||
        msg.toLowerCase().includes('reference') ||
        msg.toLowerCase().includes('constraint') ||
        msg.toLowerCase().includes('stock') ||
        msg.toLowerCase().includes('conflict') ||
        msg.toLowerCase().includes('409') ||
        msg.toLowerCase().includes('500')
      ) {
        msg = 'This supplier cannot be deleted because it is currently being used.';
      }
      showSnackbar(msg, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const [deleteAllDialogOpen, setDeleteAllDialogOpen] = useState<boolean>(false);
  const [isDeletingAll, setIsDeletingAll] = useState<boolean>(false);

  const handleAddNewSupplier = () => {
    router.push('/suppliers/add');
  };

  const handleEditSupplier = (id: number) => {
    router.push(`/suppliers/edit/${id}`);
  };

  const handleDeleteAllConfirm = async () => {
    setIsDeletingAll(true);
    try {
      // Loop delete all suppliers or delete sequentially
      for (const supplier of suppliers) {
        await supplierService.deleteSupplier(supplier.supplierId);
      }
      showSnackbar('All suppliers deleted successfully.', 'success');
      setDeleteAllDialogOpen(false);
      await fetchSuppliers();
    } catch (error: unknown) {
      const msg =
        error instanceof Error ? error.message : 'Failed to delete some or all suppliers.';
      showSnackbar(msg, 'error');
    } finally {
      setIsDeletingAll(false);
    }
  };

  return (
    <DashboardContent maxWidth="xl">
      {/* ── Page Header ──────────────────────────────────────────── */}
      <Box
        sx={{
          mb: 4,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ mb: 0.5 }}>
            Suppliers
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage all supplier records
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} flexWrap="wrap" gap={1} alignItems="center">
          <Button
            variant="outlined"
            color="error"
            startIcon={<Iconify icon="solar:trash-bin-trash-bold" />}
            disabled={suppliers.length === 0 || loading}
            onClick={() => setDeleteAllDialogOpen(true)}
            sx={{ flexGrow: { xs: 1, sm: 0 } }}
          >
            Delete All Records
          </Button>

          <Button
            variant="contained"
            color="primary"
            startIcon={<Iconify icon="solar:add-circle-bold" />}
            onClick={handleAddNewSupplier}
            sx={{ flexGrow: { xs: 1, sm: 0 } }}
          >
            Add New Supplier
          </Button>
        </Stack>
      </Box>

      {/* ── Search Toolbar ────────────────────────────────────────── */}
      <Card sx={{ p: 2.5, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          {isSuperAdmin && (
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <SearchableAutocomplete
                fullWidth
                size="small"
                label="Select Company (Tenant)"
                placeholder="Search and select company..."
                options={companiesList}
                value={selectedCompanyId}
                onChange={(val) => {
                  setSelectedCompanyId(String(val || ''));
                  setPage(0);
                }}
                getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
                getOptionValue={(comp) => String(comp.companyId)}
              />
            </Grid>
          )}

          <Grid size={{ xs: 12, sm: isSuperAdmin ? 6 : 12, md: isSuperAdmin ? 5 : 6 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by Name, Company Name, Email, Phone..."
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
          </Grid>
        </Grid>
      </Card>

      {/* ── Main Table Card ───────────────────────────────────────── */}
      <Card>
        <Scrollbar>
          <TableContainer sx={{ overflow: 'unset', minWidth: 900 }}>
            <Table>
              <TableHead>
                <TableRow>
                  {TABLE_COLUMNS.map((col) => (
                    <TableCell
                      key={col.id}
                      align={col.align ?? 'left'}
                      sx={{ minWidth: col.minWidth, fontWeight: 600 }}
                    >
                      {col.label}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>

              <TableBody>
                {/* ── Loading Skeleton ─────────────────────── */}
                {loading &&
                  Array.from({ length: 6 }).map((_, idx) => (
                    <TableRow key={`skeleton-${idx}`}>
                      {TABLE_COLUMNS.map((col) => (
                        <TableCell key={col.id}>
                          <Skeleton variant="text" height={28} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}

                {/* ── Empty State ──────────────────────────── */}
                {!loading && filteredSuppliers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={TABLE_COLUMNS.length} align="center" sx={{ py: 10 }}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Iconify
                          icon="solar:delivery-bold-duotone"
                          width={64}
                          sx={{ color: 'text.disabled', mb: 1.5 }}
                        />
                        <Typography variant="h6" color="text.secondary" sx={{ mb: 0.5 }}>
                          No suppliers found.
                        </Typography>
                        <Typography variant="body2" color="text.disabled" sx={{ mb: 2.5 }}>
                          {searchQuery
                            ? 'No results match your search. Try a different keyword.'
                            : 'No suppliers have been added yet.'}
                        </Typography>
                        {!searchQuery && (
                          <Button
                            variant="contained"
                            color="primary"
                            startIcon={<Iconify icon="solar:add-circle-bold" />}
                            onClick={handleAddNewSupplier}
                          >
                            Add First Supplier
                          </Button>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                )}

                {/* ── Data Rows ────────────────────────────── */}
                {!loading &&
                  paginatedSuppliers.map((row) => (
                    <TableRow key={row.supplierId} hover>
                      <TableCell>
                        <Avatar
                          src={getAppImageUrl(row.logoUrl)}
                          variant="rounded"
                          sx={{ width: 36, height: 36, bgcolor: 'background.neutral' }}
                        >
                          <Iconify icon="solar:delivery-bold-duotone" width={20} />
                        </Avatar>
                      </TableCell>

                      <TableCell>
                        <Typography variant="caption" color="text.secondary">
                          #{row.supplierId}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="subtitle2" noWrap>
                          {row.companyName || '—'}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2">{row.name || '—'}</Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2">{row.phone || '—'}</Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" noWrap>
                          {row.emailAddress || '—'}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2">{row.city || '—'}</Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" fontFamily="monospace">
                          {row.gstin || '—'}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Label
                          color={
                            row.status === 'Active' || row.isActive === true ? 'success' : 'default'
                          }
                        >
                          {row.status || (row.isActive ? 'Active' : 'Inactive')}
                        </Label>
                      </TableCell>

                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Tooltip title="Edit Supplier" arrow>
                            <IconButton
                              size="small"
                              onClick={() => handleEditSupplier(row.supplierId)}
                            >
                              <Iconify icon="solar:pen-bold" width={18} />
                            </IconButton>
                          </Tooltip>

                          <Tooltip title="Delete Supplier" arrow>
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => handleDeleteOpen(row)}
                            >
                              <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Scrollbar>

        <TablePagination
          component="div"
          count={filteredSuppliers.length}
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

      {/* ── Delete Confirmation Dialog ────────────────────────────── */}
      <SupplierDeleteDialog
        open={deleteDialogOpen}
        supplierName={activeSupplier?.companyName || activeSupplier?.name}
        onClose={handleDeleteClose}
        onConfirm={handleDeleteConfirm}
        isSubmitting={isDeleting}
      />

      {/* ── Delete All Confirmation Dialog ────────────────────────── */}
      <SupplierDeleteDialog
        open={deleteAllDialogOpen}
        supplierName="ALL records"
        onClose={() => setDeleteAllDialogOpen(false)}
        onConfirm={handleDeleteAllConfirm}
        isSubmitting={isDeletingAll}
      />

      {/* ── Snackbar ──────────────────────────────────────────────── */}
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
