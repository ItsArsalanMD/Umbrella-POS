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
import type { Stock, Category, CreateStockPayload } from 'src/services/stockService';

import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Dialog from '@mui/material/Dialog';
import TableRow from '@mui/material/TableRow';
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
import CircularProgress from '@mui/material/CircularProgress';

import { fCurrency } from 'src/utils/format-number';

import { DashboardContent } from 'src/layouts/dashboard';
import { stockService } from 'src/services/stockService';
import { uploadService, getAppImageUrl } from 'src/services/uploadService';
import { type Company, companyService } from 'src/services/company-service';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';

import { BulkImportDialog } from '../../stocks/view/bulk-import-dialog';

// ----------------------------------------------------------------------

const defaultFormValues: CreateStockPayload = {
  productId: '',
  productName: '',
  description: '',
  imageUrl: '',
  categoryId: undefined,
  quantity: 0,
  units: 'pcs',
  costPrice: 0,
  retailPrice: 0,
  discount: 0,
  tax: 0,
  cess: 0,
  rackNo: '',
  position: '',
  companyId: 0,
};

export function ProductsView() {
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

  const [stocks, setStocks] = useState<Stock[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Dialog states
  const [openModal, setOpenModal] = useState(false);
  const [editingStock, setEditingStock] = useState<Stock | null>(null);
  const [formData, setFormData] = useState<CreateStockPayload>(defaultFormValues);
  const [openBulkImport, setOpenBulkImport] = useState(false);
  const [deleteStockId, setDeleteStockId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchStocks = useCallback(async () => {
    try {
      setLoading(true);
      const [stockList, catList] = await Promise.all([
        stockService.getStocks(activeCompanyId),
        stockService.getCategories(activeCompanyId),
      ]);
      setStocks(stockList);
      setCategories(catList);
    } catch (error) {
      console.error('Failed to load stocks:', error);
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId]);

  useEffect(() => {
    fetchStocks();
  }, [fetchStocks]);

  const handleOpenAdd = () => {
    setEditingStock(null);
    setFormData(defaultFormValues);
    setOpenModal(true);
  };

  const handleOpenEdit = (stock: Stock) => {
    setEditingStock(stock);
    setFormData({
      productId: stock.productId,
      productName: stock.productName,
      description: stock.description || '',
      imageUrl: stock.imageUrl || '',
      categoryId: stock.categoryId,
      quantity: stock.quantity,
      units: stock.units || 'pcs',
      costPrice: stock.costPrice,
      retailPrice: stock.retailPrice,
      discount: stock.discount,
      tax: stock.tax,
      cess: stock.cess,
      rackNo: stock.rackNo || '',
      position: stock.position || '',
      companyId: stock.companyId ?? (activeCompanyId ? Number(activeCompanyId) : 0),
    });
    setOpenModal(true);
  };

  const handleSaveStock = async () => {
    if (!formData.productName) return;
    try {
      setSubmitting(true);
      const payloadToSave = { ...formData, companyId: activeCompanyId ? Number(activeCompanyId) : 0 };
      if (editingStock) {
        await stockService.updateStock(editingStock.productId, {
          ...payloadToSave,
          isActive: editingStock.isActive,
        });
      } else {
        await stockService.createStock(payloadToSave);
      }
      setOpenModal(false);
      fetchStocks();
    } catch (error) {
      console.error('Failed to save stock:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteStockId) return;
    try {
      await stockService.deleteStock(deleteStockId);
      setDeleteStockId(null);
      fetchStocks();
    } catch (error) {
      console.error('Failed to delete stock:', error);
    }
  };

  // Filter stocks
  const filteredStocks = stocks.filter((item) => {
    const matchesSearch =
      item.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.productId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.category?.categoryName || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      selectedCategory === 'all' || item.categoryId?.toString() === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const paginatedStocks = filteredStocks.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const totalValue = stocks.reduce((acc, curr) => acc + curr.quantity * curr.retailPrice, 0);
  const lowStockCount = stocks.filter((s) => s.quantity <= 10 && s.quantity > 0).length;
  const outOfStockCount = stocks.filter((s) => s.quantity <= 0).length;

  return (
    <DashboardContent>
      <Box
        sx={{
          mb: 4,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <div>
          <Typography variant="h4">Product & Inventory Master</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Manage item catalog, stock inventory levels, retail pricing, and tax rates
          </Typography>
        </div>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button
            variant="outlined"
            startIcon={<Iconify icon="solar:cloud-upload-bold-duotone" />}
            onClick={() => setOpenBulkImport(true)}
          >
            Bulk Import
          </Button>
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={handleOpenAdd}
          >
            Add New Item
          </Button>
        </Box>
      </Box>

      {/* KPI Cards */}
      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Total Catalog Items
            </Typography>
            <Typography variant="h5" sx={{ mt: 1, fontWeight: 700 }}>
              {stocks.length}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Inventory Valuation
            </Typography>
            <Typography variant="h5" color="primary.main" sx={{ mt: 1, fontWeight: 700 }}>
              {fCurrency(totalValue)}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Low Stock Alerts
            </Typography>
            <Typography variant="h5" color="warning.main" sx={{ mt: 1, fontWeight: 700 }}>
              {lowStockCount}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Out of Stock
            </Typography>
            <Typography variant="h5" color="error.main" sx={{ mt: 1, fontWeight: 700 }}>
              {outOfStockCount}
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Search & Filter Toolbar */}
      <Card sx={{ p: 2.5, mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          {isSuperAdmin && (
            <SearchableAutocomplete
              size="small"
              sx={{ minWidth: 220 }}
              label="Select Company (Tenant)"
              options={companiesList}
              value={selectedCompanyId}
              getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
              getOptionValue={(comp) => String(comp.companyId)}
              onChange={(val) => {
                setSelectedCompanyId(String(val || ''));
                setPage(0);
              }}
              disableClearable
            />
          )}

          <TextField
            size="small"
            placeholder="Search by Product Name, Code/Barcode..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(0);
            }}
            sx={{ flex: 1, minWidth: 260 }}
          />

          <SearchableAutocomplete
            size="small"
            sx={{ width: 200 }}
            label="Category"
            options={[{ categoryId: 'all', categoryName: 'All Categories' }, ...categories]}
            value={selectedCategory}
            getOptionLabel={(c) => c.categoryName}
            getOptionValue={(c) => c.categoryId.toString()}
            onChange={(val) => {
              setSelectedCategory(String(val || 'all'));
              setPage(0);
            }}
            disableClearable
          />
        </Box>
      </Card>

      {/* Stock Grid Table */}
      <Card>
        <CardHeader
          title="Stock Catalog"
          subheader={`Showing ${filteredStocks.length} of ${stocks.length} products`}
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
                      <TableCell>Image</TableCell>
                      <TableCell>Item Code</TableCell>
                      <TableCell>Product Name</TableCell>
                      <TableCell>Category</TableCell>
                      <TableCell align="right">Qty in Stock</TableCell>
                      <TableCell align="right">Cost Price</TableCell>
                      <TableCell align="right">Retail Price</TableCell>
                      <TableCell align="right">Tax %</TableCell>
                      <TableCell align="center">Stock Status</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedStocks.length > 0 ? (
                      paginatedStocks.map((stock) => {
                        const isOutOfStock = stock.quantity <= 0;
                        const isLowStock = stock.quantity > 0 && stock.quantity <= 10;

                        return (
                          <TableRow key={stock.productId} hover>
                            <TableCell>
                              <Avatar
                                src={getAppImageUrl(stock.imageUrl)}
                                variant="rounded"
                                sx={{ width: 40, height: 40, bgcolor: 'background.neutral' }}
                              >
                                <Iconify icon="solar:box-bold-duotone" width={24} />
                              </Avatar>
                            </TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>{stock.productId}</TableCell>
                            <TableCell>
                              <Typography variant="body2" fontWeight={600}>
                                {stock.productName}
                              </Typography>
                              {stock.units && (
                                <Typography variant="caption" color="text.secondary">
                                  Unit: {stock.units}
                                </Typography>
                              )}
                            </TableCell>
                            <TableCell>
                              <Label color="info">
                                {stock.category?.categoryName || 'General'}
                              </Label>
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700 }}>
                              {stock.quantity} {stock.units}
                            </TableCell>
                            <TableCell align="right">{fCurrency(stock.costPrice)}</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700 }}>
                              {fCurrency(stock.retailPrice)}
                            </TableCell>
                            <TableCell align="right">{stock.tax}%</TableCell>
                            <TableCell align="center">
                              {isOutOfStock ? (
                                <Label color="error">Out of Stock</Label>
                              ) : isLowStock ? (
                                <Label color="warning">Low Stock</Label>
                              ) : (
                                <Label color="success">In Stock</Label>
                              )}
                            </TableCell>
                            <TableCell align="right">
                              <IconButton
                                size="small"
                                onClick={() => handleOpenEdit(stock)}
                                color="primary"
                              >
                                <Iconify icon="solar:pen-bold" />
                              </IconButton>
                              <IconButton
                                size="small"
                                onClick={() => setDeleteStockId(stock.productId)}
                                color="error"
                              >
                                <Iconify icon="solar:trash-bin-trash-bold" />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={9} align="center" sx={{ py: 3 }}>
                          No products found matching your search.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Scrollbar>

            <TablePagination
              component="div"
              count={filteredStocks.length}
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

      {/* Add / Edit Modal */}
      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editingStock ? 'Edit Product Stock' : 'Add New Inventory Item'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Product Code / Barcode (Optional)"
                placeholder="Auto-generated if left empty"
                value={formData.productId || ''}
                onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
                disabled={!!editingStock}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                required
                label="Product Name"
                value={formData.productName}
                onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <SearchableAutocomplete
                fullWidth
                label="Category"
                options={[{ categoryId: '', categoryName: 'None' }, ...categories]}
                value={formData.categoryId || ''}
                getOptionLabel={(c) => c.categoryName}
                getOptionValue={(c) => c.categoryId}
                onChange={(val) =>
                  setFormData({ ...formData, categoryId: Number(val) || undefined })
                }
                clearable
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Unit of Measure"
                placeholder="e.g. pcs, kg, box"
                value={formData.units}
                onChange={(e) => setFormData({ ...formData, units: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                type="number"
                label="Opening Quantity"
                value={formData.quantity}
                onChange={(e) =>
                  setFormData({ ...formData, quantity: parseFloat(e.target.value) || 0 })
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                type="number"
                label="Cost Price (₹)"
                value={formData.costPrice}
                onChange={(e) =>
                  setFormData({ ...formData, costPrice: parseFloat(e.target.value) || 0 })
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                type="number"
                label="Retail Price (₹)"
                value={formData.retailPrice}
                onChange={(e) =>
                  setFormData({ ...formData, retailPrice: parseFloat(e.target.value) || 0 })
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                type="number"
                label="GST Tax Rate (%)"
                value={formData.tax}
                onChange={(e) => setFormData({ ...formData, tax: parseFloat(e.target.value) || 0 })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                type="number"
                label="Cess Rate (%)"
                value={formData.cess}
                onChange={(e) =>
                  setFormData({ ...formData, cess: parseFloat(e.target.value) || 0 })
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                label="Rack No / Shelf"
                value={formData.rackNo || ''}
                onChange={(e) => setFormData({ ...formData, rackNo: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                multiline
                rows={2}
                label="Description"
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Typography variant="caption" color="text.secondary" display="block" mb={1}>
                Product Image (Optional)
              </Typography>
              <Stack direction="row" spacing={2} alignItems="center">
                {formData.imageUrl ? (
                  <Box
                    component="img"
                    src={getAppImageUrl(formData.imageUrl)}
                    alt="Product Preview"
                    sx={{
                      width: 64,
                      height: 64,
                      borderRadius: 1,
                      objectFit: 'contain',
                      border: '1px solid #e0e0e0',
                    }}
                  />
                ) : null}
                <Button variant="outlined" component="label" size="small">
                  {formData.imageUrl ? 'Change Image' : 'Upload Image'}
                  <input
                    type="file"
                    hidden
                    accept="image/png, image/jpeg, image/jpg, image/webp"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        try {
                          const url = await uploadService.uploadImage(file, 'stocks');
                          setFormData({ ...formData, imageUrl: url });
                        } catch (err) {
                          console.error(err);
                        }
                      }
                    }}
                  />
                </Button>
                {formData.imageUrl && (
                  <Button
                    size="small"
                    color="error"
                    onClick={() => setFormData({ ...formData, imageUrl: '' })}
                  >
                    Remove
                  </Button>
                )}
              </Stack>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setOpenModal(false)} color="inherit">
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveStock}
            disabled={!formData.productName || submitting}
            startIcon={submitting ? <CircularProgress size={18} /> : undefined}
          >
            {editingStock ? 'Save Changes' : 'Create Item'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={!!deleteStockId} onClose={() => setDeleteStockId(null)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Are you sure you want to remove item <strong>{deleteStockId}</strong> from inventory?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setDeleteStockId(null)} color="inherit">
            Cancel
          </Button>
          <Button variant="contained" color="error" onClick={handleDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Bulk Import Modal */}
      <BulkImportDialog
        open={openBulkImport}
        onClose={() => setOpenBulkImport(false)}
        onSuccess={() => {
          fetchStocks();
        }}
      />
    </DashboardContent>
  );
}
