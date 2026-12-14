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
import type { DayWisePurchaseReportResponse } from 'src/services/reportService';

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

export function DayWisePurchaseReportView() {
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
  const [reportData, setReportData] = useState<DayWisePurchaseReportResponse | null>(null);

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      const data = await reportService.getDayWisePurchaseReport({
        companyId: activeCompanyId,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setReportData(data);
    } catch (error) {
      console.error('Failed to load day-wise purchase report:', error);
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId, startDate, endDate]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExportCSV = () => {
    if (!reportData || reportData.groupedByDate.length === 0) return;

    const headers = [
      'Date',
      'Supplier',
      'Purchase Invoice No',
      'Item Code',
      'HSN',
      'Product Name',
      'Qty',
      'Rate (SAR)',
      '15% VAT Amount (SAR)',
      'Total (SAR)',
    ];
    const rows: (string | number)[][] = [];

    reportData.groupedByDate.forEach((grp) => {
      grp.items.forEach((item) => {
        rows.push([
          `"${fDate(item.date)}"`,
          `"${item.supplier}"`,
          `"${item.purchaseInvoiceNo}"`,
          `"${item.itemCode}"`,
          `"${item.hsn || '-'}"`,
          `"${item.productName}"`,
          item.qty,
          item.rate,
          item.gstAmount,
          item.total,
        ]);
      });
      // Add Date Group Subtotal row
      rows.push([
        'Subtotal for ' + grp.date,
        '-',
        '-',
        '-',
        '-',
        '-',
        '-',
        '-',
        grp.groupGstTotal,
        grp.groupTotal,
      ]);
    });

    // Add Grand Total row
    rows.push([
      'GRAND TOTAL',
      '-',
      '-',
      '-',
      '-',
      '-',
      reportData.totalQuantity,
      '-',
      reportData.totalGstAmount,
      reportData.totalPurchaseAmount,
    ]);

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `Daywise_Purchase_Report_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <DashboardContent>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4">Day-wise Purchase Report</Typography>
          <Typography variant="body2" color="text.secondary">
            Purchases intake grouped by transaction date with 15% VAT breakdown
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="primary"
          startIcon={<Iconify icon="solar:export-bold" />}
          onClick={handleExportCSV}
          disabled={!reportData || reportData.groupedByDate.length === 0}
        >
          Export Excel / CSV
        </Button>
      </Box>

      {/* KPI Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle2" color="text.secondary">
              Total Purchase Value
            </Typography>
            <Typography variant="h4" sx={{ color: 'primary.main', mt: 1, fontWeight: 700 }}>
              {formatSar(reportData?.totalPurchaseAmount ?? 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle2" color="text.secondary">
              Total Input VAT (15%)
            </Typography>
            <Typography variant="h4" sx={{ color: 'warning.main', mt: 1, fontWeight: 700 }}>
              {formatSar(reportData?.totalGstAmount ?? 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle2" color="text.secondary">
              Total Units Purchased
            </Typography>
            <Typography variant="h4" sx={{ color: 'info.main', mt: 1, fontWeight: 700 }}>
              {reportData?.totalQuantity ?? 0} Pcs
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

      {/* Grouped Data Table */}
      <Card>
        <CardHeader title="Purchases Grouped by Date" sx={{ mb: 2 }} />
        <Scrollbar>
          <TableContainer sx={{ minWidth: 900 }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: 'background.neutral' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Supplier</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Invoice No</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Item Code</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>HSN</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Product Name</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    Qty
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    Rate
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    VAT Amt (15%)
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    Total
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={10} align="center" sx={{ py: 5 }}>
                      <CircularProgress />
                    </TableCell>
                  </TableRow>
                ) : reportData && reportData.groupedByDate.length > 0 ? (
                  reportData.groupedByDate.map((grp) => (
                    <>
                      {/* Date Group Header Row */}
                      <TableRow key={`grp-${grp.date}`} sx={{ bgcolor: 'background.neutral' }}>
                        <TableCell
                          colSpan={8}
                          sx={{ fontWeight: 800, color: 'primary.main', py: 1 }}
                        >
                          📅 Date: {fDate(grp.date)} ({grp.items.length} items)
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, color: 'primary.main' }}>
                          VAT: {formatSar(grp.groupGstTotal)}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, color: 'primary.main' }}>
                          Total: {formatSar(grp.groupTotal)}
                        </TableCell>
                      </TableRow>

                      {/* Items under date */}
                      {grp.items.map((item, idx) => (
                        <TableRow key={`${grp.date}-${idx}`} hover>
                          <TableCell sx={{ color: 'text.secondary', fontSize: 12 }}>
                            {fDate(item.date)}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{item.supplier}</TableCell>
                          <TableCell sx={{ fontFamily: 'monospace' }}>
                            {item.purchaseInvoiceNo}
                          </TableCell>
                          <TableCell sx={{ fontFamily: 'monospace' }}>{item.itemCode}</TableCell>
                          <TableCell>{item.hsn || '-'}</TableCell>
                          <TableCell sx={{ fontWeight: 500 }}>{item.productName}</TableCell>
                          <TableCell align="right">{item.qty}</TableCell>
                          <TableCell align="right">{formatSar(item.rate)}</TableCell>
                          <TableCell align="right" sx={{ color: 'text.secondary' }}>
                            {formatSar(item.gstAmount)}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            {formatSar(item.total)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={10} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                      No purchase records found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Scrollbar>
      </Card>
    </DashboardContent>
  );
}
