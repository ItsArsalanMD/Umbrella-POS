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
import type { ExpenseRecord } from 'src/services/expense-service';
import type { GeneralDetail } from 'src/sections/general-detail/general-detail-type';

import { useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Table from '@mui/material/Table';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import Snackbar from '@mui/material/Snackbar';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import CardHeader from '@mui/material/CardHeader';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import CircularProgress from '@mui/material/CircularProgress';

import { fDate } from 'src/utils/format-time';
import { parseDateString, formatDateString } from 'src/utils/date-format-helper';

import { DashboardContent } from 'src/layouts/dashboard';
import { companyService } from 'src/services/company-service';
import { expenseService } from 'src/services/expense-service';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { SearchableAutocomplete } from 'src/components/common';

import { getGeneralDetails } from 'src/sections/general-detail/general-detail-service';

import { useAuth } from 'src/auth/auth-context';

import { ExpenseFormDialog } from '../expense-form-dialog';

// ----------------------------------------------------------------------

function formatSar(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return 'SAR 0.00';
  return `SAR ${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function ExpenseManagerView() {
  const { companyId: defaultCompanyId, isSuperAdmin } = useAuth();

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId || 1));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [expenseCategories, setExpenseCategories] = useState<GeneralDetail[]>([]);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const activeCompanyId = isSuperAdmin ? Number(selectedCompanyId) : defaultCompanyId;

  useEffect(() => {
    if (isSuperAdmin) {
      companyService
        .getCompanies()
        .then((list) => setCompaniesList(list))
        .catch(() => setCompaniesList([]));
    }
  }, [isSuperAdmin]);

  const fetchExpenseCategories = useCallback(async () => {
    if (!activeCompanyId || Number.isNaN(Number(activeCompanyId))) {
      setExpenseCategories([]);
      return;
    }
    try {
      const categories = await expenseService.getExpensesCategories(Number(activeCompanyId));
      setExpenseCategories(
        (Array.isArray(categories) ? categories : []).filter((c) => c.isActive !== false) as GeneralDetail[]
      );
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load expense categories.');
    }
  }, [activeCompanyId]);

  useEffect(() => {
    void fetchExpenseCategories();
  }, [fetchExpenseCategories]);

  const [formOpen, setFormOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<ExpenseRecord | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  const fetchExpenses = useCallback(async () => {
    if (!activeCompanyId || Number.isNaN(Number(activeCompanyId))) {
      setExpenses([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');
      const data = await expenseService.getExpenses(activeCompanyId);
      setExpenses(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load expenses list.');
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId]);

  useEffect(() => {
    void fetchExpenses();
  }, [fetchExpenses]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    expenseCategories.forEach((cat) => {
      if (cat.id !== undefined) {
        map.set(String(cat.id), cat.name);
      }
      map.set(cat.name.toLowerCase(), cat.name);
    });
    return map;
  }, [expenseCategories]);

  const displayCategoryName = useCallback(
    (catValue: string | number | undefined | null) => {
      if (catValue === undefined || catValue === null || catValue === '') return '-';
      const strVal = String(catValue);
      return categoryMap.get(strVal) || categoryMap.get(strVal.toLowerCase()) || strVal;
    },
    [categoryMap]
  );

  const filteredExpenses = useMemo(() => {
    const query = search.toLowerCase().trim();
    return expenses.filter((e) => {
      const catName = displayCategoryName(e.category);
      const matchesSearch =
        !query ||
        e.referenceNo?.toLowerCase().includes(query) ||
        e.category?.toLowerCase().includes(query) ||
        catName.toLowerCase().includes(query) ||
        e.note?.toLowerCase().includes(query) ||
        e.createdBy?.toLowerCase().includes(query);

      let matchesCategory = selectedCategory === 'all';
      if (!matchesCategory) {
        const catStr = String(e.category || '');
        const selectedCatName = categoryMap.get(selectedCategory) || selectedCategory;
        matchesCategory =
          catStr === selectedCategory ||
          catStr.toLowerCase() === selectedCategory.toLowerCase() ||
          catName.toLowerCase() === selectedCatName.toLowerCase();
      }

      let matchesDate = true;
      if (startDate) {
        matchesDate = matchesDate && new Date(e.date) >= new Date(startDate);
      }
      if (endDate) {
        matchesDate = matchesDate && new Date(e.date) <= new Date(endDate);
      }

      return matchesSearch && matchesCategory && matchesDate;
    });
  }, [expenses, search, selectedCategory, startDate, endDate, categoryMap, displayCategoryName]);

  const totalAmountSum = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + (e.amount || 0), 0),
    [filteredExpenses]
  );

  const categorySpendMap = useMemo(() => {
    const map = new Map<string, number>();
    expenses.forEach((e) => {
      const name = displayCategoryName(e.category);
      map.set(name, (map.get(name) || 0) + (e.amount || 0));
    });
    return map;
  }, [expenses, displayCategoryName]);

  const topSpendCategory = useMemo(() => {
    let topCat = 'None';
    let maxVal = 0;
    categorySpendMap.forEach((val, key) => {
      if (val > maxVal) {
        maxVal = val;
        topCat = key;
      }
    });
    return { name: topCat, amount: maxVal };
  }, [categorySpendMap]);

  const handleOpenAdd = () => {
    setSelectedExpense(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (exp: ExpenseRecord) => {
    setSelectedExpense(exp);
    setFormOpen(true);
  };

  const handleOpenDelete = (id: number) => {
    setDeletingId(id);
    setDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingId) return;
    try {
      setDeleting(true);
      await expenseService.deleteExpense(deletingId, activeCompanyId);
      setDeleteOpen(false);
      setDeletingId(null);
      void fetchExpenses();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to delete expense entry.');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCSV = () => {
    if (filteredExpenses.length === 0) return;
    const headers = [
      'ID',
      'Date',
      'Reference No',
      'Category',
      'Amount (SAR)',
      'Note',
      'Created By',
      'Log DateTime',
    ];
    const rows = filteredExpenses.map((e) => [
      e.id,
      `"${fDate(e.date)}"`,
      `"${e.referenceNo}"`,
      `"${displayCategoryName(e.category)}"`,
      e.amount,
      `"${e.note || ''}"`,
      `"${e.createdBy || ''}"`,
      `"${fDate(e.logDateTime)}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Expenses_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const paginatedItems = filteredExpenses.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  return (
    <DashboardContent maxWidth="xl">
      <Box
        sx={{
          mb: 3,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <div>
          <Typography variant="h4">Expenses Management</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Track business operating costs, VAT input receipts, and vendor payments (SAR)
          </Typography>
        </div>

        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button
            variant="outlined"
            color="primary"
            startIcon={<Iconify icon="eva:download-outline" />}
            onClick={handleExportCSV}
            disabled={filteredExpenses.length === 0}
          >
            Export CSV
          </Button>

          <Button
            variant="contained"
            color="primary"
            startIcon={<Iconify icon="solar:add-circle-bold" />}
            onClick={handleOpenAdd}
          >
            Record Expense
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* KPI Cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }} alignItems="stretch">
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card
            sx={{
              p: 2.5,
              textAlign: 'center',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Typography variant="body2" color="text.secondary">
              Total Operating Expenses
            </Typography>
            <Typography variant="h4" color="error.main" sx={{ mt: 1, fontWeight: 800 }}>
              {formatSar(totalAmountSum)}
            </Typography>
            <Typography variant="caption" sx={{ minHeight: 18, display: 'block', mt: 0.5 }}>
              &nbsp;
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card
            sx={{
              p: 2.5,
              textAlign: 'center',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Typography variant="body2" color="text.secondary">
              Recorded Transactions
            </Typography>
            <Typography variant="h4" sx={{ mt: 1, fontWeight: 800 }}>
              {filteredExpenses.length}
            </Typography>
            <Typography variant="caption" sx={{ minHeight: 18, display: 'block', mt: 0.5 }}>
              &nbsp;
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card
            sx={{
              p: 2.5,
              textAlign: 'center',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Typography variant="body2" color="text.secondary">
              Highest Expense Category
            </Typography>
            <Typography
              variant="h5"
              color="warning.main"
              sx={{ mt: 1, fontWeight: 700, lineHeight: 1.3 }}
            >
              {topSpendCategory.name}
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ minHeight: 18, display: 'block', mt: 0.5 }}
            >
              ({formatSar(topSpendCategory.amount)})
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Filters Toolbar */}
      <Card sx={{ p: 2.5, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          {isSuperAdmin && (
            <Box sx={{ width: 240 }}>
              <SearchableAutocomplete
                label="Select Company (Tenant)"
                placeholder="Search tenant..."
                options={companiesList}
                value={selectedCompanyId}
                onChange={(val) => {
                  setSelectedCompanyId(val ? String(val) : '');
                  setPage(0);
                }}
                getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
                getOptionValue={(comp) => String(comp.companyId)}
                clearable={false}
              />
            </Box>
          )}

          <TextField
            size="small"
            placeholder="Search reference, note or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ width: 260 }}
          />

          <Box sx={{ width: 220 }}>
            <SearchableAutocomplete
              label="Category"
              placeholder="All Categories"
              options={[{ id: 'all', name: 'All Categories' }, ...expenseCategories]}
              value={selectedCategory}
              onChange={(val) => setSelectedCategory(val || 'all')}
              getOptionLabel={(cat) => cat.name}
              getOptionValue={(cat) => String(cat.id ?? cat.name)}
              clearable={false}
            />
          </Box>

          <DatePicker
            label="Start Date"
            value={parseDateString(startDate)}
            onChange={(newValue) => setStartDate(formatDateString(newValue))}
            slotProps={{
              textField: {
                size: 'small',
                sx: { width: 170 },
              },
            }}
          />

          <DatePicker
            label="End Date"
            value={parseDateString(endDate)}
            onChange={(newValue) => setEndDate(formatDateString(newValue))}
            slotProps={{
              textField: {
                size: 'small',
                sx: { width: 170 },
              },
            }}
          />

          <Button
            variant="outlined"
            color="primary"
            sx={{ height: 40 }}
            onClick={() => {
              setSearch('');
              setSelectedCategory('all');
              setStartDate('');
              setEndDate('');
            }}
          >
            Reset
          </Button>
        </Box>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader
          title="Expense Audit Log"
          subheader={`Showing ${filteredExpenses.length} entries`}
        />

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Scrollbar>
              <TableContainer sx={{ minWidth: 800 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Ref #</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell>Category</TableCell>
                      <TableCell align="right">Amount (SAR)</TableCell>
                      <TableCell>Description / Note</TableCell>
                      <TableCell align="center">Attachment</TableCell>
                      <TableCell>Created By</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedItems.length > 0 ? (
                      paginatedItems.map((row) => (
                        <TableRow key={row.id} hover>
                          <TableCell sx={{ fontWeight: 700 }}>{row.referenceNo}</TableCell>
                          <TableCell>{fDate(row.date)}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>
                            {displayCategoryName(row.category)}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 800, color: 'error.main' }}>
                            {formatSar(row.amount)}
                          </TableCell>
                          <TableCell sx={{ color: row.note ? 'text.primary' : 'text.secondary' }}>
                            {row.note || '-'}
                          </TableCell>
                          <TableCell align="center">
                            {row.attachment ? (
                              <Tooltip title={`Download ${row.attachment}`}>
                                <IconButton
                                  size="small"
                                  color="primary"
                                  component="a"
                                  href={expenseService.getAttachmentUrl(row.id, activeCompanyId)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <Iconify icon="solar:paperclip-bold-duotone" width={20} />
                                </IconButton>
                              </Tooltip>
                            ) : (
                              <Typography variant="caption" color="text.disabled">
                                -
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell>{row.createdBy || 'Admin'}</TableCell>
                          <TableCell align="right">
                            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                              <Tooltip title="Edit Expense">
                                <IconButton
                                  size="small"
                                  color="primary"
                                  onClick={() => handleOpenEdit(row)}
                                >
                                  <Iconify icon="solar:pen-bold" width={18} />
                                </IconButton>
                              </Tooltip>

                              <Tooltip title="Delete Expense">
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={() => handleOpenDelete(row.id)}
                                >
                                  <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                          <Typography color="text.secondary">No expense records found.</Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Scrollbar>

            <TablePagination
              component="div"
              count={filteredExpenses.length}
              page={page}
              onPageChange={(_, newPage) => setPage(newPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[5, 10, 25, 50]}
            />
          </>
        )}
      </Card>

      <ExpenseFormDialog
        open={formOpen}
        expense={selectedExpense}
        categories={expenseCategories}
        companyId={activeCompanyId || undefined}
        onClose={() => setFormOpen(false)}
        onSuccess={(msg, severity) => {
          if (msg) showSnackbar(msg, severity || 'success');
          void fetchExpenses();
          void fetchExpenseCategories();
        }}
      />

      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <DialogTitle>Delete Expense Entry?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Are you sure you want to permanently delete this expense record? This action cannot be
            undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteOpen(false)} variant="outlined" color="inherit">
            Cancel
          </Button>
          <Button
            onClick={handleConfirmDelete}
            variant="contained"
            color="error"
            disabled={deleting}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>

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
