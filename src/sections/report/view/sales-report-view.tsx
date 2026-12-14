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
import type { SalesReportResponse } from 'src/services/reportService';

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
import TextField from '@mui/material/TextField';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import CircularProgress from '@mui/material/CircularProgress';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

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

// ----------------------------------------------------------------------

export function SalesReportView() {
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
  const [period, setPeriod] = useState<'monthly' | 'quarterly' | 'yearly' | 'custom' | ''>('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [paymentType, setPaymentType] = useState('');
  const [reportData, setReportData] = useState<SalesReportResponse | null>(null);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      const data = await reportService.getSalesReport({
        companyId: activeCompanyId,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        paymentType: paymentType || undefined,
      });
      setReportData(data);
      setPage(0);
    } catch (error) {
      console.error('Failed to load sales report:', error);
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId, startDate, endDate, paymentType]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExportCSV = () => {
    if (!reportData || reportData.orders.length === 0) return;
    const headers = [
      'Order Number',
      'Date',
      'Customer',
      'Payment Mode',
      'Total Amount',
      'Discount',
      'Tax',
      'Profit',
      'Paid',
      'Due',
    ];
    const rows = reportData.orders.map((o) => [
      `"${o.orderNumber}"`,
      `"${fDate(o.orderDate)}"`,
      `"${o.customerName}"`,
      `"${o.paymentType}"`,
      o.totalPayable,
      o.totalDiscount,
      o.totalTax,
      o.profit,
      o.paidAmount,
      o.dueAmount,
    ]);

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Sales_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const paginatedOrders =
    reportData?.orders?.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage) || [];

  return (
    <DashboardContent>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4">Sales Report</Typography>
        <Button
          variant="contained"
          color="inherit"
          startIcon={<Iconify icon="eva:download-outline" />}
          onClick={handleExportCSV}
          disabled={!reportData || reportData.orders.length === 0}
        >
          Export CSV
        </Button>
      </Box>

      {/* Summary KPI Cards */}
      <Grid data-tour="reports-kpis" container spacing={2.5} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Total Revenue
            </Typography>
            <Typography variant="h5" sx={{ mt: 1, fontWeight: 700 }}>
              {formatSar(reportData?.totalSalesAmount || 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Total Orders
            </Typography>
            <Typography variant="h5" sx={{ mt: 1, fontWeight: 700 }}>
              {reportData?.totalOrders || 0}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Total VAT (15%)
            </Typography>
            <Typography variant="h5" color="warning.main" sx={{ mt: 1, fontWeight: 700 }}>
              {formatSar(reportData?.totalTaxAmount || 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Total Discounts
            </Typography>
            <Typography variant="h5" color="error.main" sx={{ mt: 1, fontWeight: 700 }}>
              {formatSar(reportData?.totalDiscountAmount || 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Total Profit
            </Typography>
            <Typography variant="h5" color="success.main" sx={{ mt: 1, fontWeight: 700 }}>
              {formatSar(reportData?.totalProfitAmount || 0)}
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Filter Toolbar */}
      <Card sx={{ p: 2.5, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          {isSuperAdmin && (
            <Box sx={{ minWidth: 200 }}>
              <SearchableAutocomplete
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
                sx={{ minWidth: 200 }}
              />
            </Box>
          )}

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
              Sales Period
            </Typography>
            <ToggleButtonGroup
              size="small"
              value={period}
              exclusive
              onChange={(_, val) => {
                setPeriod(val || '');
                if (val && val !== 'custom') {
                  const now = new Date();
                  if (val === 'monthly') {
                    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
                      .toISOString()
                      .split('T')[0];
                    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0)
                      .toISOString()
                      .split('T')[0];
                    setStartDate(firstDay);
                    setEndDate(lastDay);
                  } else if (val === 'quarterly') {
                    const qMonth = Math.floor(now.getMonth() / 3) * 3;
                    const firstDay = new Date(now.getFullYear(), qMonth, 1)
                      .toISOString()
                      .split('T')[0];
                    const lastDay = new Date(now.getFullYear(), qMonth + 3, 0)
                      .toISOString()
                      .split('T')[0];
                    setStartDate(firstDay);
                    setEndDate(lastDay);
                  } else if (val === 'yearly') {
                    const firstDay = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
                    const lastDay = new Date(now.getFullYear(), 11, 31).toISOString().split('T')[0];
                    setStartDate(firstDay);
                    setEndDate(lastDay);
                  }
                }
              }}
              color="primary"
            >
              <ToggleButton value="monthly">Monthly</ToggleButton>
              <ToggleButton value="quarterly">Quarterly</ToggleButton>
              <ToggleButton value="yearly">Yearly</ToggleButton>
              <ToggleButton value="custom">Custom</ToggleButton>
            </ToggleButtonGroup>
          </Box>

          <DatePicker
            label="Start Date"
            value={parseDateString(startDate)}
            onChange={(newValue) => {
              setStartDate(formatDateString(newValue));
              setPeriod('custom');
            }}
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
            onChange={(newValue) => {
              setEndDate(formatDateString(newValue));
              setPeriod('custom');
            }}
            slotProps={{
              textField: {
                size: 'small',
                sx: { width: 170 },
              },
            }}
          />
          <TextField
            label="Payment Mode"
            size="small"
            placeholder="e.g. Cash, Card, Bank Transfer"
            value={paymentType}
            onChange={(e) => setPaymentType(e.target.value)}
            sx={{ width: 170 }}
          />
          <Button
            variant="outlined"
            sx={{ height: 40 }}
            onClick={() => {
              setPeriod('');
              setStartDate('');
              setEndDate('');
              setPaymentType('');
            }}
          >
            Reset
          </Button>
        </Box>
      </Card>

      {/* Orders Table */}
      <Card>
        <CardHeader
          title="Sales Transactions"
          subheader={`Showing ${reportData?.orders.length || 0} order records`}
        />
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Scrollbar>
              <TableContainer sx={{ minWidth: 800 }}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Order #</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell>Customer</TableCell>
                      <TableCell>Payment Mode</TableCell>
                      <TableCell align="right">Items</TableCell>
                      <TableCell align="right">Discount</TableCell>
                      <TableCell align="right">Tax</TableCell>
                      <TableCell align="right">Total Payable</TableCell>
                      <TableCell align="right">Profit</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedOrders.length > 0 ? (
                      paginatedOrders.map((row) => (
                        <TableRow key={row.orderId} hover>
                          <TableCell sx={{ fontWeight: 600 }}>{row.orderNumber}</TableCell>
                          <TableCell>{fDate(row.orderDate)}</TableCell>
                          <TableCell>{row.customerName}</TableCell>
                          <TableCell>
                            <Label color="info">{row.paymentType || 'Cash'}</Label>
                          </TableCell>
                          <TableCell align="right">{row.itemsCount}</TableCell>
                          <TableCell align="right">{formatSar(row.totalDiscount)}</TableCell>
                          <TableCell align="right">{formatSar(row.totalTax)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            {formatSar(row.totalPayable)}
                          </TableCell>
                          <TableCell align="right" sx={{ color: 'success.main', fontWeight: 600 }}>
                            {formatSar(row.profit)}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={9} align="center" sx={{ py: 3 }}>
                          No sales transactions found for the selected period.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Scrollbar>

            <TablePagination
              component="div"
              count={reportData?.orders?.length || 0}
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
    </DashboardContent>
  );
}
