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
import type { CustomerReportResponse } from 'src/services/reportService';

import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CardHeader from '@mui/material/CardHeader';
import TableContainer from '@mui/material/TableContainer';
import InputAdornment from '@mui/material/InputAdornment';
import TablePagination from '@mui/material/TablePagination';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';

import { fDate } from 'src/utils/format-time';
import { parseDateString, formatDateString } from 'src/utils/date-format-helper';

import { DashboardContent } from 'src/layouts/dashboard';
import { reportService } from 'src/services/reportService';
import { type Company, companyService } from 'src/services/company-service';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';

import { formatSar } from '../format-sar';

export function CustomerReportView() {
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
  const [search, setSearch] = useState('');
  const [hasDueOnly, setHasDueOnly] = useState(false);
  const [reportData, setReportData] = useState<CustomerReportResponse | null>(null);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      const data = await reportService.getCustomerReport({
        companyId: activeCompanyId,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        search: search.trim() || undefined,
        hasDueOnly: hasDueOnly || undefined,
      });
      setReportData(data);
      setPage(0);
    } catch (error) {
      console.error('Failed to load customer report:', error);
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId, startDate, endDate, search, hasDueOnly]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExportCSV = () => {
    if (!reportData || reportData.items.length === 0) return;
    const headers = [
      'Customer ID',
      'Customer Name',
      'Phone',
      'Email',
      'City',
      'VAT Number',
      'Status',
      'Total Orders',
      'Total Sales (SAR)',
      'Paid Amount (SAR)',
      'Due Balance (SAR)',
      'Last Order Date',
    ];
    const rows = reportData.items.map((c) => [
      c.customerId,
      `"${c.customerName}"`,
      `"${c.phone || '-'}"`,
      `"${c.emailAddress || '-'}"`,
      `"${c.city || '-'}"`,
      `"${c.gstin || '-'}"`,
      `"${c.status}"`,
      c.totalOrders,
      c.totalSales,
      c.totalPaid,
      c.totalDue,
      `"${c.lastOrderDate ? fDate(c.lastOrderDate) : '-'}"`,
    ]);

    // Total row
    rows.push([
      '-',
      'Total',
      '-',
      '-',
      '-',
      '-',
      '-',
      reportData.items.reduce((acc, i) => acc + i.totalOrders, 0),
      reportData.totalSalesAmount,
      reportData.totalPaidAmount,
      reportData.totalDueAmount,
      '-',
    ]);

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Customer_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const paginatedItems =
    reportData?.items?.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage) || [];

  return (
    <DashboardContent>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4">Customer Report</Typography>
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
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle2" color="text.secondary">
              Total Customers
            </Typography>
            <Typography variant="h4" sx={{ color: 'primary.main', mt: 1, fontWeight: 700 }}>
              {reportData?.totalCustomers ?? 0}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle2" color="text.secondary">
              Total Sales Volume
            </Typography>
            <Typography variant="h4" sx={{ color: 'info.main', mt: 1, fontWeight: 700 }}>
              {formatSar(reportData?.totalSalesAmount ?? 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle2" color="text.secondary">
              Total Collected (Paid)
            </Typography>
            <Typography variant="h4" sx={{ color: 'success.main', mt: 1, fontWeight: 700 }}>
              {formatSar(reportData?.totalPaidAmount ?? 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle2" color="text.secondary">
              Total Outstanding Due
            </Typography>
            <Typography variant="h4" sx={{ color: 'error.main', mt: 1, fontWeight: 700 }}>
              {formatSar(reportData?.totalDueAmount ?? 0)}
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Filter Toolbar */}
      <Card sx={{ mb: 3, p: 2.5 }}>
        <Grid container spacing={2} alignItems="center">
          {isSuperAdmin && (
            <Grid size={{ xs: 12, sm: 3 }}>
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

          <Grid size={{ xs: 12, sm: isSuperAdmin ? 3 : 4 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search Name, Phone, City, VAT Number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Iconify icon="solar:magnifer-linear" sx={{ color: 'text.disabled' }} />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <DatePicker
              label="Orders From Date"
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
          <Grid size={{ xs: 12, sm: 3 }}>
            <DatePicker
              label="Orders To Date"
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
          <Grid size={{ xs: 12, sm: 2 }} display="flex" alignItems="center">
            <FormControlLabel
              control={
                <Switch
                  checked={hasDueOnly}
                  onChange={(e) => setHasDueOnly(e.target.checked)}
                  color="error"
                />
              }
              label={
                <Typography variant="body2" fontWeight={600}>
                  Due Only
                </Typography>
              }
            />
          </Grid>
        </Grid>
      </Card>

      {/* Report Data Table */}
      <Card>
        <CardHeader title="Customer Accounts & Sales Breakdown" sx={{ mb: 2 }} />
        <Scrollbar>
          <TableContainer sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ '& th, & td': { px: 1 } }}>
              <TableHead sx={{ bgcolor: 'background.neutral' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>#</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Customer Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Contact Info</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>City</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>VAT Number</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700 }}>
                    Orders
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    Total Sales
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    Total Paid
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    Due Balance
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Last Order Date</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700 }}>
                    Status
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={11} align="center" sx={{ py: 5 }}>
                      <CircularProgress />
                    </TableCell>
                  </TableRow>
                ) : paginatedItems.length > 0 ? (
                  paginatedItems.map((row, idx) => (
                    <TableRow key={row.customerId || idx} hover>
                      <TableCell sx={{ fontWeight: 600 }}>{row.customerId}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.customerName}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                          <Typography variant="body2">{row.phone || '-'}</Typography>
                          {row.emailAddress && (
                            <Typography variant="caption" color="text.secondary">
                              {row.emailAddress}
                            </Typography>
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>{row.city || '-'}</TableCell>
                      <TableCell sx={{ fontFamily: 'monospace' }}>{row.gstin || '-'}</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 700 }}>
                        {row.totalOrders}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>
                        {formatSar(row.totalSales)}
                      </TableCell>
                      <TableCell align="right" sx={{ color: 'success.main', fontWeight: 600 }}>
                        {formatSar(row.totalPaid)}
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{
                          fontWeight: 700,
                          color: row.totalDue > 0 ? 'error.main' : 'text.secondary',
                        }}
                      >
                        {formatSar(row.totalDue)}
                      </TableCell>
                      <TableCell>{row.lastOrderDate ? fDate(row.lastOrderDate) : '-'}</TableCell>
                      <TableCell align="center">
                        <Label
                          color={row.status.toLowerCase() === 'active' ? 'success' : 'default'}
                        >
                          {row.status}
                        </Label>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={11} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                      No customer records found matching filters.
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
