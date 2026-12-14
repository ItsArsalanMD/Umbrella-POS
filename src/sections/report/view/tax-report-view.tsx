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
import type { TaxReportResponse } from 'src/services/reportService';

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

export function TaxReportView() {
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
  const [reportData, setReportData] = useState<TaxReportResponse | null>(null);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const fetchTaxReport = useCallback(async () => {
    try {
      setLoading(true);
      const data = await reportService.getTaxReport({
        companyId: activeCompanyId,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setReportData(data);
      setPage(0);
    } catch (error) {
      console.error('Failed to load tax report:', error);
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId, startDate, endDate]);

  useEffect(() => {
    fetchTaxReport();
  }, [fetchTaxReport]);

  const handleExportCSV = () => {
    if (!reportData || reportData.items.length === 0) return;
    const headers = [
      'Order #',
      'Date',
      'Customer',
      'Taxable Amount (SAR)',
      '15% VAT (SAR)',
      'CGST',
      'SGST',
      'IGST',
      'Cess',
      'Total Tax (SAR)',
      'Grand Total (SAR)',
    ];
    const rows = reportData.items.map((i) => [
      `"${i.orderNumber}"`,
      `"${fDate(i.orderDate)}"`,
      `"${i.customerName}"`,
      i.taxableAmount,
      i.vat || 0,
      i.cgst,
      i.sgst,
      i.igst,
      i.cess,
      i.totalTax,
      i.totalPayable,
    ]);

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `VAT_Tax_Report_${new Date().toISOString().slice(0, 10)}.csv`);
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
          <Typography variant="h4">15% VAT / Tax Report</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Detailed breakdown of 15% Saudi VAT and legacy tax liabilities (SAR)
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

      {/* Tax KPI Cards */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, textAlign: 'center', height: '100%' }}>
            <Typography variant="caption" color="text.secondary">
              Taxable Turnover
            </Typography>
            <Typography variant="subtitle1" sx={{ mt: 0.5, fontWeight: 700 }}>
              {formatSar(reportData?.totalTaxableAmount || 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, textAlign: 'center', height: '100%' }}>
            <Typography variant="caption" color="text.secondary">
              Total CGST
            </Typography>
            <Typography variant="subtitle1" color="info.main" sx={{ mt: 0.5, fontWeight: 700 }}>
              {formatSar(reportData?.totalCGST || 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, textAlign: 'center', height: '100%' }}>
            <Typography variant="caption" color="text.secondary">
              Total SGST
            </Typography>
            <Typography variant="subtitle1" color="info.main" sx={{ mt: 0.5, fontWeight: 700 }}>
              {formatSar(reportData?.totalSGST || 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, textAlign: 'center', height: '100%' }}>
            <Typography variant="caption" color="text.secondary">
              Total IGST
            </Typography>
            <Typography variant="subtitle1" color="primary.main" sx={{ mt: 0.5, fontWeight: 700 }}>
              {formatSar(reportData?.totalIGST || 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, textAlign: 'center', height: '100%' }}>
            <Typography variant="caption" color="text.secondary">
              Total 15% VAT
            </Typography>
            <Typography
              variant="subtitle1"
              color="secondary.main"
              sx={{ mt: 0.5, fontWeight: 700 }}
            >
              {formatSar(reportData?.totalVAT || 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, textAlign: 'center', height: '100%' }}>
            <Typography variant="caption" color="text.secondary">
              Total Cess
            </Typography>
            <Typography variant="subtitle1" color="warning.main" sx={{ mt: 0.5, fontWeight: 700 }}>
              {formatSar(reportData?.totalCess || 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, textAlign: 'center', height: '100%', bgcolor: 'primary.lighter' }}>
            <Typography variant="caption" color="primary.darker" fontWeight={600}>
              Total Tax
            </Typography>
            <Typography
              variant="subtitle1"
              color="primary.darker"
              sx={{ mt: 0.5, fontWeight: 700 }}
            >
              {formatSar(reportData?.grandTotalTax || 0)}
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

      {/* Tax Table */}
      <Card>
        <CardHeader
          title="Tax Invoices Summary"
          subheader={`Showing ${reportData?.items.length || 0} invoice records`}
        />
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Scrollbar>
              <TableContainer sx={{ minWidth: 900 }}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Order #</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell>Customer</TableCell>
                      <TableCell>Tax Mode</TableCell>
                      <TableCell align="right">Taxable Amt</TableCell>
                      <TableCell align="right">CGST</TableCell>
                      <TableCell align="right">SGST</TableCell>
                      <TableCell align="right">IGST</TableCell>
                      <TableCell align="right">15% VAT</TableCell>
                      <TableCell align="right">Cess</TableCell>
                      <TableCell align="right">Total Tax</TableCell>
                      <TableCell align="right">Grand Total</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedItems.length > 0 ? (
                      paginatedItems.map((row) => (
                        <TableRow key={row.orderId} hover>
                          <TableCell sx={{ fontWeight: 600 }}>{row.orderNumber}</TableCell>
                          <TableCell>{fDate(row.orderDate)}</TableCell>
                          <TableCell>{row.customerName}</TableCell>
                          <TableCell>{row.taxType || 'VAT'}</TableCell>
                          <TableCell align="right">{formatSar(row.taxableAmount)}</TableCell>
                          <TableCell align="right">{formatSar(row.cgst)}</TableCell>
                          <TableCell align="right">{formatSar(row.sgst)}</TableCell>
                          <TableCell align="right">{formatSar(row.igst)}</TableCell>
                          <TableCell align="right">{formatSar(row.vat || 0)}</TableCell>
                          <TableCell align="right">{formatSar(row.cess)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 600, color: 'warning.main' }}>
                            {formatSar(row.totalTax)}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            {formatSar(row.totalPayable)}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={12} align="center" sx={{ py: 3 }}>
                          No tax records found for the selected period.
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
