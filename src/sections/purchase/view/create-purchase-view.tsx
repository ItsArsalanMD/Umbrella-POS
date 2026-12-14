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
import type { StockItem } from 'src/sections/stocks/types';
import type { SupplierItem } from 'src/sections/supplier/supplier-types';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Paper from '@mui/material/Paper';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Snackbar from '@mui/material/Snackbar';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import TableContainer from '@mui/material/TableContainer';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import CircularProgress from '@mui/material/CircularProgress';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { useOnlineStatus } from 'src/hooks/use-online-status';

import { submitWithOfflineSupport } from 'src/utils/submit-offline-support';
import { parseDateString, formatDateString } from 'src/utils/date-format-helper';

import { DashboardContent } from 'src/layouts/dashboard';
import { purchaseService } from 'src/services/purchase-service';
import { type Company, companyService } from 'src/services/company-service';

import { Iconify } from 'src/components/iconify';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';

// ─────────────────────────────────────────────────────────────────────────────

function formatSar(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return 'SAR 0.00';
  return `SAR ${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

interface LineItem {
  _key: number;
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  taxRate: number;
}

const todayStr = () => new Date().toISOString().split('T')[0];
let _keyCounter = 0;
const nextKey = () => {
  _keyCounter += 1;
  return _keyCounter;
};

const getApiErrorMessage = (err: any, fallback: string) => {
  const status = err?.status || err?.response?.status;
  const msg =
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.response?.data?.title ||
    (typeof err?.response?.data === 'string' ? err.response.data : null) ||
    err?.message;
  if (status === 400) return msg || 'Bad Request: check all fields.';
  if (status === 401) return 'Unauthorized: please log in again.';
  if (status === 403) return 'Forbidden: insufficient permissions.';
  if (status === 404) return 'Not Found: purchase record not found.';
  if (status === 500) return 'Internal Server Error: backend issue.';
  return msg || fallback;
};

const TABLE_HEAD_SX = {
  bgcolor: '#F4F6F8',
  '& th': {
    color: '#637381',
    fontWeight: 600,
    fontSize: '0.8rem',
    py: 1.25,
    borderBottom: (theme: any) => `2px solid ${theme.vars.palette.divider}`,
    borderRight: (theme: any) => `1px solid ${theme.vars.palette.divider}`,
    '&:last-child': { borderRight: 'none' },
  },
};

const INPUT_CONTRAST_SX = {
  '& .MuiInputBase-input': {
    color: 'text.primary',
  },
  '& .MuiInputBase-input::placeholder': {
    color: 'text.disabled',
    opacity: 1,
  },
};

// ─────────────────────────────────────────────────────────────────────────────

export function CreatePurchaseView() {
  const navigate = useNavigate();
  const { companyId: defaultCompanyId, isSuperAdmin } = useAuth();

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId || 1));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  const activeCompanyId = isSuperAdmin ? Number(selectedCompanyId) : defaultCompanyId;

  useEffect(() => {
    if (isSuperAdmin) {
      companyService
        .getCompanies()
        .then((list) => setCompaniesList(list))
        .catch(() => setCompaniesList([]));
    }
  }, [isSuperAdmin]);

  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const isOnline = useOnlineStatus();

  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [products, setProducts] = useState<StockItem[]>([]);

  const [supplierId, setSupplierId] = useState<number>(0);
  const [purchaseDate, setPurchaseDate] = useState(todayStr());
  const [poNumber, setPoNumber] = useState('');
  const [taxType, setTaxType] = useState<'VAT' | 'GST'>('VAT');
  const [paymentType, setPaymentType] = useState<'Cash' | 'Payable' | 'Bank'>('Cash');

  const [productIdInput, setProductIdInput] = useState('');
  const [foundProduct, setFoundProduct] = useState<StockItem | null>(null);
  const [rowProductName, setRowProductName] = useState('');
  const [rowQtyStr, setRowQtyStr] = useState('1');
  const [rowPriceStr, setRowPriceStr] = useState('0.00');
  const [rowTaxStr, setRowTaxStr] = useState('15');
  const [rowError, setRowError] = useState('');

  const [editingKey, setEditingKey] = useState<number | null>(null);
  const [lineItems, setLineItems] = useState<LineItem[]>([]);

  const [notes, setNotes] = useState('');
  const [discountStr, setDiscountStr] = useState('0');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string }>({
    open: false,
    message: '',
  });

  const performProductLookup = useCallback(
    async (query: string) => {
      const q = query.trim();
      if (!q) {
        setFoundProduct(null);
        setRowProductName('');
        setRowPriceStr('0.00');
        setRowTaxStr('15');
        setRowError('');
        return null;
      }

      try {
        const match: any = await purchaseService.lookupProduct(q, activeCompanyId);
        if (match) {
          setFoundProduct(match);
          setRowProductName(match.productName || '');
          setRowPriceStr(String(match.purchasePrice ?? match.costPrice ?? match.retailPrice ?? 0));
          const resolvedTax = match.isTaxExempt
            ? 0
            : (match.vatRate ?? match.taxRate ?? match.tax ?? 15);
          setRowTaxStr(String(resolvedTax));
          setRowError('');
          return match;
        }
      } catch {
        // Fall through to Not Found
      }

      setFoundProduct(null);
      setRowProductName('');
      setRowPriceStr('0.00');
      setRowTaxStr('15');
      setRowError('Product not found in Stock List.');
      return null;
    },
    [activeCompanyId]
  );

  const loadInitialData = useCallback(async () => {
    if (!activeCompanyId || Number.isNaN(Number(activeCompanyId))) {
      setSuppliers([]);
      setProducts([]);
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    try {
      const [supList, existingPurchases, prodList] = await Promise.all([
        purchaseService.getSuppliers(activeCompanyId).catch(() => []),
        purchaseService.getPurchases(undefined, activeCompanyId).catch(() => []),
        purchaseService.getProducts(activeCompanyId).catch(() => []),
      ]);

      setSuppliers(supList);
      setProducts(prodList);

      if (supList.length > 0 && !isEdit) {
        setSupplierId(Number(supList[0].supplierId));
      }

      if (isEdit && id) {
        const record: any = await purchaseService.getPurchaseById(id, activeCompanyId);
        setSupplierId(Number(record.supplierId || 0));
        setPurchaseDate(
          record.purchaseDate
            ? record.purchaseDate.split('T')[0]
            : record.createdOn
              ? record.createdOn.split('T')[0]
              : todayStr()
        );
        setPoNumber(record.poNumber || record.purchaseNumber || String(record.id));
        setTaxType(record.taxType === 'GST' ? 'GST' : 'VAT');
        setPaymentType(
          record.paymentType === 'Payable' || record.paymentType === 'Bank'
            ? record.paymentType
            : 'Cash'
        );
        setNotes(record.comment || '');
        setDiscountStr(String(record.totalDiscount || 0));

        if (Array.isArray(record.items) && record.items.length > 0) {
          setLineItems(
            record.items.map((it: any, idx: number) => {
              const matchedStock = prodList.find(
                (p) =>
                  String(p.productId || p.id).toLowerCase() === String(it.productId).toLowerCase()
              );
              const itemTaxRate =
                record.taxType === 'GST'
                  ? Number(it.taxRate ?? 0)
                  : Number(it.vatRate ?? it.taxRate ?? 15);
              return {
                _key: nextKey(),
                productId: it.productId || `P${String(idx + 1).padStart(3, '0')}`,
                productName: it.productName || matchedStock?.productName || 'Unknown',
                quantity: Number(it.quantity || 1),
                price: Number(it.purchasePrice || 0),
                taxRate: itemTaxRate,
              };
            })
          );
        }
      } else {
        let maxNum = 0;
        existingPurchases.forEach((p) => {
          const po = p.poNumber || p.purchaseNumber || '';
          const match = po.match(/\d+/);
          if (match) {
            const num = parseInt(match[0], 10);
            if (num > maxNum) {
              maxNum = num;
            }
          }
        });
        const nextNum = maxNum > 0 ? maxNum + 1 : 1;
        setPoNumber(`PUR-${String(nextNum).padStart(4, '0')}`);
      }
    } catch (err: any) {
      setSnackbar({
        open: true,
        message: getApiErrorMessage(err, 'Failed to load purchase configuration.'),
      });
    } finally {
      setLoadingData(false);
    }
  }, [id, isEdit, activeCompanyId]);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  const handleAddItem = async () => {
    const qty = parseFloat(rowQtyStr);
    const price = parseFloat(rowPriceStr);
    const taxRate = parseFloat(rowTaxStr);
    const resolvedTax = Number.isNaN(taxRate) ? 15 : taxRate;

    const trimmedId = productIdInput.trim();
    if (!trimmedId) {
      setRowError('Product ID is required.');
      return;
    }

    let matched = foundProduct;
    if (!matched && editingKey === null) {
      matched = await performProductLookup(trimmedId);
      if (!matched) {
        setRowError('Product not found in Stock List.');
        return;
      }
    }

    if (Number.isNaN(qty) || qty <= 0) {
      setRowError('Quantity must be > 0.');
      return;
    }
    if (Number.isNaN(price) || price < 0) {
      setRowError('Price must be >= 0.');
      return;
    }

    const canonicalProductId = matched?.productId || trimmedId;

    if (editingKey !== null) {
      setLineItems((prev) =>
        prev.map((it) =>
          it._key === editingKey
            ? {
                ...it,
                productId: canonicalProductId,
                productName: rowProductName.trim() || it.productName,
                quantity: qty,
                price,
                taxRate: resolvedTax,
              }
            : it
        )
      );
      setEditingKey(null);
    } else {
      const existingIdx = lineItems.findIndex(
        (it) => it.productId.toLowerCase() === canonicalProductId.toLowerCase()
      );

      if (existingIdx !== -1) {
        setLineItems((prev) =>
          prev.map((it, idx) =>
            idx === existingIdx
              ? {
                  ...it,
                  quantity: it.quantity + qty,
                  price,
                  taxRate: resolvedTax,
                }
              : it
          )
        );
      } else {
        setLineItems((prev) => [
          ...prev,
          {
            _key: nextKey(),
            productId: canonicalProductId,
            productName: rowProductName.trim() || matched?.productName || 'Unknown',
            quantity: qty,
            price,
            taxRate: resolvedTax,
          },
        ]);
      }
    }

    setRowError('');
    setProductIdInput('');
    setFoundProduct(null);
    setRowProductName('');
    setRowQtyStr('1');
    setRowPriceStr('0.00');
    setRowTaxStr('15');
    setFormErrors((prev) => ({ ...prev, items: '' }));
  };

  const handleEditRow = (key: number) => {
    const item = lineItems.find((it) => it._key === key);
    if (!item) return;
    setEditingKey(key);
    setProductIdInput(item.productId);

    const match = products.find(
      (p) => String(p.productId || p.id).toLowerCase() === item.productId.toLowerCase()
    );
    setFoundProduct(match || null);
    setRowProductName(item.productName);
    setRowQtyStr(String(item.quantity));
    setRowPriceStr(String(item.price));
    setRowTaxStr(String(item.taxRate));
    setRowError('');
  };

  const handleDeleteRow = (key: number) => {
    setLineItems((prev) => prev.filter((it) => it._key !== key));
    if (editingKey === key) {
      setEditingKey(null);
      setProductIdInput('');
      setFoundProduct(null);
      setRowProductName('');
      setRowQtyStr('1');
      setRowPriceStr('0.00');
      setRowTaxStr('15');
      setRowError('');
    }
  };

  const itemTotalsSum = lineItems.reduce((acc, it) => {
    const sub = it.quantity * it.price;
    const taxAmt = (sub * it.taxRate) / 100;
    return acc + sub + taxAmt;
  }, 0);
  const calculatedTax = lineItems.reduce(
    (acc, it) => acc + (it.quantity * it.price * it.taxRate) / 100,
    0
  );
  const discount = parseFloat(discountStr) || 0;
  const finalTotal = Math.max(0, itemTotalsSum - discount);

  const handleReset = () => {
    setSupplierId(suppliers.length > 0 ? Number(suppliers[0].supplierId) : 0);
    setPurchaseDate(todayStr());
    setTaxType('VAT');
    setPaymentType('Cash');
    setNotes('');
    setDiscountStr('0');
    setLineItems([]);
    setEditingKey(null);
    setProductIdInput('');
    setFoundProduct(null);
    setRowProductName('');
    setRowQtyStr('1');
    setRowPriceStr('0.00');
    setRowTaxStr('15');
    setRowError('');
    setFormErrors({});

    void purchaseService.getPurchases(undefined, activeCompanyId).then((existingPurchases) => {
      let maxNum = 0;
      existingPurchases.forEach((p) => {
        const po = p.poNumber || p.purchaseNumber || '';
        const match = po.match(/\d+/);
        if (match) {
          const num = parseInt(match[0], 10);
          if (num > maxNum) maxNum = num;
        }
      });
      const nextNum = maxNum > 0 ? maxNum + 1 : 1;
      setPoNumber(`PUR-${String(nextNum).padStart(4, '0')}`);
    });
  };

  const handleSubmit = async () => {
    const errs: Record<string, string> = {};
    if (!supplierId || supplierId === 0) errs.supplierId = 'Supplier is required.';
    if (!purchaseDate) errs.purchaseDate = 'Purchase date is required.';
    if (!poNumber.trim()) errs.poNumber = 'PO Number is required.';
    if (lineItems.length === 0) errs.items = 'Add at least one item to the table.';
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const isVat = taxType === 'VAT';
    const paidAmt = paymentType === 'Payable' ? 0 : finalTotal;

    const payload = {
      purchaseNumber: poNumber.trim(),
      poNumber: poNumber.trim(),
      companyId: activeCompanyId ? Number(activeCompanyId) : undefined,
      supplierId: Number(supplierId),
      purchaseDate,
      taxType,
      comment: notes,
      totalDiscount: discount,
      totalTax: calculatedTax,
      totalPayable: finalTotal,
      paidAmount: paidAmt,
      paymentType,
      purchaseStatus: 'Completed',
      paymentStatus: paidAmt >= finalTotal ? 'Paid' : paidAmt > 0 ? 'Partial' : 'Pending',
      items: lineItems.map((it) => {
        const sub = it.quantity * it.price;
        const taxAmt = (sub * it.taxRate) / 100;
        const itemTot = sub + taxAmt;
        return {
          productId: it.productId,
          productName: it.productName,
          quantity: it.quantity,
          purchasePrice: it.price,
          taxRate: isVat ? 0 : it.taxRate,
          vatRate: isVat ? it.taxRate : 0,
          taxAmount: taxAmt,
          total: itemTot,
        };
      }),
    };

    setSubmitting(true);
    try {
      const operation = isEdit ? 'UPDATE' : 'CREATE';
      const endpoint = isEdit && id ? `/api/Purchases/${id}` : '/api/Purchases';

      const { type } = await submitWithOfflineSupport<typeof payload, any>({
        module: 'Purchase',
        operation,
        endpoint,
        payload,
        description: `Purchase: ${poNumber} from Supplier #${supplierId}`,
        isOnline,
        onlineSubmit: async (p) => {
          if (isEdit && id) {
            return await purchaseService.updatePurchase(id, p, activeCompanyId);
          }
          return await purchaseService.createPurchase(p, activeCompanyId);
        },
      });

      if (type === 'offline') {
        setSnackbar({
          open: true,
          message: "Saved Offline. Will sync automatically when you're back online.",
        });
      } else {
        setSnackbar({
          open: true,
          message: isEdit ? 'Purchase updated successfully.' : 'Purchase created successfully.',
        });
      }

      setTimeout(() => navigate('/purchase/manage'), 1200);
    } catch (err: any) {
      setSnackbar({ open: true, message: getApiErrorMessage(err, 'Failed to save purchase.') });
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingData) {
    return (
      <DashboardContent>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
          <CircularProgress />
        </Box>
      </DashboardContent>
    );
  }

  const taxLabel = taxType === 'VAT' ? 'VAT' : 'GST';

  return (
    <DashboardContent sx={{ pb: 4 }}>
      <Typography variant="h5" fontWeight={700} align="center" mb={1} letterSpacing={2}>
        PURCHASE ORDER (SAR / {taxLabel})
      </Typography>

      <Card sx={{ p: 0, overflow: 'visible', borderRadius: '16px', border: '1px solid #E5E8EB' }}>
        {/* Top Header */}
        <Box sx={{ px: 2.5, pt: 2.5, pb: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            alignItems="flex-start"
            flexWrap="wrap"
            useFlexGap
          >
            {isSuperAdmin && (
              <Box sx={{ flex: 1, minWidth: 200 }}>
                <SearchableAutocomplete
                  fullWidth
                  size="small"
                  label="Select Company (Tenant)"
                  placeholder="Search and select company..."
                  options={companiesList}
                  value={selectedCompanyId}
                  onChange={(val) => setSelectedCompanyId(String(val || ''))}
                  getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
                  getOptionValue={(comp) => String(comp.companyId)}
                />
              </Box>
            )}

            <Box sx={{ flex: 1, minWidth: 200 }}>
              <SearchableAutocomplete
                fullWidth
                size="small"
                label="Supplier *"
                placeholder="Search and select supplier..."
                options={suppliers}
                value={supplierId || ''}
                onChange={(val) => {
                  setSupplierId(Number(val || 0));
                  setFormErrors((prev) => ({ ...prev, supplierId: '' }));
                }}
                getOptionLabel={(s) => s.companyName || s.name || `Supplier #${s.supplierId}`}
                getOptionValue={(s) => s.supplierId}
                error={!!formErrors.supplierId}
                helperText={formErrors.supplierId}
              />
            </Box>

            <Box sx={{ minWidth: 130 }}>
              <Typography
                variant="caption"
                color="text.secondary"
                display="block"
                mb={0.5}
                fontWeight={600}
              >
                Tax Regime
              </Typography>
              <ToggleButtonGroup
                size="small"
                value={taxType}
                exclusive
                onChange={(_, val) => {
                  if (val) setTaxType(val);
                }}
                color="primary"
              >
                <ToggleButton value="VAT">VAT</ToggleButton>
                <ToggleButton value="GST">GST</ToggleButton>
              </ToggleButtonGroup>
            </Box>

            <Box sx={{ minWidth: 140 }}>
              <TextField
                select
                size="small"
                fullWidth
                label="Settlement"
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value as 'Cash' | 'Payable' | 'Bank')}
              >
                <MenuItem value="Cash">Cash Paid</MenuItem>
                <MenuItem value="Bank">Bank Transfer</MenuItem>
                <MenuItem value="Payable">Accounts Payable</MenuItem>
              </TextField>
            </Box>

            <Stack spacing={1} sx={{ ml: { sm: 'auto' }, minWidth: 230 }}>
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Typography variant="body2" sx={{ fontWeight: 500, minWidth: 55 }}>
                  PO NO:
                </Typography>
                <TextField
                  size="small"
                  value={poNumber}
                  onChange={(e) => {
                    setPoNumber(e.target.value);
                    setFormErrors((prev) => ({ ...prev, poNumber: '' }));
                  }}
                  placeholder="e.g. PUR-0001"
                  error={!!formErrors.poNumber}
                  helperText={formErrors.poNumber}
                  sx={{ width: 150, ...INPUT_CONTRAST_SX }}
                />
              </Stack>
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Typography variant="body2" sx={{ fontWeight: 500, minWidth: 55 }}>
                  Date:
                </Typography>
                <DatePicker
                  value={parseDateString(purchaseDate)}
                  onChange={(newValue) => {
                    setPurchaseDate(formatDateString(newValue));
                    setFormErrors((prev) => ({ ...prev, purchaseDate: '' }));
                  }}
                  slotProps={{
                    textField: {
                      size: 'small',
                      error: !!formErrors.purchaseDate,
                      helperText: formErrors.purchaseDate,
                      sx: { width: 165, ...INPUT_CONTRAST_SX },
                    },
                  }}
                />
              </Stack>
            </Stack>
          </Stack>
        </Box>

        {/* Product Entry Section */}
        <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems="flex-end">
            <Box sx={{ width: { xs: '100%', sm: 170 } }}>
              <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                Product ID / Barcode&nbsp;<span style={{ color: 'red' }}>*</span>
              </Typography>
              <TextField
                fullWidth
                size="small"
                value={productIdInput}
                onChange={(e) => {
                  setProductIdInput(e.target.value);
                  setRowError('');
                }}
                onBlur={() => void performProductLookup(productIdInput)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void performProductLookup(productIdInput);
                  }
                }}
                placeholder="Scan or enter ID"
                error={!!rowError && rowError.includes('Product')}
                sx={INPUT_CONTRAST_SX}
              />
            </Box>

            <Box sx={{ flex: 2, minWidth: 160 }}>
              <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                Product Name
              </Typography>
              <TextField
                fullWidth
                size="small"
                value={rowProductName}
                placeholder="Auto-filled"
                InputProps={{ readOnly: true }}
                sx={{ bgcolor: 'action.hover', ...INPUT_CONTRAST_SX }}
              />
            </Box>

            <Box sx={{ width: { xs: '100%', sm: 90 } }}>
              <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                Quantity
              </Typography>
              <TextField
                fullWidth
                size="small"
                type="text"
                inputMode="decimal"
                value={rowQtyStr}
                onChange={(e) => setRowQtyStr(e.target.value)}
                error={rowError.includes('Quantity')}
                sx={INPUT_CONTRAST_SX}
              />
            </Box>

            <Box sx={{ width: { xs: '100%', sm: 120 } }}>
              <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                Cost Price (SAR)
              </Typography>
              <TextField
                fullWidth
                size="small"
                type="text"
                inputMode="decimal"
                value={rowPriceStr}
                onChange={(e) => setRowPriceStr(e.target.value)}
                error={rowError.includes('Price')}
                sx={INPUT_CONTRAST_SX}
              />
            </Box>

            <Box sx={{ width: { xs: '100%', sm: 90 } }}>
              <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
                {taxLabel} %
              </Typography>
              <TextField
                fullWidth
                size="small"
                type="text"
                inputMode="decimal"
                value={rowTaxStr}
                onChange={(e) => setRowTaxStr(e.target.value)}
                sx={INPUT_CONTRAST_SX}
              />
            </Box>

            <Button
              variant="contained"
              color="primary"
              onClick={() => void handleAddItem()}
              sx={{ minWidth: 90, height: 40, flexShrink: 0 }}
            >
              {editingKey !== null ? 'Update' : 'Add'}
            </Button>

            {editingKey !== null && (
              <Button
                variant="outlined"
                color="inherit"
                onClick={() => {
                  setEditingKey(null);
                  setProductIdInput('');
                  setFoundProduct(null);
                  setRowProductName('');
                  setRowQtyStr('1');
                  setRowPriceStr('0.00');
                  setRowTaxStr('15');
                  setRowError('');
                }}
                sx={{ height: 40, flexShrink: 0 }}
              >
                Cancel
              </Button>
            )}
          </Stack>

          {rowError && (
            <Typography variant="caption" color="error" mt={0.5} display="block" fontWeight={600}>
              {rowError}
            </Typography>
          )}
        </Box>

        {/* Purchase Grid */}
        <TableContainer component={Paper} elevation={0} sx={{ borderRadius: 0 }}>
          <Table size="small" sx={{ minWidth: 700 }}>
            <TableHead sx={TABLE_HEAD_SX}>
              <TableRow>
                <TableCell sx={{ width: 110 }}>Product ID</TableCell>
                <TableCell>Product Name</TableCell>
                <TableCell align="center" sx={{ width: 80 }}>
                  Quantity
                </TableCell>
                <TableCell align="right" sx={{ width: 115 }}>
                  Price (SAR)
                </TableCell>
                <TableCell align="center" sx={{ width: 80 }}>
                  {taxLabel} %
                </TableCell>
                <TableCell align="right" sx={{ width: 115 }}>
                  {taxLabel} Amount
                </TableCell>
                <TableCell align="right" sx={{ width: 120 }}>
                  Total (SAR)
                </TableCell>
                <TableCell align="center" sx={{ width: 50 }}>
                  Edit
                </TableCell>
                <TableCell align="center" sx={{ width: 50 }}>
                  Delete
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {lineItems.length > 0 ? (
                lineItems.map((item, idx) => {
                  const itemSub = item.quantity * item.price;
                  const taxAmt = (itemSub * item.taxRate) / 100;
                  const itemTotal = itemSub + taxAmt;
                  const isEditing = editingKey === item._key;
                  return (
                    <TableRow
                      key={item._key}
                      hover
                      sx={{
                        bgcolor: isEditing
                          ? 'action.selected'
                          : idx % 2 === 0
                            ? 'background.paper'
                            : 'action.hover',
                        '&:last-child td': { borderBottom: 0 },
                      }}
                    >
                      <TableCell
                        sx={{ fontFamily: 'monospace', fontSize: '0.78rem', fontWeight: 600 }}
                      >
                        {item.productId}
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.82rem' }}>{item.productName}</TableCell>
                      <TableCell align="center">{item.quantity}</TableCell>
                      <TableCell align="right">{formatSar(item.price)}</TableCell>
                      <TableCell align="center">{item.taxRate}%</TableCell>
                      <TableCell align="right">{formatSar(taxAmt)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {formatSar(itemTotal)}
                      </TableCell>
                      <TableCell align="center" sx={{ p: 0.5 }}>
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => handleEditRow(item._key)}
                          title="Edit row"
                        >
                          <Iconify icon="solar:pen-bold" width={16} />
                        </IconButton>
                      </TableCell>
                      <TableCell align="center" sx={{ p: 0.5 }}>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDeleteRow(item._key)}
                          title="Delete row"
                        >
                          <Iconify icon="mingcute:close-line" width={16} />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 8, color: 'text.disabled' }}>
                    Enter a Product ID or Barcode above and click <strong>Add</strong> to insert
                    items.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {formErrors.items && (
          <Typography variant="caption" color="error" sx={{ px: 2.5, py: 0.5, display: 'block' }}>
            {formErrors.items}
          </Typography>
        )}

        {/* Bottom Section */}
        <Box
          sx={{
            px: 2.5,
            py: 2,
            borderTop: '1px solid',
            borderColor: 'divider',
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            gap: 3,
            alignItems: 'flex-start',
          }}
        >
          <Box sx={{ flex: 1 }}>
            <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
              Notes:
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Enter purchase notes..."
              sx={{ mb: 1.5, ...INPUT_CONTRAST_SX }}
            />

            <Stack direction="row" spacing={1.5}>
              <Button
                variant="contained"
                color="primary"
                disabled={submitting}
                onClick={handleSubmit}
                sx={{ minWidth: 110 }}
              >
                {submitting ? <CircularProgress size={20} color="inherit" /> : 'Submit'}
              </Button>

              <Button variant="outlined" color="inherit" onClick={handleReset} sx={{ minWidth: 90 }}>
                Reset
              </Button>

              <Button
                variant="outlined"
                color="inherit"
                onClick={() => navigate('/purchase/manage')}
              >
                Cancel
              </Button>
            </Stack>
          </Box>

          <Box sx={{ width: { xs: '100%', md: 280 }, flexShrink: 0 }}>
            <Stack spacing={1.5}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="body2" color="text.secondary" fontWeight={500}>
                  Discount (SAR):
                </Typography>
                <TextField
                  size="small"
                  type="text"
                  inputMode="decimal"
                  value={discountStr}
                  onChange={(e) => setDiscountStr(e.target.value)}
                  sx={{ width: 110, ...INPUT_CONTRAST_SX }}
                  inputProps={{ style: { textAlign: 'right' } }}
                />
              </Stack>

              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="body2" color="text.secondary" fontWeight={500}>
                  {taxLabel} Total:
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {formatSar(calculatedTax)}
                </Typography>
              </Stack>

              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ pt: 1.5, borderTop: '2px solid', borderColor: 'divider' }}
              >
                <Typography variant="subtitle1" fontWeight={800} letterSpacing={0.5}>
                  TOTAL:
                </Typography>
                <Typography variant="subtitle1" fontWeight={800} color="primary.main">
                  {formatSar(finalTotal)}
                </Typography>
              </Stack>
            </Stack>
          </Box>
        </Box>
      </Card>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        message={snackbar.message}
      />
    </DashboardContent>
  );
}
