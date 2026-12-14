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

import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useRef, useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Switch from '@mui/material/Switch';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Snackbar from '@mui/material/Snackbar';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import InputAdornment from '@mui/material/InputAdornment';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';

import { uploadService, getAppImageUrl } from 'src/services/uploadService';

import { Iconify } from 'src/components/iconify';
import { SearchableAutocomplete } from 'src/components/common';

import { supplierService } from 'src/sections/supplier/supplier-service';

import { stockService } from './stock-service';
import { stockSchema, type StockFormData } from './stock-form-schema';

import type { StockItem, StockCategory, StandardUnitOption } from './types';

// ----------------------------------------------------------------------

interface StockFormDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: StockFormData) => Promise<void>;
  currentStock?: StockItem | null;
  categories: StockCategory[];
  isSubmitting: boolean;
}

// ----------------------------------------------------------------------

type SectionHeaderProps = {
  icon: string;
  title: string;
  subtitle?: string;
};

function SectionHeader({ icon, title, subtitle }: SectionHeaderProps) {
  return (
    <Box sx={{ mb: 2 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
        <Box
          sx={{
            width: 32,
            height: 32,
            borderRadius: 1,
            bgcolor: '#EDF4FE',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Iconify icon={icon} width={18} sx={{ color: '#1877F2' }} />
        </Box>
        <Typography variant="subtitle1" fontWeight={700} color="#1C252E">
          {title}
        </Typography>
      </Stack>
      {subtitle && (
        <Typography variant="caption" color="text.secondary" sx={{ pl: 0.5 }}>
          {subtitle}
        </Typography>
      )}
      <Divider sx={{ mt: 1.5 }} />
    </Box>
  );
}

// ----------------------------------------------------------------------

export function StockFormDialog({
  open,
  onClose,
  onSubmit,
  currentStock,
  categories,
  isSubmitting,
}: StockFormDialogProps) {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Supplier state (fetched on open)
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [suppliersLoading, setSuppliersLoading] = useState(false);
  const [suppliersError, setSuppliersError] = useState<string | null>(null);

  // StandardUnits state (fetched from GET /api/Stocks/standard-units)
  const [unitCategories, setUnitCategories] = useState<string[]>([]);
  const [standardUnits, setStandardUnits] = useState<StandardUnitOption[]>([]);
  const [selectedBusinessCategory, setSelectedBusinessCategory] = useState<string>('All');
  const [unitsLoading, setUnitsLoading] = useState(false);

  const fetchSuppliers = useCallback(async () => {
    setSuppliersLoading(true);
    setSuppliersError(null);
    try {
      const data = await supplierService.getSuppliers();
      setSuppliers(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load suppliers.';
      setSuppliersError(msg);
    } finally {
      setSuppliersLoading(false);
    }
  }, []);

  const fetchStandardUnits = useCallback(async () => {
    setUnitsLoading(true);
    try {
      const res = await stockService.getStandardUnits();
      setUnitCategories(res.categories);
      setStandardUnits(res.units);
    } catch {
      setUnitCategories([]);
      setStandardUnits([]);
    } finally {
      setUnitsLoading(false);
    }
  }, []);

  const isEditMode = Boolean(currentStock);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<StockFormData>({
    resolver: yupResolver(stockSchema) as never,
    defaultValues: {
      productId: '',
      productName: '',
      barcode: '',
      description: '',
      imageUrl: '',
      categoryId: 0,
      supplierId: 0,
      quantity: 0,
      reorderLevel: 5,
      units: 'PCS',
      costPrice: 0,
      standardCost: undefined,
      retailPrice: 0,
      discount: 0,
      taxType: 'VAT',
      vatRate: 15,
      isTaxExempt: false,
      tax: 15,
      rackNo: '',
      position: '',
    },
  });

  const watchedUnits = watch('units');
  const watchedProductId = watch('productId');
  const watchedIsTaxExempt = watch('isTaxExempt');
  const watchedTaxType = watch('taxType');

  const findMatchingStandardUnit = useCallback(
    (unitValue?: string | null): StandardUnitOption | null => {
      const clean = (unitValue ?? '').trim().toLowerCase();
      if (!clean) return null;
      return (
        standardUnits.find(
          (u) =>
            u.code.toLowerCase() === clean ||
            u.name.toLowerCase() === clean ||
            (u.aliases ?? []).some((a) => a.toLowerCase() === clean)
        ) ?? null
      );
    },
    [standardUnits]
  );

  const activeUnitMeta = useMemo(
    () => findMatchingStandardUnit(watchedUnits),
    [findMatchingStandardUnit, watchedUnits]
  );

  const visibleUnitChips = useMemo(() => {
    if (selectedBusinessCategory === 'All') {
      return standardUnits.slice(0, 12);
    }
    return standardUnits.filter(
      (u) => u.businessCategory.toLowerCase() === selectedBusinessCategory.toLowerCase()
    );
  }, [standardUnits, selectedBusinessCategory]);

  useEffect(() => {
    if (open) {
      void fetchSuppliers();
      void fetchStandardUnits();

      if (currentStock) {
        const matchedId = currentStock.supplierId || currentStock.supplier?.supplierId || 0;
        const isExempt = Boolean(currentStock.isTaxExempt);
        const resolvedVat = isExempt
          ? 0
          : currentStock.vatRate !== undefined && currentStock.vatRate !== null
            ? Number(currentStock.vatRate)
            : Number(currentStock.tax ?? 15);

        reset({
          productId: currentStock.productId ?? '',
          productName: currentStock.productName ?? '',
          barcode: currentStock.barcode ?? '',
          description: currentStock.description ?? '',
          imageUrl: currentStock.imageUrl ?? '',
          categoryId: currentStock.categoryId ?? 0,
          supplierId: matchedId,
          quantity: currentStock.quantity ?? 0,
          reorderLevel: currentStock.reorderLevel ?? 5,
          units: currentStock.units ?? 'PCS',
          costPrice: currentStock.costPrice ?? 0,
          standardCost:
            currentStock.standardCost !== undefined && currentStock.standardCost !== null
              ? Number(currentStock.standardCost)
              : undefined,
          retailPrice: currentStock.retailPrice ?? 0,
          discount: currentStock.discount ?? 0,
          taxType: (currentStock.taxType === 'GST' ? 'GST' : 'VAT') as 'VAT' | 'GST',
          vatRate: resolvedVat,
          isTaxExempt: isExempt,
          tax: isExempt ? 0 : Number(currentStock.tax ?? resolvedVat),
          rackNo: currentStock.rackNo ?? '',
          position: currentStock.position ?? '',
        });
        setImagePreview(
          currentStock.imageUrl ? getAppImageUrl(currentStock.imageUrl) || null : null
        );
      } else {
        reset({
          productId: '',
          productName: '',
          barcode: '',
          description: '',
          imageUrl: '',
          categoryId: 0,
          supplierId: 0,
          quantity: 0,
          reorderLevel: 5,
          units: 'PCS',
          costPrice: 0,
          standardCost: undefined,
          retailPrice: 0,
          discount: 0,
          taxType: 'VAT',
          vatRate: 15,
          isTaxExempt: false,
          tax: 15,
          rackNo: '',
          position: '',
        });
        setImagePreview(null);
      }
      setSelectedBusinessCategory('All');
    }
  }, [open, currentStock]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-select business category if editing an item whose unit belongs to a specific category
  useEffect(() => {
    if (open && currentStock?.units && standardUnits.length > 0) {
      const matched = findMatchingStandardUnit(currentStock.units);
      if (matched) {
        setSelectedBusinessCategory(matched.businessCategory);
      }
    }
  }, [open, currentStock, standardUnits, findMatchingStandardUnit]);

  const processImageFile = async (file: File) => {
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type.toLowerCase())) {
      setSuppliersError('Invalid image format. Please select PNG, JPG, JPEG, or WEBP.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setSuppliersError('Image file size exceeds maximum limit of 5 MB.');
      return;
    }

    const localPreviewUrl = URL.createObjectURL(file);
    setImagePreview(localPreviewUrl);

    try {
      setUploadingImage(true);
      const uploadedUrl = await uploadService.uploadImage(file, 'stocks');
      setValue('imageUrl', uploadedUrl, { shouldValidate: true, shouldDirty: true });
      setImagePreview(getAppImageUrl(uploadedUrl) || localPreviewUrl);
    } catch (error: any) {
      console.error('Failed to upload image:', error);
      setSuppliersError(error.message || 'Failed to upload image.');
      setImagePreview(null);
      setValue('imageUrl', '', { shouldValidate: true, shouldDirty: true });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) void processImageFile(file);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void processImageFile(file);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleClear = () => {
    reset({
      productId: '',
      productName: '',
      barcode: '',
      description: '',
      imageUrl: '',
      categoryId: 0,
      supplierId: 0,
      quantity: 0,
      reorderLevel: 5,
      units: 'PCS',
      costPrice: 0,
      standardCost: undefined,
      retailPrice: 0,
      discount: 0,
      taxType: 'VAT',
      vatRate: 15,
      isTaxExempt: false,
      tax: 15,
      rackNo: '',
      position: '',
    });
    setSelectedBusinessCategory('All');
    setImagePreview(null);
  };

  const numberFieldProps = (
    field: { onChange: (v: number | string | undefined) => void } & Record<string, unknown>
  ) => ({
    ...field,
    type: 'number',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      field.onChange(e.target.value === '' ? '' : Number(e.target.value)),
  });

  return (
    <Dialog
      open={open}
      onClose={isSubmitting ? undefined : onClose}
      maxWidth={false}
      fullWidth
      PaperProps={{
        sx: {
          width: { xs: '100%', md: 1140 },
          maxWidth: '100%',
          borderRadius: 2,
        },
      }}
    >
      {/* Dialog Header */}
      <DialogTitle sx={{ pb: 0 }}>
        <Stack
          direction="row"
          alignItems="flex-start"
          justifyContent="space-between"
          sx={{ pt: 0.5 }}
        >
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: 1.5,
                bgcolor: '#1877F2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Iconify icon="solar:box-bold" width={24} sx={{ color: 'common.white' }} />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={700} color="#1C252E">
                {isEditMode ? 'Edit Stock Item' : 'Add New Stock Item'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {isEditMode
                  ? 'Update product details, Standard Units, barcode, and pricing/VAT settings.'
                  : 'Add a new product into inventory with Standard Units and VAT settings.'}
              </Typography>
            </Box>
          </Stack>

          <IconButton onClick={onClose} disabled={isSubmitting} size="small" sx={{ mt: 0.5 }}>
            <Iconify icon="solar:close-circle-bold" width={22} />
          </IconButton>
        </Stack>
        <Divider sx={{ mt: 2 }} />
      </DialogTitle>

      {/* Form Body */}
      <form onSubmit={handleSubmit(onSubmit as never)}>
        <DialogContent sx={{ pt: 3, pb: 2, px: 3 }}>
          <Grid container spacing={3}>
            {/* LEFT COLUMN: Product Information & StandardUnits */}
            <Grid size={{ xs: 12, md: 6 }}>
              <SectionHeader
                icon="solar:box-minimalistic-bold-duotone"
                title="Product Information & Units"
                subtitle="Identity, barcode, classification, and industry-standard unit"
              />

              <Stack spacing={2.25}>
                {/* Product ID & Barcode */}
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="productId"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="Product ID"
                          required
                          fullWidth
                          size="small"
                          disabled={isEditMode}
                          error={!!errors.productId}
                          helperText={
                            errors.productId?.message ??
                            (isEditMode ? 'Product ID is locked' : 'Unique SKU / Product code')
                          }
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <Iconify
                                  icon="solar:hashtag-bold"
                                  width={16}
                                  sx={{ color: 'text.disabled' }}
                                />
                              </InputAdornment>
                            ),
                          }}
                        />
                      )}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="barcode"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          value={field.value ?? ''}
                          label="Barcode (EAN / Code-128)"
                          fullWidth
                          size="small"
                          placeholder="Scan or enter barcode"
                          error={!!errors.barcode}
                          helperText={errors.barcode?.message ?? 'Used for F2 scan & labels'}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <Iconify
                                  icon="solar:barcode-bold"
                                  width={16}
                                  sx={{ color: 'text.disabled' }}
                                />
                              </InputAdornment>
                            ),
                            endAdornment: watchedProductId ? (
                              <InputAdornment position="end">
                                <Tooltip title="Copy Product ID as Barcode">
                                  <IconButton
                                    size="small"
                                    onClick={() =>
                                      setValue('barcode', watchedProductId, {
                                        shouldDirty: true,
                                      })
                                    }
                                  >
                                    <Iconify icon="solar:copy-bold" width={15} />
                                  </IconButton>
                                </Tooltip>
                              </InputAdornment>
                            ) : undefined,
                          }}
                        />
                      )}
                    />
                  </Grid>
                </Grid>

                {/* Product Name */}
                <Controller
                  name="productName"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Product Name"
                      required
                      fullWidth
                      size="small"
                      error={!!errors.productName}
                      helperText={errors.productName?.message}
                      placeholder="e.g. Fresh Whole Milk 1L"
                    />
                  )}
                />

                {/* Description */}
                <Controller
                  name="description"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Description"
                      fullWidth
                      size="small"
                      multiline
                      rows={2}
                      error={!!errors.description}
                      helperText={errors.description?.message}
                      placeholder="Brief description of the product..."
                    />
                  )}
                />

                {/* Category & Supplier */}
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="categoryId"
                      control={control}
                      render={({ field }) => (
                        <SearchableAutocomplete
                          fullWidth
                          size="small"
                          label="Category"
                          placeholder="Select category..."
                          required
                          options={categories}
                          value={field.value || ''}
                          onChange={(val) => field.onChange(Number(val || 0))}
                          getOptionLabel={(cat) => cat.categoryName}
                          getOptionValue={(cat) => cat.categoryId}
                          error={!!errors.categoryId}
                          helperText={errors.categoryId?.message}
                        />
                      )}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="supplierId"
                      control={control}
                      render={({ field }) => (
                        <SearchableAutocomplete
                          fullWidth
                          size="small"
                          label="Supplier"
                          placeholder="Select supplier..."
                          required
                          options={suppliers}
                          loading={suppliersLoading}
                          value={field.value || ''}
                          onChange={(val) => field.onChange(Number(val || 0))}
                          getOptionLabel={(option) =>
                            option.companyName
                              ? `${option.companyName} (${option.name})`
                              : option.name
                          }
                          getOptionValue={(option) => option.supplierId}
                          error={!!errors.supplierId}
                          helperText={errors.supplierId?.message}
                        />
                      )}
                    />
                  </Grid>
                </Grid>

                {/* Quantity, Reorder Level, and Custom Unit Code */}
                <Grid container spacing={2}>
                  <Grid size={{ xs: 4 }}>
                    <Controller
                      name="quantity"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...numberFieldProps(field)}
                          label="Quantity"
                          required
                          fullWidth
                          size="small"
                          error={!!errors.quantity}
                          helperText={errors.quantity?.message}
                          inputProps={{ min: 0, step: 'any' }}
                        />
                      )}
                    />
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <Controller
                      name="reorderLevel"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...numberFieldProps(field)}
                          label="Reorder Level"
                          fullWidth
                          size="small"
                          error={!!errors.reorderLevel}
                          helperText={errors.reorderLevel?.message ?? 'Default: 5'}
                          inputProps={{ min: 0, step: 'any' }}
                        />
                      )}
                    />
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <Controller
                      name="units"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="Unit Code"
                          required
                          fullWidth
                          size="small"
                          error={!!errors.units}
                          helperText={errors.units?.message}
                          placeholder="PCS, KG, Gram (G)..."
                        />
                      )}
                    />
                  </Grid>
                </Grid>

                {/* Business-Category StandardUnits Picker */}
                <Box
                  sx={{
                    p: 1.75,
                    borderRadius: 2,
                    bgcolor: '#F9FAFB',
                    border: '1px solid #E5E8EB',
                  }}
                >
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{ mb: 1 }}
                  >
                    <Typography variant="caption" fontWeight={700} color="#1C252E">
                      StandardUnits Business Category Picker
                    </Typography>
                    {unitsLoading && <CircularProgress size={14} />}
                  </Stack>

                  {/* 9 Business Category Tabs/Chips */}
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 1.25 }}>
                    <Chip
                      label="All Sectors"
                      size="small"
                      onClick={() => setSelectedBusinessCategory('All')}
                      sx={{
                        fontSize: 11,
                        fontWeight: 600,
                        borderRadius: '6px',
                        bgcolor: selectedBusinessCategory === 'All' ? '#1C252E' : '#FFFFFF',
                        color: selectedBusinessCategory === 'All' ? '#FFFFFF' : '#637381',
                        border: '1px solid #DFE3E8',
                        '&:hover': {
                          bgcolor: selectedBusinessCategory === 'All' ? '#2D3A47' : '#EDF4FE',
                        },
                      }}
                    />
                    {unitCategories.map((cat, idx) => {
                      const isSelected = selectedBusinessCategory === cat;
                      return (
                        <Chip
                          key={`${cat}-${idx}`}
                          label={cat}
                          size="small"
                          onClick={() => setSelectedBusinessCategory(cat)}
                          sx={{
                            fontSize: 11,
                            fontWeight: 600,
                            borderRadius: '6px',
                            bgcolor: isSelected ? '#1C252E' : '#FFFFFF',
                            color: isSelected ? '#FFFFFF' : '#637381',
                            border: '1px solid',
                            borderColor: isSelected ? '#1C252E' : '#DFE3E8',
                            '&:hover': {
                              bgcolor: isSelected ? '#2D3A47' : '#EDF4FE',
                            },
                          }}
                        />
                      );
                    })}
                  </Box>

                  {/* Quick-Select Unit Chips */}
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    display="block"
                    sx={{ mb: 0.75, fontWeight: 600 }}
                  >
                    Quick Select Unit:
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 1.25 }}>
                    {visibleUnitChips.map((u) => {
                      const isSelected =
                        (watchedUnits ?? '').trim().toLowerCase() === u.code.toLowerCase();
                      return (
                        <Tooltip
                          key={`${u.businessCategory}-${u.code}`}
                          title={`${u.name} (${u.businessCategory}) — ${u.purpose}`}
                        >
                          <Chip
                            label={u.code}
                            size="small"
                            onClick={() =>
                              setValue('units', u.code, {
                                shouldValidate: true,
                                shouldDirty: true,
                              })
                            }
                            sx={{
                              fontSize: 11,
                              fontWeight: isSelected ? 700 : 600,
                              borderRadius: '6px',
                              bgcolor: isSelected ? '#1877F2' : '#F4F6F8',
                              color: isSelected ? '#FFFFFF' : '#1C252E',
                              border: '1px solid',
                              borderColor: isSelected ? '#1877F2' : '#DFE3E8',
                              '&:hover': {
                                bgcolor: isSelected ? '#0C63D4' : '#EDF4FE',
                                color: isSelected ? '#FFFFFF' : '#1877F2',
                                borderColor: '#1877F2',
                              },
                            }}
                          />
                        </Tooltip>
                      );
                    })}
                  </Box>

                  {/* Unit Purpose Hint */}
                  <Box
                    sx={{
                      p: 1,
                      borderRadius: 1,
                      bgcolor: '#FFFFFF',
                      border: '1px solid #E5E8EB',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                    }}
                  >
                    <Box>
                      <Typography variant="caption" fontWeight={700} color="#1C252E" display="block">
                        Unit: {activeUnitMeta ? activeUnitMeta.code : watchedUnits || 'Custom'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {activeUnitMeta
                          ? `Purpose: ${activeUnitMeta.purpose}`
                          : 'Custom inventory measurement unit'}
                      </Typography>
                    </Box>
                    <Chip
                      size="small"
                      label={activeUnitMeta ? activeUnitMeta.businessCategory : 'Custom'}
                      sx={{
                        fontSize: 10,
                        fontWeight: 700,
                        bgcolor: activeUnitMeta ? '#E6F8F0' : '#EDF4FE',
                        color: activeUnitMeta ? '#00A76F' : '#1877F2',
                      }}
                    />
                  </Box>
                </Box>
              </Stack>
            </Grid>

            {/* RIGHT COLUMN: Pricing, VAT & Storage */}
            <Grid size={{ xs: 12, md: 6 }}>
              <SectionHeader
                icon="solar:dollar-minimalistic-bold-duotone"
                title="Pricing, VAT & Storage"
                subtitle="Configure SAR cost/retail prices, Saudi VAT (15%), and rack location"
              />

              <Stack spacing={2.25}>
                {/* Cost Price, Standard Cost & Retail Price in SAR */}
                <Grid container spacing={2}>
                  <Grid size={{ xs: 4 }}>
                    <Controller
                      name="costPrice"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...numberFieldProps(field)}
                          label="Cost Price"
                          required
                          fullWidth
                          size="small"
                          error={!!errors.costPrice}
                          helperText={errors.costPrice?.message}
                          inputProps={{ min: 0, step: '0.01' }}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <Typography variant="caption" fontWeight={700} color="text.secondary">
                                  SAR
                                </Typography>
                              </InputAdornment>
                            ),
                          }}
                        />
                      )}
                    />
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <Controller
                      name="standardCost"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          type="number"
                          value={field.value ?? ''}
                          onChange={(e) =>
                            field.onChange(
                              e.target.value === '' ? undefined : Number(e.target.value)
                            )
                          }
                          label="Standard Cost"
                          fullWidth
                          size="small"
                          error={!!errors.standardCost}
                          helperText={errors.standardCost?.message ?? 'COGS valuation'}
                          inputProps={{ min: 0, step: '0.01' }}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <Typography variant="caption" fontWeight={700} color="text.secondary">
                                  SAR
                                </Typography>
                              </InputAdornment>
                            ),
                          }}
                        />
                      )}
                    />
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <Controller
                      name="retailPrice"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...numberFieldProps(field)}
                          label="Retail Price"
                          required
                          fullWidth
                          size="small"
                          error={!!errors.retailPrice}
                          helperText={errors.retailPrice?.message}
                          inputProps={{ min: 0, step: '0.01' }}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <Typography variant="caption" fontWeight={700} color="text.secondary">
                                  SAR
                                </Typography>
                              </InputAdornment>
                            ),
                          }}
                        />
                      )}
                    />
                  </Grid>
                </Grid>

                {/* Discount, Tax Type, VAT Rate, IsTaxExempt */}
                <Grid container spacing={2} alignItems="center">
                  <Grid size={{ xs: 4 }}>
                    <Controller
                      name="discount"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...numberFieldProps(field)}
                          label="Discount %"
                          fullWidth
                          size="small"
                          error={!!errors.discount}
                          helperText={errors.discount?.message ?? '0 – 100'}
                          inputProps={{ min: 0, max: 100, step: '0.01' }}
                          InputProps={{
                            endAdornment: (
                              <InputAdornment position="end">
                                <Typography variant="caption" color="text.secondary">
                                  %
                                </Typography>
                              </InputAdornment>
                            ),
                          }}
                        />
                      )}
                    />
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <Controller
                      name="taxType"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          select
                          label="Tax Type"
                          fullWidth
                          size="small"
                          value={field.value || 'VAT'}
                        >
                          <MenuItem value="VAT">VAT (KSA)</MenuItem>
                          <MenuItem value="GST">GST</MenuItem>
                        </TextField>
                      )}
                    />
                  </Grid>
                  <Grid size={{ xs: 4 }}>
                    <Controller
                      name="vatRate"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          type="number"
                          label={watchedTaxType === 'GST' ? 'Tax Rate %' : 'VAT Rate %'}
                          fullWidth
                          size="small"
                          disabled={Boolean(watchedIsTaxExempt)}
                          value={watchedIsTaxExempt ? 0 : (field.value ?? 15)}
                          onChange={(e) => {
                            const val = e.target.value === '' ? 0 : Number(e.target.value);
                            field.onChange(val);
                            setValue('tax', val, { shouldDirty: true });
                          }}
                          error={!!errors.vatRate}
                          helperText={
                            watchedIsTaxExempt
                              ? 'Tax Exempt (0%)'
                              : (errors.vatRate?.message ?? 'Default: 15%')
                          }
                          inputProps={{ min: 0, max: 100, step: '0.01' }}
                          InputProps={{
                            endAdornment: (
                              <InputAdornment position="end">
                                <Typography variant="caption" color="text.secondary">
                                  %
                                </Typography>
                              </InputAdornment>
                            ),
                          }}
                        />
                      )}
                    />
                  </Grid>
                </Grid>

                {/* Tax Exempt Switch */}
                <Box
                  sx={{
                    px: 1.5,
                    py: 0.75,
                    borderRadius: 1.5,
                    bgcolor: watchedIsTaxExempt ? '#FFF7E6' : '#F4F6F8',
                    border: '1px solid',
                    borderColor: watchedIsTaxExempt ? '#FFAB00' : '#E5E8EB',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Box>
                    <Typography variant="body2" fontWeight={600} color="#1C252E">
                      Zero-Rated / Tax Exempt Item
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      When enabled, 0% VAT applies in POS and ZATCA invoice lines.
                    </Typography>
                  </Box>
                  <Controller
                    name="isTaxExempt"
                    control={control}
                    render={({ field }) => (
                      <FormControlLabel
                        sx={{ mr: 0 }}
                        control={
                          <Switch
                            checked={Boolean(field.value)}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              field.onChange(checked);
                              if (checked) {
                                setValue('vatRate', 0, { shouldDirty: true });
                                setValue('tax', 0, { shouldDirty: true });
                              } else {
                                setValue('vatRate', 15, { shouldDirty: true });
                                setValue('tax', 15, { shouldDirty: true });
                              }
                            }}
                          />
                        }
                        label={field.value ? 'Exempt' : 'Taxable'}
                      />
                    )}
                  />
                </Box>

                {/* Rack + Position side by side */}
                <Grid container spacing={2}>
                  <Grid size={{ xs: 6 }}>
                    <Controller
                      name="rackNo"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="Rack Number"
                          fullWidth
                          size="small"
                          error={!!errors.rackNo}
                          helperText={errors.rackNo?.message}
                          placeholder="e.g. A1"
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <Iconify
                                  icon="solar:archive-minimalistic-bold"
                                  width={16}
                                  sx={{ color: 'text.disabled' }}
                                />
                              </InputAdornment>
                            ),
                          }}
                        />
                      )}
                    />
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Controller
                      name="position"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="Position"
                          fullWidth
                          size="small"
                          error={!!errors.position}
                          helperText={errors.position?.message}
                          placeholder="e.g. Shelf 3"
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <Iconify
                                  icon="solar:map-point-bold"
                                  width={16}
                                  sx={{ color: 'text.disabled' }}
                                />
                              </InputAdornment>
                            ),
                          }}
                        />
                      )}
                    />
                  </Grid>
                </Grid>

                {/* Image Upload */}
                <Box>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{ mb: 1 }}
                  >
                    <Typography variant="subtitle2" color="text.secondary">
                      Product Image
                    </Typography>
                    <Chip label="Optional" size="small" variant="outlined" sx={{ fontSize: 11 }} />
                  </Stack>

                  <Box
                    onClick={() => !imagePreview && fileInputRef.current?.click()}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    sx={{
                      width: '100%',
                      height: 150,
                      border: '2px dashed',
                      borderColor: isDragOver ? '#1877F2' : '#DFE3E8',
                      borderRadius: 2,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: imagePreview ? 'default' : 'pointer',
                      position: 'relative',
                      overflow: 'hidden',
                      bgcolor: isDragOver ? '#EDF4FE' : '#F9FAFB',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        borderColor: imagePreview ? '#DFE3E8' : '#1877F2',
                        bgcolor: imagePreview ? '#F9FAFB' : '#EDF4FE',
                      },
                    }}
                  >
                    {imagePreview ? (
                      <>
                        <Box
                          component="img"
                          src={imagePreview}
                          alt="Product preview"
                          sx={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                          }}
                        />
                        <Box
                          sx={{
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            display: 'flex',
                            gap: 0.5,
                          }}
                        >
                          <IconButton
                            type="button"
                            size="small"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (fileInputRef.current) {
                                fileInputRef.current.value = '';
                                fileInputRef.current.click();
                              }
                            }}
                            sx={{
                              bgcolor: 'background.paper',
                              boxShadow: 1,
                              '&:hover': { bgcolor: '#EDF4FE' },
                            }}
                          >
                            <Iconify icon="solar:pen-bold" width={14} />
                          </IconButton>
                          <IconButton
                            type="button"
                            size="small"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setImagePreview(null);
                              setValue('imageUrl', '', { shouldValidate: true, shouldDirty: true });
                            }}
                            sx={{
                              bgcolor: 'background.paper',
                              boxShadow: 1,
                              '&:hover': { bgcolor: '#FFEFEA' },
                            }}
                          >
                            <Iconify icon="solar:close-circle-bold" width={14} />
                          </IconButton>
                        </Box>
                      </>
                    ) : uploadingImage ? (
                      <Stack alignItems="center" spacing={1}>
                        <CircularProgress size={32} />
                        <Typography variant="caption" color="text.secondary">
                          Uploading product image...
                        </Typography>
                      </Stack>
                    ) : (
                      <Stack alignItems="center" spacing={1}>
                        <Iconify
                          icon="solar:camera-add-bold-duotone"
                          width={38}
                          sx={{ color: 'text.disabled' }}
                        />
                        <Typography variant="body2" color="text.disabled" fontWeight={500}>
                          Click or drag & drop to upload
                        </Typography>
                        <Typography variant="caption" color="text.disabled">
                          PNG, JPG, JPEG, WEBP
                        </Typography>
                      </Stack>
                    )}
                  </Box>

                  <input
                    ref={fileInputRef}
                    type="file"
                    hidden
                    accept="image/png, image/jpeg, image/jpg, image/webp"
                    onClick={(e) => {
                      (e.target as HTMLInputElement).value = '';
                    }}
                    onChange={handleImageChange}
                  />
                </Box>
              </Stack>
            </Grid>
          </Grid>
        </DialogContent>

        {/* Dialog Footer */}
        <Divider />
        <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
          <Button
            variant="outlined"
            color="inherit"
            onClick={onClose}
            disabled={isSubmitting}
            startIcon={<Iconify icon="solar:close-circle-bold" width={18} />}
          >
            Cancel
          </Button>

          {!isEditMode && (
            <Button
              variant="outlined"
              color="primary"
              onClick={handleClear}
              disabled={isSubmitting}
              startIcon={<Iconify icon="solar:eraser-bold" width={18} />}
            >
              Clear
            </Button>
          )}

          <Button
            variant="contained"
            color="primary"
            type="submit"
            disabled={isSubmitting}
            startIcon={
              isSubmitting ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <Iconify icon="solar:diskette-bold" width={18} />
              )
            }
            sx={{ minWidth: 130 }}
          >
            {isSubmitting ? 'Saving…' : isEditMode ? 'Update Item' : 'Save Item'}
          </Button>
        </DialogActions>
      </form>

      <Snackbar
        open={Boolean(suppliersError)}
        autoHideDuration={5000}
        onClose={() => setSuppliersError(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={() => setSuppliersError(null)} severity="error" sx={{ width: '100%' }}>
          {suppliersError}
        </Alert>
      </Snackbar>
    </Dialog>
  );
}
