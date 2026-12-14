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
import { useParams } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';

import { useRouter } from 'src/routes/hooks';

import { CURRENCY_OPTIONS } from 'src/utils/format-number';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';
import { terminalService, type TerminalLocation } from 'src/services/terminal-service';

import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';

// ----------------------------------------------------------------------

interface TerminalFormData {
  companyName: string;
  branchName: string;
  address: string;
  phone: string;
  fax: string;
  web: string;
  email: string;
  vatregino: string;
  tax1Name: string;
  tax2Name: string;
  tax3Name: string;
  currencySign: string;
  footerMsg: string;
}

const DEFAULT_FORM_VALUES: TerminalFormData = {
  companyName: '',
  branchName: '',
  address: '',
  phone: '',
  fax: '',
  web: '',
  email: '',
  vatregino: '',
  tax1Name: 'VAT 15%',
  tax2Name: '',
  tax3Name: '',
  currencySign: 'SAR',
  footerMsg: '',
};

export function TerminalSettingsView() {
  const { currentUser, companyId: defaultCompanyId, role: userRole } = useAuth();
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

  const { id } = useParams();
  const router = useRouter();

  const [loading, setLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [existingShopId, setExistingShopId] = useState<string>('');
  const [existingStatus, setExistingStatus] = useState<string>('Active');
  const [existingId, setExistingId] = useState<number | string | undefined>(undefined);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
      setSnackbar({
        open: true,
        message,
        severity,
      });
    },
    []
  );

  const handleCloseSnackbar = () => {
    setSnackbar((prev) => ({
      ...prev,
      open: false,
    }));
  };

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TerminalFormData>({
    mode: 'onTouched',
    defaultValues: DEFAULT_FORM_VALUES,
  });

  useEffect(() => {
    let isMounted = true;

    if (!id) {
      setLoading(false);
      return () => {
        isMounted = false;
      };
    }

    setLoading(true);
    setErrorMessage(null);

    terminalService
      .getTerminalLocation(id, activeCompanyId)
      .then((data) => {
        if (!isMounted) return;
        if (data) {
          if (data.id) setExistingId(data.id);
          if (data.shopId) setExistingShopId(data.shopId);
          if (data.status) setExistingStatus(data.status);

          reset({
            companyName: data.companyName || '',
            branchName: data.branchName || '',
            address: data.address || '',
            phone: data.phone || '',
            fax: data.fax || '',
            web: data.web || '',
            email: data.email || '',
            vatregino: data.vatregino || '',
            tax1Name: data.tax1Name || '',
            tax2Name: data.tax2Name || '',
            tax3Name: data.tax3Name || '',
            currencySign: data.currencySign || '',
            footerMsg: data.footerMsg || '',
          });
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        const msg = err instanceof Error ? err.message : 'Failed to load terminal settings.';
        setErrorMessage(msg);
        showSnackbar(msg, 'error');
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [id, activeCompanyId, reset, showSnackbar]);

  const handleFormSubmit = async (data: TerminalFormData) => {
    setIsSubmitting(true);
    setErrorMessage(null);

    const derivedShopId =
      existingShopId ||
      currentUser?.shopId ||
      currentUser?.tenantId ||
      (currentUser?.id ? String(currentUser.id) : '');

    const payload: TerminalLocation = {
      ...(existingId ? { id: existingId } : {}),
      companyId: activeCompanyId ? Number(activeCompanyId) : undefined,
      shopId: derivedShopId,
      companyName: data.companyName,
      branchName: data.branchName,
      address: data.address,
      phone: data.phone,
      fax: data.fax,
      web: data.web,
      email: data.email,
      vatregino: data.vatregino,
      tax1Name: data.tax1Name,
      tax2Name: data.tax2Name,
      tax3Name: data.tax3Name,
      currencySign: data.currencySign,
      footerMsg: data.footerMsg,
      status: existingStatus,
    };

    try {
      let savedResult;
      if (id || existingId) {
        savedResult = await terminalService.updateTerminalLocation(id || existingId!, payload);
        showSnackbar('Terminal updated successfully. Redirecting...', 'success');
      } else {
        savedResult = await terminalService.saveTerminalLocation(payload);
        showSnackbar('Terminal saved successfully. Redirecting...', 'success');
      }

      if (savedResult?.id) setExistingId(savedResult.id);
      if (savedResult?.shopId) setExistingShopId(savedResult.shopId);

      setTimeout(() => {
        router.push('/dashboard/settings/terminal-list');
      }, 1000);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Failed to save terminal settings. Please try again.';
      setErrorMessage(msg);
      showSnackbar(msg, 'error');
      setIsSubmitting(false); // Only stop loading if error (on success we navigate away)
    }
  };

  return (
    <DashboardContent maxWidth="xl">
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
        gap={2}
        sx={{ mb: 4 }}
      >
        <Box>
          <Typography variant="h4" sx={{ mb: 0.5 }}>
            {id ? 'Edit Terminal' : 'Add Terminal'}
          </Typography>

          <Typography variant="body2" color="text.secondary">
            {id
              ? 'Update the details for the selected terminal.'
              : 'Add a new terminal location and configure its details.'}
          </Typography>
        </Box>

        {isSuperAdmin && (
          <Box sx={{ minWidth: 220 }}>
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
              sx={{ minWidth: 220 }}
            />
          </Box>
        )}
      </Stack>

      {errorMessage && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setErrorMessage(null)}>
          {errorMessage}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Card
          sx={{
            p: 3,
            boxShadow: (theme) => theme.customShadows?.card || 2,
            borderRadius: 2,
          }}
        >
          <form onSubmit={handleSubmit(handleFormSubmit)}>
            <CardContent sx={{ p: 0 }}>
              <Grid container spacing={3}>
                {/* Left Side */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <Stack spacing={3}>
                    <Controller
                      name="companyName"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="Company Name"
                          placeholder="Enter company name"
                          fullWidth
                          error={!!errors.companyName}
                          helperText={errors.companyName?.message}
                        />
                      )}
                    />

                    <Controller
                      name="branchName"
                      control={control}
                      rules={{ required: 'Terminal Name is required' }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="Terminal Name *"
                          placeholder="Enter terminal name"
                          fullWidth
                          error={!!errors.branchName}
                          helperText={errors.branchName?.message}
                        />
                      )}
                    />

                    <Controller
                      name="address"
                      control={control}
                      rules={{ required: 'Terminal Address is required' }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="Terminal Address *"
                          placeholder="Enter terminal address"
                          multiline
                          minRows={3}
                          fullWidth
                          error={!!errors.address}
                          helperText={errors.address?.message}
                        />
                      )}
                    />

                    <Controller
                      name="phone"
                      control={control}
                      rules={{ required: 'Phone is required' }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="Phone *"
                          placeholder="Enter phone number"
                          fullWidth
                          error={!!errors.phone}
                          helperText={errors.phone?.message}
                        />
                      )}
                    />

                    <Controller
                      name="fax"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="Fax"
                          placeholder="Enter fax number"
                          fullWidth
                          error={!!errors.fax}
                          helperText={errors.fax?.message}
                        />
                      )}
                    />

                    <Controller
                      name="web"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="Website"
                          placeholder="Enter website URL"
                          fullWidth
                          error={!!errors.web}
                          helperText={errors.web?.message}
                        />
                      )}
                    />

                    <Controller
                      name="email"
                      control={control}
                      rules={{
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: 'Invalid email address',
                        },
                      }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="Email"
                          placeholder="Enter email address"
                          fullWidth
                          error={!!errors.email}
                          helperText={errors.email?.message}
                        />
                      )}
                    />
                  </Stack>
                </Grid>

                {/* Right Side */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <Stack spacing={3}>
                    <Controller
                      name="vatregino"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="VAT Registration No"
                          placeholder="Enter 15-digit Saudi VAT Number (e.g. 3xxxxxxxxxxxxx3)"
                          fullWidth
                          error={!!errors.vatregino}
                          helperText={errors.vatregino?.message}
                        />
                      )}
                    />

                    <Controller
                      name="tax1Name"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="TAX 1 Name"
                          placeholder="Enter TAX 1 Name (e.g. 15% VAT)"
                          fullWidth
                          error={!!errors.tax1Name}
                          helperText={errors.tax1Name?.message}
                        />
                      )}
                    />

                    <Controller
                      name="tax2Name"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="TAX 2 Name"
                          placeholder="Optional secondary tax label"
                          fullWidth
                          error={!!errors.tax2Name}
                          helperText={errors.tax2Name?.message}
                        />
                      )}
                    />

                    <Controller
                      name="tax3Name"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="TAX 3 Name"
                          placeholder="Optional tertiary tax label"
                          fullWidth
                          error={!!errors.tax3Name}
                          helperText={errors.tax3Name?.message}
                        />
                      )}
                    />

                    <Controller
                      name="currencySign"
                      control={control}
                      render={({ field }) => {
                        const currentVal = (field.value || 'SAR').trim();
                        const hasOption = CURRENCY_OPTIONS.some(
                          (opt) => opt.value.toUpperCase() === currentVal.toUpperCase()
                        );
                        return (
                          <TextField
                            {...field}
                            select
                            value={currentVal}
                            label="Currency Code / Sign"
                            fullWidth
                            error={!!errors.currencySign}
                            helperText={errors.currencySign?.message}
                          >
                            {CURRENCY_OPTIONS.map((option) => (
                              <MenuItem key={option.value} value={option.value}>
                                {option.label}
                              </MenuItem>
                            ))}
                            {!hasOption && currentVal && (
                              <MenuItem value={currentVal}>{currentVal}</MenuItem>
                            )}
                          </TextField>
                        );
                      }}
                    />

                    <Controller
                      name="footerMsg"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label="Footer Message"
                          placeholder="Enter footer message for invoices"
                          multiline
                          minRows={3}
                          fullWidth
                          error={!!errors.footerMsg}
                          helperText={errors.footerMsg?.message}
                        />
                      )}
                    />
                  </Stack>
                </Grid>
              </Grid>

              <Box sx={{ mt: 4 }}>
                <Stack direction="row" justifyContent="flex-end">
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    disabled={isSubmitting}
                    sx={{
                      minWidth: 140,
                      height: 44,
                      width: {
                        xs: '100%',
                        sm: 'auto',
                      },
                    }}
                  >
                    {isSubmitting ? (
                      <CircularProgress size={24} color="inherit" />
                    ) : id ? (
                      'Update'
                    ) : (
                      'Save'
                    )}
                  </Button>
                </Stack>
              </Box>
            </CardContent>
          </form>
        </Card>
      )}

      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardContent>
  );
}
