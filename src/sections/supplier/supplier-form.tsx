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
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useRef, useState, useEffect, forwardRef, useImperativeHandle } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';

import { uploadService, getAppImageUrl } from 'src/services/uploadService';

import { SearchableAutocomplete } from 'src/components/common';

import { supplierSchema, type SupplierFormData } from './supplier-schema';

import type { SupplierItem, SupplierPayload } from './supplier-types';

export interface SupplierFormHandle {
  resetForm: () => void;
  focusNameField: () => void;
  setFieldError: (fieldName: keyof SupplierFormData, message: string) => void;
}

interface SupplierFormProps {
  initialValues?: SupplierItem | null;
  onSubmit: (data: Omit<SupplierPayload, 'companyId'>) => Promise<void>;
  isSubmitting: boolean;
  onCancel?: () => void;
  submitButtonText?: string;
}

const DEFAULT_FORM_VALUES: SupplierFormData = {
  name: '',
  companyName: '',
  logoUrl: '',
  phone: '',
  gstin: '',
  city: '',
  emailAddress: '',
  status: 'Active',
};

export const SupplierForm = forwardRef<SupplierFormHandle, SupplierFormProps>(
  ({ initialValues, onSubmit, isSubmitting, onCancel, submitButtonText = 'Save' }, ref) => {
    const nameInputRef = useRef<HTMLInputElement>(null);
    const [uploadingLogo, setUploadingLogo] = useState(false);
    const [logoPreview, setLogoPreview] = useState<string | null>(null);

    const {
      control,
      handleSubmit,
      reset,
      setError,
      setValue,
      formState: { errors, isValid },
    } = useForm<SupplierFormData>({
      resolver: yupResolver(supplierSchema),
      mode: 'onChange',
      defaultValues: DEFAULT_FORM_VALUES,
    });

    useEffect(() => {
      if (initialValues) {
        const computedStatus =
          initialValues.status || (initialValues.isActive === false ? 'Inactive' : 'Active');
        reset({
          name: initialValues.name || '',
          companyName: initialValues.companyName || '',
          logoUrl: initialValues.logoUrl || '',
          phone: initialValues.phone || '',
          gstin: initialValues.gstin || '',
          city: initialValues.city || '',
          emailAddress: initialValues.emailAddress || '',
          status: (computedStatus === 'Inactive' ? 'Inactive' : 'Active') as 'Active' | 'Inactive',
        });
        setLogoPreview(
          initialValues.logoUrl ? getAppImageUrl(initialValues.logoUrl) || null : null
        );
      } else {
        reset(DEFAULT_FORM_VALUES);
        setLogoPreview(null);
      }
    }, [initialValues, reset]);

    const focusNameField = () => {
      setTimeout(() => {
        if (nameInputRef.current) {
          nameInputRef.current.focus();
        }
      }, 50);
    };

    const handleReset = () => {
      if (initialValues) {
        const computedStatus =
          initialValues.status || (initialValues.isActive === false ? 'Inactive' : 'Active');
        reset({
          name: initialValues.name || '',
          companyName: initialValues.companyName || '',
          logoUrl: initialValues.logoUrl || '',
          phone: initialValues.phone || '',
          gstin: initialValues.gstin || '',
          city: initialValues.city || '',
          emailAddress: initialValues.emailAddress || '',
          status: (computedStatus === 'Inactive' ? 'Inactive' : 'Active') as 'Active' | 'Inactive',
        });
        setLogoPreview(
          initialValues.logoUrl ? getAppImageUrl(initialValues.logoUrl) || null : null
        );
      } else {
        reset(DEFAULT_FORM_VALUES);
        setLogoPreview(null);
      }
      focusNameField();
    };

    useImperativeHandle(ref, () => ({
      resetForm: () => {
        reset(DEFAULT_FORM_VALUES);
        setLogoPreview(null);
        focusNameField();
      },
      focusNameField,
      setFieldError: (fieldName: keyof SupplierFormData, message: string) => {
        setError(fieldName, { type: 'manual', message });
      },
    }));

    const handleCancelClick = () => {
      handleReset();
      if (onCancel) {
        onCancel();
      }
    };

    const handleFormSubmit = async (data: SupplierFormData) => {
      const payload: Omit<SupplierPayload, 'companyId'> = {
        supplierId: initialValues?.supplierId ?? 0,
        name: data.name,
        companyName: data.companyName,
        logoUrl: data.logoUrl || '',
        phone: data.phone,
        gstin: data.gstin || '',
        city: data.city,
        emailAddress: data.emailAddress || '',
        isActive: data.status === 'Active',
        status: data.status,
      };
      await onSubmit(payload);
    };

    return (
      <Card sx={{ p: 3, boxShadow: (theme) => theme.customShadows?.card || 2, borderRadius: 2 }}>
        <form onSubmit={handleSubmit(handleFormSubmit)}>
          <CardContent sx={{ p: 0 }}>
            <Grid container spacing={3}>
              {/* ── LEFT COLUMN ──────────────────────────────────────── */}
              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <Stack spacing={3}>
                  <Controller
                    name="name"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        inputRef={(e) => {
                          field.ref(e);
                          (
                            nameInputRef as React.MutableRefObject<HTMLInputElement | null>
                          ).current = e;
                        }}
                        label="Name *"
                        placeholder="Enter supplier name"
                        slotProps={{ inputLabel: { shrink: true } }}
                        fullWidth
                        error={!!errors.name}
                        helperText={errors.name?.message}
                      />
                    )}
                  />

                  <Controller
                    name="companyName"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Company Name *"
                        placeholder="Enter company name"
                        slotProps={{ inputLabel: { shrink: true } }}
                        fullWidth
                        error={!!errors.companyName}
                        helperText={errors.companyName?.message}
                      />
                    )}
                  />

                  <Controller
                    name="phone"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Phone *"
                        placeholder="Enter phone number"
                        slotProps={{ inputLabel: { shrink: true } }}
                        fullWidth
                        error={!!errors.phone}
                        helperText={errors.phone?.message}
                        onChange={(e) => {
                          const onlyDigits = e.target.value.replace(/\D/g, '').slice(0, 15);
                          field.onChange(onlyDigits);
                        }}
                        inputProps={{
                          maxLength: 15,
                          inputMode: 'numeric',
                          pattern: '[0-9]*',
                        }}
                      />
                    )}
                  />
                </Stack>
              </Grid>

              {/* ── CENTER COLUMN ────────────────────────────────────── */}
              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <Stack spacing={3}>
                  <Controller
                    name="gstin"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="VAT / Tax Number"
                        placeholder="Enter VAT Number (optional)"
                        slotProps={{ inputLabel: { shrink: true } }}
                        fullWidth
                        error={!!errors.gstin}
                        helperText={errors.gstin?.message}
                      />
                    )}
                  />

                  <Controller
                    name="city"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="City *"
                        placeholder="Enter city"
                        slotProps={{ inputLabel: { shrink: true } }}
                        fullWidth
                        error={!!errors.city}
                        helperText={errors.city?.message}
                      />
                    )}
                  />

                  <Controller
                    name="emailAddress"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Email Address"
                        placeholder="Enter email address"
                        slotProps={{ inputLabel: { shrink: true } }}
                        fullWidth
                        error={!!errors.emailAddress}
                        helperText={errors.emailAddress?.message}
                      />
                    )}
                  />
                </Stack>
              </Grid>

              {/* ── RIGHT COLUMN ─────────────────────────────────────── */}
              <Grid size={{ xs: 12, sm: 12, md: 4 }}>
                <Stack spacing={3}>
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <SearchableAutocomplete
                        fullWidth
                        label="Status *"
                        options={['Active', 'Inactive']}
                        value={field.value}
                        onChange={(val) => field.onChange(val || 'Active')}
                        error={!!errors.status}
                        helperText={errors.status?.message}
                        disableClearable
                      />
                    )}
                  />

                  <Box sx={{ mt: 1 }}>
                    <Typography variant="caption" color="text.secondary" display="block" mb={1}>
                      Company Logo (Optional)
                    </Typography>
                    <Stack direction="row" spacing={2} alignItems="center">
                      {logoPreview ? (
                        <Box
                          component="img"
                          src={logoPreview}
                          alt="Logo"
                          sx={{
                            width: 54,
                            height: 54,
                            borderRadius: 1,
                            objectFit: 'contain',
                            border: '1px solid #e0e0e0',
                            p: 0.5,
                          }}
                        />
                      ) : null}
                      <Button
                        variant="outlined"
                        component="label"
                        size="small"
                        disabled={uploadingLogo}
                      >
                        {uploadingLogo
                          ? 'Uploading...'
                          : logoPreview
                            ? 'Change Logo'
                            : 'Upload Logo'}
                        <input
                          type="file"
                          hidden
                          accept="image/png, image/jpeg, image/jpg, image/webp"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                setUploadingLogo(true);
                                const url = await uploadService.uploadImage(file, 'suppliers');
                                setValue('logoUrl', url);
                                setLogoPreview(getAppImageUrl(url) || null);
                              } catch (err) {
                                console.error(err);
                              } finally {
                                setUploadingLogo(false);
                              }
                            }
                          }}
                        />
                      </Button>
                      {logoPreview && (
                        <Button
                          size="small"
                          color="error"
                          onClick={() => {
                            setValue('logoUrl', '');
                            setLogoPreview(null);
                          }}
                        >
                          Remove
                        </Button>
                      )}
                    </Stack>
                  </Box>
                </Stack>
              </Grid>
            </Grid>

            {/* ── ACTION BUTTONS ────────────────────────────────────── */}
            <Stack
              direction={{ xs: 'column-reverse', sm: 'row' }}
              justifyContent="flex-end"
              spacing={2}
              mt={4}
            >
              <Button
                variant="outlined"
                color="primary"
                onClick={handleCancelClick}
                disabled={isSubmitting}
                fullWidth={false}
                sx={{ width: { xs: '100%', sm: 'auto' } }}
              >
                Cancel
              </Button>
              <Button
                variant="outlined"
                color="primary"
                onClick={handleReset}
                disabled={isSubmitting}
                sx={{ width: { xs: '100%', sm: 'auto' } }}
              >
                Reset
              </Button>
              <Button
                variant="contained"
                color="primary"
                type="submit"
                disabled={isSubmitting || !isValid}
                sx={{
                  minWidth: 100,
                  width: { xs: '100%', sm: 'auto' },
                  '&.Mui-disabled': {
                    color: 'text.secondary',
                    bgcolor: 'action.disabledBackground',
                  },
                }}
              >
                {isSubmitting ? <CircularProgress size={24} color="inherit" /> : submitButtonText}
              </Button>
            </Stack>
          </CardContent>
        </form>
      </Card>
    );
  }
);

SupplierForm.displayName = 'SupplierForm';
