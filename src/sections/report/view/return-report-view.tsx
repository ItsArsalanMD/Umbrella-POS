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
import type { ReturnReportResponse } from 'src/services/reportService';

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

// ----------------------------------------------------------------------

export function ReturnReportView() {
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
  const [reportData, setReportData] = useState<ReturnReportResponse | null>(null);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const fetchReturns = useCallback(async () => {
    try {
      setLoading(true);
      const data = await reportService.getReturnsReport({
        companyId: activeCompanyId,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setReportData(data);
      setPage(0);
    } catch (error) {
      console.error('Failed to load return report:', error);
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId, startDate, endDate]);

  useEffect(() => {
    fetchReturns();
  }, [fetchReturns]);

  const handleExportCSV = () => {
    if (!reportData || reportData.items.length === 0) return;
    const headers = [
      'Return ID',
      'Order ID',
      'Date',
      'Customer',
      'Product Code',
      'Product Name',
      'Qty',
      'Unit Price',
      'Total Refund',
      'Received By',
      'Note',
    ];
    const rows = reportData.items.map((r) => [
      r.returnId,
      r.orderId,
      `"${fDate(r.returnDate)}"`,
      `"${r.customerName || ''}"`,
      `"${r.productId}"`,
      `"${r.productName}"`,
      r.quantity,
      r.retailPrice,
      r.totalRefund,
      `"${r.receivedBy || ''}"`,
      `"${r.note || ''}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `Sales_Returns_Report_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const paginatedItems =
    reportData?.items?.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage) || [];

  return (
    <DashboardContent>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Typography variant="h4">Sales Returns Report</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Audit returned merchandise, customer refunds, and restocked items
          </Typography>
        </div>
        <Button
          variant="contained"
          color="inherit"
          startIcon={<Iconify icon="eva:download-outline" />}
          onClick={handleExportCSV}
          disabled={!reportData || reportData.items.length === 0}
        >
          Export CSV
        </Button>
      </Box>

      {/* Summary KPI Cards */}
      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Total Refund Value
            </Typography>
            <Typography variant="h5" color="error.main" sx={{ mt: 1, fontWeight: 700 }}>
              {formatSar(reportData?.totalRefundAmount || 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Total Units Returned
            </Typography>
            <Typography variant="h5" sx={{ mt: 1, fontWeight: 700 }}>
              {reportData?.totalReturnedQuantity || 0}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Return Transactions
            </Typography>
            <Typography variant="h5" sx={{ mt: 1, fontWeight: 700 }}>
              {reportData?.totalReturnRecords || 0}
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Date Filters */}
      <Card sx={{ p: 2.5, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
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

          <DatePicker
            label="Start Date"
            value={parseDateString(startDate)}
            onChange={(newValue) => setStartDate(formatDateString(newValue))}
            slotProps={{
              textField: {
                size: 'small',
                sx: { width: 180 },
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
                sx: { width: 180 },
              },
            }}
          />
          <Button
            variant="outlined"
            onClick={() => {
              setStartDate('');
              setEndDate('');
            }}
          >
            Reset
          </Button>
        </Box>
      </Card>

      {/* Returns Table */}
      <Card>
        <CardHeader
          title="Returns Log"
          subheader={`Showing ${reportData?.items.length || 0} return records`}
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
                      <TableCell>Return ID</TableCell>
                      <TableCell>Order ID</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell>Customer</TableCell>
                      <TableCell>Product</TableCell>
                      <TableCell align="right">Qty</TableCell>
                      <TableCell align="right">Unit Price</TableCell>
                      <TableCell align="right">Refund Amount</TableCell>
                      <TableCell>Reason / Note</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedItems.length > 0 ? (
                      paginatedItems.map((row) => (
                        <TableRow key={row.returnId} hover>
                          <TableCell sx={{ fontWeight: 600 }}>#{row.returnId}</TableCell>
                          <TableCell>#{row.orderId}</TableCell>
                          <TableCell>{fDate(row.returnDate)}</TableCell>
                          <TableCell>{row.customerName || 'Walk-in'}</TableCell>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {row.productName}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Code: {row.productId}
                            </Typography>
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            {row.quantity}
                          </TableCell>
                          <TableCell align="right">{formatSar(row.retailPrice)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: 'error.main' }}>
                            {formatSar(row.totalRefund)}
                          </TableCell>
                          <TableCell>{row.note || '-'}</TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={9} align="center" sx={{ py: 3 }}>
                          No sales return records found for the selected period.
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
          </>
        )}
      </Card>
    </DashboardContent>
  );
}
