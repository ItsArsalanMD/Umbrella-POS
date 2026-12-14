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
import { useSearchParams } from 'react-router-dom';
import { yupResolver } from '@hookform/resolvers/yup';
import { useForm, Controller } from 'react-hook-form';
import { useRef, useState, useEffect, useCallback } from 'react';

import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Snackbar from '@mui/material/Snackbar';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import InputAdornment from '@mui/material/InputAdornment';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';
import { barcodeService, SUPPORTED_BARCODE_TYPES } from 'src/services/barcodeService';

import { Iconify } from 'src/components/iconify';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';

import { LabelSchema } from '../label-schema';
import { BarcodePreview } from './barcode-preview';
import { labelService, DEFAULT_LABEL_CONFIG } from '../labelService';

import type { LabelModel, LabelProduct } from '../labelService';

const CURRENCIES = ['SAR', 'INR', 'USD', 'AED', 'EUR', 'GBP'];
const FONT_FAMILIES = ['Verdana', 'Arial', 'Roboto', 'Tahoma', 'Courier New'];
const BORDER_TYPES = ['Solid', 'Dashed', 'None'];
const FORE_COLORS = ['Black', 'Blue', 'Red', 'Green'];
const VALUE_SOURCES = ['Barcode', 'Product ID', 'Product Name', 'Manual Input'] as const;

export function CreateLabelView() {
  const [searchParams] = useSearchParams();
  const { companyId: defaultCompanyId, company: authCompany, isSuperAdmin } = useAuth();

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId || 1));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  const [products, setProducts] = useState<LabelProduct[]>([]);
  const [lookupCode, setLookupCode] = useState<string>(() => searchParams.get('code') || '');
  const [lookingUp, setLookingUp] = useState<boolean>(false);
  const [valueSource, setValueSource] = useState<string>('Barcode');

  const activeCompanyId = isSuperAdmin ? Number(selectedCompanyId) : defaultCompanyId;

  useEffect(() => {
    if (isSuperAdmin) {
      companyService
        .getCompanies()
        .then((list) => setCompaniesList(list))
        .catch(() => setCompaniesList([]));
    }
  }, [isSuperAdmin]);

  const [barcodeImageUrl, setBarcodeImageUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const previewRef = useRef<HTMLDivElement | null>(null);

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'info',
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

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<LabelModel>({
    resolver: yupResolver(LabelSchema) as never,
    defaultValues: {
      ...DEFAULT_LABEL_CONFIG,
      CompanyName: authCompany?.companyName || authCompany?.name || '',
    },
    mode: 'onChange',
  });

  const watchedValues = watch();

  // Lookup item directly via GET /api/Barcode/label-data?code=...
  const handleLookupLabelData = useCallback(
    async (codeToLookup: string) => {
      const clean = codeToLookup.trim();
      if (!clean) {
        showSnackbar('Enter a barcode or product code to look up.', 'warning');
        return;
      }

      setLookingUp(true);
      setApiError(null);
      try {
        const data = await labelService.getLabelData(clean, activeCompanyId);
        setValue('ProductCode', data.productId, { shouldValidate: true });
        setValue('Barcode', data.barcode || data.productId, { shouldValidate: true });
        setValue('CompanyName', data.companyName || authCompany?.companyName || '', {
          shouldValidate: true,
        });
        setValue(
          'TopTextDescription',
          `${data.productName}${data.unit ? ` (${data.unit})` : ''}`,
          { shouldValidate: true }
        );
        setValue('Currency', data.currency || 'SAR', { shouldValidate: true });
        setValue('Price', Number(data.retailPrice ?? 0), { shouldValidate: true });
        showSnackbar(`Loaded label data for ${data.productName} (${data.formattedPrice})`, 'success');
      } catch (err: any) {
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          `No active stock item found for '${clean}'.`;
        setApiError(msg);
        showSnackbar(msg, 'error');
      } finally {
        setLookingUp(false);
      }
    },
    [activeCompanyId, authCompany, setValue, showSnackbar]
  );

  // Auto-lookup if navigated with ?code=...
  useEffect(() => {
    const paramCode = searchParams.get('code');
    if (paramCode && paramCode.trim()) {
      setLookupCode(paramCode.trim());
      void handleLookupLabelData(paramCode.trim());
    }
  }, [searchParams, handleLookupLabelData]);

  // Load product dropdown list
  useEffect(() => {
    if (!activeCompanyId || Number.isNaN(Number(activeCompanyId))) {
      setProducts([]);
      return;
    }

    const loadProducts = async () => {
      try {
        const prodList = await labelService.getProducts(activeCompanyId);
        setProducts(prodList);
        if (!searchParams.get('code') && prodList.length > 0) {
          const first = prodList[0];
          setValue('ProductCode', first.ProductCode, { shouldValidate: true });
          setValue(
            'CompanyName',
            authCompany?.companyName || first.CompanyName || '',
            { shouldValidate: true }
          );
          setValue('TopTextDescription', first.Description, { shouldValidate: true });
          setValue('Price', first.Price, { shouldValidate: true });
          setValue('Weight', first.Weight, { shouldValidate: true });
          setValue('Barcode', first.Barcode, { shouldValidate: true });
        }
      } catch {
        showSnackbar('Failed to load products', 'error');
      }
    };
    void loadProducts();
  }, [activeCompanyId, authCompany, searchParams, setValue, showSnackbar]);

  const handleProductCodeChange = (productCode: string) => {
    const selectedProd = products.find((p) => p.ProductCode === productCode);
    if (selectedProd) {
      setValue('ProductCode', selectedProd.ProductCode, { shouldValidate: true });
      setValue(
        'CompanyName',
        authCompany?.companyName || selectedProd.CompanyName || '',
        { shouldValidate: true }
      );
      setValue('TopTextDescription', selectedProd.Description, { shouldValidate: true });
      setValue('Price', selectedProd.Price, { shouldValidate: true });
      setValue('Weight', selectedProd.Weight, { shouldValidate: true });

      let targetVal = selectedProd.Barcode;
      if (valueSource === 'Product ID') targetVal = selectedProd.ProductCode;
      if (valueSource === 'Product Name') targetVal = selectedProd.ProductName;

      setValue('Barcode', targetVal, { shouldValidate: true });
    } else {
      setValue('ProductCode', productCode, { shouldValidate: true });
    }
  };

  const handleValueSourceChange = (source: string) => {
    setValueSource(source);
    const selectedProd = products.find((p) => p.ProductCode === watchedValues.ProductCode);
    if (selectedProd) {
      if (source === 'Product ID') {
        setValue('Barcode', selectedProd.ProductCode, { shouldValidate: true });
      } else if (source === 'Product Name') {
        setValue('Barcode', selectedProd.ProductName, { shouldValidate: true });
      } else if (source === 'Barcode') {
        setValue('Barcode', selectedProd.Barcode, { shouldValidate: true });
      }
    }
  };

  // Optional backend PNG generation (for PNG download or QR code)
  const handleGenerateBarcode = async (data: LabelModel) => {
    const barcodeVal = data.Barcode?.trim();
    const barcodeType = data.BarcodeType || 'CODE128';
    const heightVal = Number(data.BarHeight) || 55;

    if (!barcodeVal) {
      showSnackbar('Please enter or select a valid barcode value.', 'warning');
      return;
    }

    setIsGenerating(true);
    setApiError(null);

    try {
      const generatedUrl = await barcodeService.generateBarcode({
        value: barcodeVal,
        type: barcodeType,
        height: heightVal,
      });

      if (barcodeImageUrl && barcodeImageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(barcodeImageUrl);
      }

      setBarcodeImageUrl(generatedUrl);
      showSnackbar('Barcode label ready!', 'success');
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : 'Failed to generate barcode from server.';
      setApiError(errorMsg);
      showSnackbar(errorMsg, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleReset = () => {
    if (barcodeImageUrl && barcodeImageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(barcodeImageUrl);
    }
    setBarcodeImageUrl(null);
    setApiError(null);
    setValueSource('Barcode');
    setLookupCode('');
    reset({
      ...DEFAULT_LABEL_CONFIG,
      CompanyName: authCompany?.companyName || '',
    });
    showSnackbar('Configuration reset to defaults.', 'info');
  };

  const handleSaveImage = async () => {
    const barcodeVal = watchedValues.Barcode?.trim();
    if (!barcodeVal) {
      showSnackbar('Enter a barcode value first.', 'warning');
      return;
    }

    try {
      const url =
        barcodeImageUrl ||
        (await barcodeService.generateBarcode({
          value: barcodeVal,
          type: watchedValues.BarcodeType || 'CODE128',
          height: Number(watchedValues.BarHeight) || 55,
        }));

      const filename = `barcode_${watchedValues.ProductCode || barcodeVal}.png`;
      const downloadLink = document.createElement('a');
      downloadLink.href = url;
      downloadLink.download = filename;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      showSnackbar(`Downloaded ${filename} successfully!`, 'success');
    } catch {
      showSnackbar('Error downloading barcode image.', 'error');
    }
  };

  // Browser print using @media print (pure web print without thermal driver or port controls)
  const handlePrint = () => {
    if (!watchedValues.Barcode?.trim()) {
      showSnackbar('Please enter or lookup a barcode before printing.', 'warning');
      return;
    }
    window.print();
  };

  return (
    <DashboardContent>
      <Stack spacing={0.5} sx={{ mb: 3, '@media print': { display: 'none !important' } }}>
        <Typography variant="h4">Create Item Label</Typography>
        <Typography variant="body2" color="text.secondary">
          Lookup item data, render Code-128 SVG barcode with retail pricing, and print via browser.
        </Typography>
      </Stack>

      {/* Quick Barcode / Item Lookup Bar (GET /api/Barcode/label-data?code=...) */}
      <Card
        sx={{
          p: 2.5,
          mb: 3,
          borderRadius: '16px',
          border: '1px solid #E5E8EB',
          '@media print': { display: 'none !important' },
        }}
      >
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
                onChange={(val) => setSelectedCompanyId(String(val || ''))}
                getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
                getOptionValue={(comp) => String(comp.companyId)}
              />
            </Grid>
          )}

          <Grid size={{ xs: 12, sm: isSuperAdmin ? 5 : 8 }}>
            <TextField
              fullWidth
              size="small"
              label="Lookup Item by Barcode or Product ID"
              placeholder="Scan barcode or enter Product ID and press Enter..."
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleLookupLabelData(lookupCode);
                }
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Iconify icon="solar:barcode-bold" width={20} sx={{ color: '#1877F2' }} />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: isSuperAdmin ? 3 : 4 }}>
            <Button
              fullWidth
              variant="contained"
              color="primary"
              disabled={lookingUp || !lookupCode.trim()}
              onClick={() => void handleLookupLabelData(lookupCode)}
              startIcon={
                lookingUp ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <Iconify icon="solar:magnifer-bold" />
                )
              }
              sx={{ height: 40 }}
            >
              {lookingUp ? 'Loading...' : 'Fetch Label Data'}
            </Button>
          </Grid>
        </Grid>
      </Card>

      <form onSubmit={handleSubmit(handleGenerateBarcode as never)}>
        <Grid container spacing={3}>
          {/* LEFT SIDE: Barcode Configuration Panel */}
          <Grid size={{ xs: 12, md: 6 }} sx={{ '@media print': { display: 'none !important' } }}>
            <Card sx={{ p: { xs: 2, sm: 3 }, borderRadius: '16px', border: '1px solid #E5E8EB' }}>
              <Typography variant="h6" sx={{ mb: 3 }}>
                Label Configuration
              </Typography>

              <Stack spacing={2.5}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="BarcodeType"
                      control={control}
                      render={({ field }) => (
                        <SearchableAutocomplete
                          fullWidth
                          size="small"
                          label="Barcode Format *"
                          options={SUPPORTED_BARCODE_TYPES}
                          value={field.value}
                          onChange={(val) => field.onChange(val || 'CODE128')}
                          error={!!errors.BarcodeType}
                          helperText={errors.BarcodeType?.message}
                          disableClearable
                        />
                      )}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="ProductCode"
                      control={control}
                      render={({ field }) => (
                        <SearchableAutocomplete
                          fullWidth
                          size="small"
                          label="Select Stock Item *"
                          placeholder="Search product code/name..."
                          options={products}
                          value={field.value || ''}
                          onChange={(val) => {
                            field.onChange(String(val || ''));
                            handleProductCodeChange(String(val || ''));
                          }}
                          getOptionLabel={(prod) => `${prod.ProductCode} - ${prod.ProductName}`}
                          getOptionValue={(prod) => prod.ProductCode}
                          error={!!errors.ProductCode}
                          helperText={errors.ProductCode?.message}
                        />
                      )}
                    />
                  </Grid>
                </Grid>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 5 }}>
                    <SearchableAutocomplete
                      fullWidth
                      size="small"
                      label="Value Source"
                      options={VALUE_SOURCES}
                      value={valueSource}
                      onChange={(val) => handleValueSourceChange(String(val || 'Manual Input'))}
                      disableClearable
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 7 }}>
                    <Controller
                      name="Barcode"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          fullWidth
                          size="small"
                          label="Barcode Value *"
                          slotProps={{ inputLabel: { shrink: true } }}
                          error={!!errors.Barcode}
                          helperText={errors.Barcode?.message}
                        />
                      )}
                    />
                  </Grid>
                </Grid>

                <Controller
                  name="CompanyName"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      fullWidth
                      size="small"
                      label="Company / Store Header"
                      slotProps={{ inputLabel: { shrink: true } }}
                      error={!!errors.CompanyName}
                      helperText={errors.CompanyName?.message}
                    />
                  )}
                />

                <Controller
                  name="TopTextDescription"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      fullWidth
                      multiline
                      rows={2}
                      size="small"
                      label="Item Title / Description"
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                  )}
                />

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 5 }}>
                    <Controller
                      name="Currency"
                      control={control}
                      render={({ field }) => (
                        <SearchableAutocomplete
                          fullWidth
                          size="small"
                          label="Currency *"
                          options={CURRENCIES}
                          value={field.value}
                          onChange={(val) => field.onChange(val || 'SAR')}
                          error={!!errors.Currency}
                          helperText={errors.Currency?.message}
                          disableClearable
                        />
                      )}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 7 }}>
                    <Controller
                      name="Price"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          fullWidth
                          type="number"
                          size="small"
                          label="Retail Price *"
                          slotProps={{ inputLabel: { shrink: true } }}
                          error={!!errors.Price}
                          helperText={errors.Price?.message}
                          inputProps={{ step: '0.01', min: '0' }}
                        />
                      )}
                    />
                  </Grid>
                </Grid>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="Weight"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          fullWidth
                          type="number"
                          size="small"
                          label="Weight (Optional)"
                          error={!!errors.Weight}
                          helperText={errors.Weight?.message}
                          inputProps={{ step: '0.1', min: '0' }}
                        />
                      )}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="BarHeight"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          fullWidth
                          type="number"
                          size="small"
                          label="Barcode Height (px)"
                          error={!!errors.BarHeight}
                          helperText={errors.BarHeight?.message || 'Default: 55'}
                          inputProps={{ min: '20', max: '200' }}
                        />
                      )}
                    />
                  </Grid>
                </Grid>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="FontFamily"
                      control={control}
                      render={({ field }) => (
                        <SearchableAutocomplete
                          fullWidth
                          size="small"
                          label="Font Family"
                          options={FONT_FAMILIES}
                          value={field.value}
                          onChange={(val) => field.onChange(val || 'Verdana')}
                          disableClearable
                        />
                      )}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="ForeColor"
                      control={control}
                      render={({ field }) => (
                        <SearchableAutocomplete
                          fullWidth
                          size="small"
                          label="Fore Color"
                          options={FORE_COLORS}
                          value={field.value}
                          onChange={(val) => field.onChange(val || 'Black')}
                          disableClearable
                        />
                      )}
                    />
                  </Grid>
                </Grid>

                <Grid container spacing={2} alignItems="center">
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Controller
                      name="BorderType"
                      control={control}
                      render={({ field }) => (
                        <SearchableAutocomplete
                          fullWidth
                          size="small"
                          label="Border Type"
                          options={BORDER_TYPES}
                          value={field.value}
                          onChange={(val) => field.onChange(val || 'Solid')}
                          disableClearable
                        />
                      )}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Stack spacing={0.5}>
                      <Controller
                        name="ShowText"
                        control={control}
                        render={({ field }) => (
                          <FormControlLabel
                            control={<Checkbox {...field} checked={field.value} size="small" />}
                            label="Show Human-Readable Code"
                          />
                        )}
                      />
                      <Controller
                        name="ShowBorder"
                        control={control}
                        render={({ field }) => (
                          <FormControlLabel
                            control={<Checkbox {...field} checked={field.value} size="small" />}
                            label="Show Border"
                          />
                        )}
                      />
                    </Stack>
                  </Grid>
                </Grid>
              </Stack>
            </Card>
          </Grid>

          {/* RIGHT SIDE: Live SVG Barcode Preview & Browser Print */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Stack spacing={3}>
              <BarcodePreview
                label={watchedValues}
                previewRef={previewRef}
                generatedBarcodeUrl={barcodeImageUrl}
                loading={isGenerating}
                error={apiError}
              />

              <Card
                sx={{
                  p: { xs: 2, sm: 3 },
                  borderRadius: '16px',
                  border: '1px solid #E5E8EB',
                  '@media print': { display: 'none !important' },
                }}
              >
                <Typography variant="h6" sx={{ mb: 2 }}>
                  Print &amp; Export Label
                </Typography>

                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 6, sm: 3 }}>
                    <Button
                      fullWidth
                      variant="contained"
                      color="primary"
                      disabled={!watchedValues.Barcode?.trim()}
                      onClick={handlePrint}
                      startIcon={<Iconify icon="solar:printer-bold" />}
                      sx={{
                        '&.Mui-disabled': {
                          color: 'text.secondary',
                          bgcolor: 'action.disabledBackground',
                        },
                      }}
                    >
                      Print
                    </Button>
                  </Grid>

                  <Grid size={{ xs: 6, sm: 3 }}>
                    <Button
                      fullWidth
                      type="submit"
                      variant="outlined"
                      color="primary"
                      disabled={isGenerating}
                      startIcon={
                        isGenerating ? (
                          <CircularProgress size={18} color="inherit" />
                        ) : (
                          <Iconify icon="solar:barcode-bold" />
                        )
                      }
                    >
                      API PNG
                    </Button>
                  </Grid>

                  <Grid size={{ xs: 6, sm: 3 }}>
                    <Button
                      fullWidth
                      variant="outlined"
                      color="inherit"
                      disabled={!watchedValues.Barcode?.trim() || isGenerating}
                      onClick={() => void handleSaveImage()}
                      startIcon={<Iconify icon="solar:download-minimalistic-bold" />}
                    >
                      Download
                    </Button>
                  </Grid>

                  <Grid size={{ xs: 6, sm: 3 }}>
                    <Button
                      fullWidth
                      variant="outlined"
                      color="error"
                      onClick={handleReset}
                      startIcon={<Iconify icon="solar:restart-bold" />}
                    >
                      Reset
                    </Button>
                  </Grid>
                </Grid>
              </Card>
            </Stack>
          </Grid>
        </Grid>
      </form>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardContent>
  );
}
