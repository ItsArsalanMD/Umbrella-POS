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
import type { ExpenseReportResponse } from 'src/services/reportService';

import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';
import CardHeader from '@mui/material/CardHeader';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import CircularProgress from '@mui/material/CircularProgress';

import { fDate } from 'src/utils/format-time';
import { parseDateString, formatDateString } from 'src/utils/date-format-helper';

import { DashboardContent } from 'src/layouts/dashboard';
import { reportService } from 'src/services/reportService';
import { type Company, companyService } from 'src/services/company-service';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';

import { formatSar } from '../format-sar';

export function ExpenseReportView() {
  const { companyId: defaultCompanyId, role: userRole } = useAuth();
  const isSuperAdmin = userRole === 'SuperAdmin';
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

  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reportData, setReportData] = useState<ExpenseReportResponse | null>(null);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      const data = await reportService.getExpenseReport({
        companyId: activeCompanyId,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setReportData(data);
      setPage(0);
    } catch (error) {
      console.error('Failed to load expense report:', error);
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId, startDate, endDate]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExportCSV = () => {
    if (!reportData || reportData.items.length === 0) return;
    const headers = ['ID', 'Date', 'Expense Category', 'Amount (SAR)', 'Remarks / Notes'];
    const rows = reportData.items.map((e) => [
      e.id,
      `"${fDate(e.date)}"`,
      `"${e.category}"`,
      e.amount,
      `"${e.remarks || '-'}"`,
    ]);

    // Append Total Row
    rows.push(['-', 'Total Expense', '-', reportData.totalExpenseAmount, '-']);

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Expense_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const paginatedItems =
    reportData?.items?.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage) || [];

  return (
    <DashboardContent>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4">Expense Report</Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<Iconify icon="solar:export-bold" />}
          onClick={handleExportCSV}
          disabled={!reportData || reportData.items.length === 0}
        >
          Export Excel / CSV
        </Button>
      </Box>

      {/* KPI Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Card sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle2" color="text.secondary">
              Total Expenses
            </Typography>
            <Typography variant="h4" sx={{ color: 'error.main', mt: 1, fontWeight: 700 }}>
              {formatSar(reportData?.totalExpenseAmount ?? 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Card sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle2" color="text.secondary">
              Total Expense Vouchers
            </Typography>
            <Typography variant="h4" sx={{ color: 'info.main', mt: 1, fontWeight: 700 }}>
              {reportData?.totalRecordsCount ?? 0}
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Date Filters */}
      <Card sx={{ mb: 3, p: 2.5 }}>
        <Grid container spacing={2} alignItems="center">
          {isSuperAdmin && (
            <Grid size={{ xs: 12, sm: 4 }}>
              <SearchableAutocomplete
                fullWidth
                size="small"
                label="Select Company (Tenant)"
                placeholder="Search company..."
                options={companiesList}
                value={selectedCompanyId}
                onChange={(val) => {
                  setSelectedCompanyId(String(val || ''));
                }}
                getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
                getOptionValue={(comp) => String(comp.companyId)}
              />
            </Grid>
          )}

          <Grid size={{ xs: 12, sm: isSuperAdmin ? 4 : 6 }}>
            <DatePicker
              label="Start Date"
              value={parseDateString(startDate)}
              onChange={(newValue) => setStartDate(formatDateString(newValue))}
              slotProps={{
                textField: {
                  fullWidth: true,
                  size: 'small',
                },
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: isSuperAdmin ? 4 : 6 }}>
            <DatePicker
              label="End Date"
              value={parseDateString(endDate)}
              onChange={(newValue) => setEndDate(formatDateString(newValue))}
              slotProps={{
                textField: {
                  fullWidth: true,
                  size: 'small',
                },
              }}
            />
          </Grid>
        </Grid>
      </Card>

      {/* Data Table */}
      <Card>
        <CardHeader title="Expense Voucher Records" sx={{ mb: 2 }} />
        <Scrollbar>
          <TableContainer sx={{ minWidth: 700 }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: 'background.neutral' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700, width: 70 }}>#</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Expense Category</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    Amount
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Remarks / Notes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 5 }}>
                      <CircularProgress />
                    </TableCell>
                  </TableRow>
                ) : paginatedItems.length > 0 ? (
                  paginatedItems.map((row, idx) => (
                    <TableRow key={row.id || idx} hover>
                      <TableCell sx={{ fontWeight: 600 }}>#{row.id}</TableCell>
                      <TableCell>{fDate(row.date)}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.category}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: 'error.main' }}>
                        {formatSar(row.amount)}
                      </TableCell>
                      <TableCell color="text.secondary">{row.remarks || '-'}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                      No expense records found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Scrollbar>

        <TablePagination
          component="div"
          count={reportData?.items?.length || 0}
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
    </DashboardContent>
  );
}
