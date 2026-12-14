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
import type { TopProductItem } from 'src/services/reportService';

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
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import TableContainer from '@mui/material/TableContainer';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import CircularProgress from '@mui/material/CircularProgress';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { parseDateString, formatDateString } from 'src/utils/date-format-helper';

import { DashboardContent } from 'src/layouts/dashboard';
import { reportService } from 'src/services/reportService';
import { type Company, companyService } from 'src/services/company-service';

import { Label } from 'src/components/label';
import { Scrollbar } from 'src/components/scrollbar';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';

import { formatSar } from '../format-sar';
import { AnalyticsConversionRates } from '../../overview/analytics-conversion-rates';

// ----------------------------------------------------------------------

export function TopSalesReportView() {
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
  const [limit, setLimit] = useState<number>(100);
  const [order, setOrder] = useState<'desc' | 'asc'>('desc');
  const [period, setPeriod] = useState<'monthly' | 'quarterly' | 'yearly' | 'custom'>('monthly');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'quantity' | 'revenue' | 'profit'>('quantity');
  const [products, setProducts] = useState<TopProductItem[]>([]);

  const fetchTopProducts = useCallback(async () => {
    try {
      setLoading(true);
      const data = await reportService.getTopProducts({
        companyId: activeCompanyId,
        limit,
        order,
        period,
        startDate: period === 'custom' && startDate ? startDate : undefined,
        endDate: period === 'custom' && endDate ? endDate : undefined,
        sortBy,
      });
      setProducts(data);
    } catch (error) {
      console.error('Failed to load top products:', error);
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId, limit, order, period, startDate, endDate, sortBy]);

  useEffect(() => {
    fetchTopProducts();
  }, [fetchTopProducts]);

  const chartCategories = products.slice(0, 10).map((p) => p.productName || 'Item');
  const chartSeries = products.slice(0, 10).map((p) => Number(p.totalQuantitySold || 0));

  return (
    <DashboardContent>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4">Top & Bottom Product Performance Report</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Analyze up to 100 products by volume, revenue, and profit across Monthly, Quarterly, and
          Yearly periods
        </Typography>
      </Box>

      {/* Filters Section */}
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

          {/* Period Selector */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
              Time Period
            </Typography>
            <ToggleButtonGroup
              size="small"
              value={period}
              exclusive
              onChange={(_, val) => {
                if (val) setPeriod(val);
              }}
              color="primary"
            >
              <ToggleButton value="monthly">Monthly</ToggleButton>
              <ToggleButton value="quarterly">Quarterly</ToggleButton>
              <ToggleButton value="yearly">Yearly</ToggleButton>
              <ToggleButton value="custom">Custom Date</ToggleButton>
            </ToggleButtonGroup>
          </Box>

          {/* Sort Direction: Descending (Top) vs Ascending (Bottom) */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
              Rank Order
            </Typography>
            <ToggleButtonGroup
              size="small"
              value={order}
              exclusive
              onChange={(_, val) => {
                if (val) setOrder(val);
              }}
              color="primary"
            >
              <ToggleButton value="desc">Top Selling (Descending)</ToggleButton>
              <ToggleButton value="asc">Least Selling (Ascending)</ToggleButton>
            </ToggleButtonGroup>
          </Box>

          {/* Limit Dropdown */}
          <SearchableAutocomplete
            size="small"
            sx={{ width: 140 }}
            label="Product Limit"
            options={[
              { value: 10, label: 'Top 10' },
              { value: 25, label: 'Top 25' },
              { value: 50, label: 'Top 50' },
              { value: 100, label: 'Top 100' },
            ]}
            value={limit}
            getOptionLabel={(o) => o.label}
            getOptionValue={(o) => o.value}
            onChange={(val) => setLimit(Number(val) || 10)}
            disableClearable
          />

          {/* Sort By Dropdown */}
          <SearchableAutocomplete
            size="small"
            sx={{ width: 160 }}
            label="Sort Metric"
            options={[
              { value: 'quantity', label: 'Units Sold' },
              { value: 'revenue', label: 'Total Revenue' },
              { value: 'profit', label: 'Total Profit' },
            ]}
            value={sortBy}
            getOptionLabel={(o) => o.label}
            getOptionValue={(o) => o.value}
            onChange={(val) => setSortBy((val as any) || 'quantity')}
            disableClearable
          />

          {/* Custom Date Range if Custom selected */}
          {period === 'custom' && (
            <>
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
            </>
          )}

          <Button
            variant="outlined"
            sx={{ height: 40 }}
            onClick={() => {
              setPeriod('monthly');
              setOrder('desc');
              setLimit(100);
              setSortBy('quantity');
              setStartDate('');
              setEndDate('');
            }}
          >
            Reset Filters
          </Button>
        </Box>
      </Card>

      <Grid container spacing={3}>
        {/* Visual Chart */}
        {products.length > 0 && (
          <Grid size={{ xs: 12 }}>
            <AnalyticsConversionRates
              title={`${order === 'desc' ? 'Top' : 'Bottom'} Fast Moving Products Chart (${sortBy === 'quantity' ? 'Units' : sortBy})`}
              chart={{
                categories: chartCategories,
                series: [
                  { name: sortBy === 'quantity' ? 'Quantity Sold' : 'Amount', data: chartSeries },
                ],
              }}
            />
          </Grid>
        )}

        {/* Products Performance Table */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardHeader
              title={`Product Performance Ranking (${order === 'desc' ? 'Highest' : 'Lowest'} First)`}
              subheader={`Showing ${products.length} items (${period.toUpperCase()} view)`}
            />
            {loading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                <CircularProgress />
              </Box>
            ) : (
              <Scrollbar>
                <TableContainer sx={{ minWidth: 700 }}>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Rank</TableCell>
                        <TableCell>Product Code</TableCell>
                        <TableCell>Product Name</TableCell>
                        <TableCell>Category</TableCell>
                        <TableCell align="right">Qty Sold</TableCell>
                        <TableCell align="right">Total Revenue</TableCell>
                        <TableCell align="right">Total Profit</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {products.length > 0 ? (
                        products.map((row, index) => (
                          <TableRow key={`${row.productId ?? row.productName ?? 'item'}-${index}`} hover>
                            <TableCell>
                              <Label
                                color={index === 0 ? 'primary' : index < 3 ? 'success' : 'default'}
                              >
                                #{index + 1}
                              </Label>
                            </TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>{row.productId}</TableCell>
                            <TableCell>{row.productName}</TableCell>
                            <TableCell>
                              <Label color="info">{row.categoryName || 'General'}</Label>
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700 }}>
                              {row.totalQuantitySold}
                            </TableCell>
                            <TableCell align="right">{formatSar(row.totalRevenue)}</TableCell>
                            <TableCell
                              align="right"
                              sx={{ color: 'success.main', fontWeight: 600 }}
                            >
                              {formatSar(row.totalProfit)}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
                            No sales performance data available for selected criteria.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Scrollbar>
            )}
          </Card>
        </Grid>
      </Grid>
    </DashboardContent>
  );
}
