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
import type { SupplierItem } from 'src/sections/supplier/supplier-types';

import { useNavigate } from 'react-router-dom';
import { useMemo, useState, useEffect, useCallback } from 'react';

import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';

import { useOnlineStatus } from 'src/hooks/use-online-status';

import { submitWithOfflineSupport } from 'src/utils/submit-offline-support';

import { type Company, companyService } from 'src/services/company-service';

import { useAuth } from 'src/auth/auth-context';

import { stockService } from '../stock-service';
import { StockTableView } from '../stock-table-view';
import { StockFormDialog } from '../stock-form-dialog';
import { BulkImportDialog } from './bulk-import-dialog';
import { StockDeleteDialog } from '../stock-delete-dialog';
import { StockDetailsDialog } from '../stock-details-dialog';

import type { StockFormData } from '../stock-form-schema';
import type { StockItem, StockPayload, StockCategory } from '../types';

export function StockManagerView() {
  const navigate = useNavigate();
  const { companyId: defaultCompanyId, isSuperAdmin } = useAuth();

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId || 1));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  const [stocks, setStocks] = useState<StockItem[]>([]);
  const [categories, setCategories] = useState<StockCategory[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Barcode Lookup State
  const [lookupLoading, setLookupLoading] = useState<boolean>(false);
  const [lookupResult, setLookupResult] = useState<StockItem | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  // Active Target Company ID
  const activeCompanyId: number = isSuperAdmin
    ? Number(selectedCompanyId)
    : defaultCompanyId
      ? Number(defaultCompanyId)
      : 1;

  // Fetch Companies if SuperAdmin
  useEffect(() => {
    if (isSuperAdmin) {
      companyService
        .getCompanies()
        .then((list) => setCompaniesList(list))
        .catch(() => setCompaniesList([]));
    }
  }, [isSuperAdmin]);

  // Dialog States
  const [formDialogOpen, setFormDialogOpen] = useState<boolean>(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState<boolean>(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState<boolean>(false);
  const [openBulkImport, setOpenBulkImport] = useState<boolean>(false);
  const [activeStock, setActiveStock] = useState<StockItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Snackbar State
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

  // Fetch Data
  const fetchData = useCallback(async () => {
    if (!activeCompanyId || Number.isNaN(Number(activeCompanyId))) {
      setStocks([]);
      setCategories([]);
      setSuppliers([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [stocksRes, categoriesRes, suppliersRes] = await Promise.allSettled([
        stockService.getStocks(activeCompanyId),
        stockService.getCategories(activeCompanyId),
        stockService.getSuppliers(activeCompanyId),
      ]);

      if (stocksRes.status === 'fulfilled') {
        setStocks(stocksRes.value);
      } else {
        showSnackbar('Failed to load stock items from backend', 'error');
      }

      if (categoriesRes.status === 'fulfilled') {
        setCategories(categoriesRes.value);
      }

      if (suppliersRes.status === 'fulfilled') {
        setSuppliers(suppliersRes.value);
      }
    } catch (error: any) {
      showSnackbar(error.message || 'Error fetching data', 'error');
    } finally {
      setLoading(false);
    }
  }, [showSnackbar, activeCompanyId]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  // Barcode Lookup Handler
  const handleBarcodeLookup = useCallback(
    async (code: string) => {
      const clean = code.trim();
      if (!clean) {
        setLookupResult(null);
        setLookupError(null);
        return;
      }

      setLookupLoading(true);
      setLookupError(null);
      try {
        const found = await stockService.lookupStock(clean, activeCompanyId);
        if (found) {
          setLookupResult(found);
          showSnackbar(`Found: ${found.productName} (${found.productId})`, 'success');
        } else {
          setLookupResult(null);
          setLookupError(`No active stock item found for '${clean}'.`);
        }
      } catch (err: any) {
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          `No active stock item found for '${clean}'.`;
        setLookupResult(null);
        setLookupError(msg);
      } finally {
        setLookupLoading(false);
      }
    },
    [activeCompanyId, showSnackbar]
  );

  const handleReturnScannedItem = useCallback(
    (item: StockItem) => {
      const code = item.barcode || item.productId;
      navigate(
        `/dashboard/order/returns?barcode=${encodeURIComponent(code)}&productId=${encodeURIComponent(item.productId)}`
      );
    },
    [navigate]
  );

  const handlePrintLabel = useCallback(
    (item: StockItem) => {
      const code = item.barcode || item.productId;
      navigate(`/dashboard/stocks/create-label?code=${encodeURIComponent(code)}`);
    },
    [navigate]
  );

  // Category Map for Details View
  const categoryMap = useMemo(() => {
    const map = new Map<number, string>();
    categories.forEach((cat) => map.set(cat.categoryId, cat.categoryName));
    return map;
  }, [categories]);

  // Supplier Map for Details View
  const supplierMap = useMemo(() => {
    const map = new Map<number, string>();
    suppliers.forEach((sup) => {
      if (sup.supplierId) {
        map.set(sup.supplierId, sup.companyName ? `${sup.companyName} (${sup.name})` : sup.name);
      }
    });
    return map;
  }, [suppliers]);

  const isOnline = useOnlineStatus();

  // Add & Edit Handler
  const handleFormSubmit = async (data: StockFormData) => {
    setIsSubmitting(true);

    if (!activeCompanyId || Number.isNaN(activeCompanyId)) {
      showSnackbar('Invalid or missing company ID. Please select a company.', 'error');
      setIsSubmitting(false);
      return;
    }

    const isExempt = Boolean(data.isTaxExempt);
    const effectiveVatRate = isExempt ? 0 : Number(data.vatRate ?? data.tax ?? 15);

    const payload: StockPayload = {
      productId: data.productId,
      productName: data.productName,
      barcode: data.barcode?.trim() ? data.barcode.trim() : null,
      description: data.description || '',
      imageUrl: data.imageUrl || '',
      categoryId: data.categoryId,
      companyId: activeCompanyId,
      supplierId: data.supplierId,
      quantity: data.quantity,
      reorderLevel: data.reorderLevel ?? 5,
      units: data.units,
      unit: data.units,
      costPrice: data.costPrice,
      standardCost:
        data.standardCost !== undefined && data.standardCost !== null && !Number.isNaN(Number(data.standardCost))
          ? Number(data.standardCost)
          : data.costPrice,
      retailPrice: data.retailPrice,
      discount: data.discount || 0,
      taxType: data.taxType || 'VAT',
      vatRate: effectiveVatRate,
      isTaxExempt: isExempt,
      tax: effectiveVatRate,
      rackNo: data.rackNo || '',
      position: data.position || '',
    };

    try {
      const isEdit = Boolean(activeStock && activeStock.productId);
      const operation = isEdit ? 'UPDATE' : 'CREATE';
      const endpoint = isEdit
        ? `/api/Stocks/${activeStock!.productId}/${activeCompanyId}`
        : `/api/Stocks/${activeCompanyId}`;

      const { type } = await submitWithOfflineSupport<StockPayload, any>({
        module: 'Stock',
        operation,
        endpoint,
        payload,
        description: `Stock: ${payload.productName}`,
        isOnline,
        onlineSubmit: async (payloadData) => {
          if (isEdit && activeStock) {
            return await stockService.updateStock(
              activeStock.productId,
              payloadData,
              activeCompanyId
            );
          }
          return await stockService.createStock(payloadData);
        },
      });

      if (type === 'offline') {
        showSnackbar("Saved Offline. Will sync automatically when you're back online.", 'info');
      } else {
        showSnackbar(
          isEdit ? 'Stock item updated successfully!' : 'Stock item created successfully!',
          'success'
        );
        await fetchData();
      }

      setFormDialogOpen(false);
      setActiveStock(null);
    } catch (error: any) {
      showSnackbar(
        error?.response?.data?.message || error.message || 'Operation failed. Check inputs.',
        'error'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Handler
  const handleDeleteConfirm = async () => {
    if (!activeStock || !activeStock.productId) return;
    setIsSubmitting(true);
    try {
      await stockService.deleteStock(activeStock.productId, activeCompanyId);
      showSnackbar('Stock item deleted successfully!', 'success');
      setDeleteDialogOpen(false);
      setActiveStock(null);
      await fetchData();
    } catch (error: any) {
      showSnackbar(error.message || 'Failed to delete stock item.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <StockTableView
        stocks={stocks}
        categories={categories}
        suppliers={suppliers}
        loading={loading}
        isSuperAdmin={isSuperAdmin}
        selectedCompanyId={selectedCompanyId}
        companiesList={companiesList}
        onCompanyChange={setSelectedCompanyId}
        onAddStock={() => {
          setActiveStock(null);
          setFormDialogOpen(true);
        }}
        onBulkImport={() => setOpenBulkImport(true)}
        onEditStock={(stock) => {
          setActiveStock(stock);
          setFormDialogOpen(true);
        }}
        onDeleteStock={(stock) => {
          setActiveStock(stock);
          setDeleteDialogOpen(true);
        }}
        onViewStock={(stock) => {
          setActiveStock(stock);
          setDetailsDialogOpen(true);
        }}
        onPrintLabel={handlePrintLabel}
        onRefresh={fetchData}
        lookupLoading={lookupLoading}
        lookupResult={lookupResult}
        lookupError={lookupError}
        onBarcodeLookup={handleBarcodeLookup}
        onClearLookup={() => {
          setLookupResult(null);
          setLookupError(null);
        }}
        onReturnScannedItem={handleReturnScannedItem}
      />

      <StockFormDialog
        open={formDialogOpen}
        onClose={() => setFormDialogOpen(false)}
        onSubmit={handleFormSubmit}
        currentStock={activeStock}
        categories={categories}
        isSubmitting={isSubmitting}
      />

      <StockDeleteDialog
        open={deleteDialogOpen}
        productName={activeStock?.productName}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeleteConfirm}
        isSubmitting={isSubmitting}
      />

      <StockDetailsDialog
        open={detailsDialogOpen}
        onClose={() => setDetailsDialogOpen(false)}
        stock={activeStock}
        categoryName={activeStock ? categoryMap.get(activeStock.categoryId) : undefined}
        supplierName={
          activeStock
            ? activeStock.supplier?.name ||
              (activeStock.supplierId ? supplierMap.get(activeStock.supplierId) : undefined) ||
              activeStock.supplierName
            : undefined
        }
      />

      <BulkImportDialog
        open={openBulkImport}
        onClose={() => setOpenBulkImport(false)}
        onSuccess={fetchData}
      />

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
    </>
  );
}
