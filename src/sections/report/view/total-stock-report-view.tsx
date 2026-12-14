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
import type { TotalStockReportResponse } from 'src/services/reportService';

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
import Typography from '@mui/material/Typography';
import CardHeader from '@mui/material/CardHeader';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';

import { DashboardContent } from 'src/layouts/dashboard';
import { orderService } from 'src/services/order-service';
import { reportService } from 'src/services/reportService';
import { type Company, companyService } from 'src/services/company-service';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';

import { formatSar } from '../format-sar';

export function TotalStockReportView() {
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
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [reportData, setReportData] = useState<TotalStockReportResponse | null>(null);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => {
    orderService
      .getProducts(activeCompanyId)
      .then((res) => {
        const cats = Array.from(
          new Set(res.map((p) => p.categoryName || (p as any).category?.categoryName || 'General'))
        ).filter(Boolean);
        setCategories(cats);
      })
      .catch(() => {});
  }, [activeCompanyId]);

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      const catId =
        selectedCategory !== 'all' ? parseInt(selectedCategory, 10) || undefined : undefined;
      const data = await reportService.getTotalStockReport({
        companyId: activeCompanyId,
        categoryId: catId,
        lowStockOnly: lowStockOnly || undefined,
      });

      // Additional client-side filter if backend category filter passed by string name
      if (selectedCategory !== 'all' && isNaN(parseInt(selectedCategory, 10))) {
        data.items = data.items.filter(
          (it) => it.category.toLowerCase() === selectedCategory.toLowerCase()
        );
        data.totalItemsCount = data.items.length;
        data.totalStockQuantity = data.items.reduce((acc, i) => acc + i.currentQty, 0);
        data.totalStockValue = data.items.reduce((acc, i) => acc + i.stockValue, 0);
      }

      setReportData(data);
      setPage(0);
    } catch (error) {
      console.error('Failed to load total stock report:', error);
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId, selectedCategory, lowStockOnly]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExportCSV = () => {
    if (!reportData || reportData.items.length === 0) return;
    const headers = [
      'Item Code',
      'HSN/SAC',
      'Product Name',
      'Category',
      'Rack No',
      'Current Qty',
      'Cost Price (SAR)',
      'Sale Price (SAR)',
      'Stock Value (SAR)',
    ];
    const rows = reportData.items.map((i) => [
      `"${i.itemCode}"`,
      `"${i.hsnSac || '-'}"`,
      `"${i.productName}"`,
      `"${i.category}"`,
      `"${i.rackNo || '-'}"`,
      i.currentQty,
      i.costPrice,
      i.salePrice,
      i.stockValue,
    ]);

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `Total_Stock_Report_${new Date().toISOString().slice(0, 10)}.csv`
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
        <Typography variant="h4">Total Stock Report</Typography>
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

      {/* Summary KPI Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle2" color="text.secondary">
              Total Stock Qty
            </Typography>
            <Typography variant="h4" sx={{ color: 'primary.main', mt: 1, fontWeight: 700 }}>
              {reportData?.totalStockQuantity ?? 0} Pcs
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle2" color="text.secondary">
              Total Valuation (Qty × Cost)
            </Typography>
            <Typography variant="h4" sx={{ color: 'success.main', mt: 1, fontWeight: 700 }}>
              {formatSar(reportData?.totalStockValue ?? 0)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="subtitle2" color="text.secondary">
              Unique Product Line Items
            </Typography>
            <Typography variant="h4" sx={{ color: 'info.main', mt: 1, fontWeight: 700 }}>
              {reportData?.totalItemsCount ?? 0}
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Filter Toolbar */}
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
            <SearchableAutocomplete
              fullWidth
              size="small"
              label="Filter Category"
              placeholder="Search category..."
              options={['all', ...categories]}
              value={selectedCategory}
              onChange={(val) => setSelectedCategory(String(val || 'all'))}
              getOptionLabel={(cat) => (cat === 'all' ? 'All Categories' : String(cat))}
              getOptionValue={(cat) => String(cat)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: isSuperAdmin ? 4 : 6 }} display="flex" alignItems="center">
            <FormControlLabel
              control={
                <Switch
                  checked={lowStockOnly}
                  onChange={(e) => setLowStockOnly(e.target.checked)}
                  color="error"
                />
              }
              label={
                <Typography variant="body2" fontWeight={600}>
                  Filter Low Stock Alerts (Qty ≤ 10)
                </Typography>
              }
            />
          </Grid>
        </Grid>
      </Card>

      {/* Report Data Table */}
      <Card>
        <CardHeader title="Inventory Valuation Breakdown" sx={{ mb: 2 }} />
        <Scrollbar>
          <TableContainer sx={{ minWidth: 900 }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: 'background.neutral' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Item Code</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>HSN / SAC</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Product Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Category</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Rack No</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    Current Qty
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    Cost Price
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    Sale Price
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    Stock Value (Qty × Cost)
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 5 }}>
                      <CircularProgress />
                    </TableCell>
                  </TableRow>
                ) : paginatedItems.length > 0 ? (
                  paginatedItems.map((row, idx) => (
                    <TableRow key={idx} hover>
                      <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                        {row.itemCode}
                      </TableCell>
                      <TableCell>{row.hsnSac || '-'}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.productName}</TableCell>
                      <TableCell>{row.category}</TableCell>
                      <TableCell>{row.rackNo || '-'}</TableCell>
                      <TableCell
                        align="right"
                        sx={{
                          fontWeight: 700,
                          color: row.currentQty <= 10 ? 'error.main' : 'text.primary',
                        }}
                      >
                        {row.currentQty}
                      </TableCell>
                      <TableCell align="right">{formatSar(row.costPrice)}</TableCell>
                      <TableCell align="right">{formatSar(row.salePrice)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {formatSar(row.stockValue)}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                      No inventory items found matching filters.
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
