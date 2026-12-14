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
import { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CardContent from '@mui/material/CardContent';
import ToggleButton from '@mui/material/ToggleButton';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import CircularProgress from '@mui/material/CircularProgress';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { parseDateString, formatDateString } from 'src/utils/date-format-helper';

import { SearchableAutocomplete } from 'src/components/common';

import { customerSchema, type CustomerFormData } from '../customer-schema';

import type { Customer, CustomerRequest } from '../customer-type';

export interface CustomerFormHandle {
  resetForm: () => void;
  focusNameField: () => void;
  setFieldError: (fieldName: keyof CustomerFormData, message: string) => void;
}

interface CustomerFormProps {
  initialValues?: Customer | null;
  onSubmit: (data: CustomerRequest) => Promise<void>;
  isSubmitting: boolean;
  onCancel?: () => void;
  submitButtonText?: string;
}

const DEFAULT_FORM_VALUES: CustomerFormData = {
  customerType: 'WalkIn',
  name: '',
  legalNameAr: '',
  emailAddress: '',
  phone: '',
  address: '',
  city: '',
  vatNumber: '',
  crNumber: '',
  gstin: '',
  dateOfBirth: '',
  dateOfMarriage: '',
  status: 'Active',
};

export const CustomerForm = forwardRef<CustomerFormHandle, CustomerFormProps>(
  ({ initialValues, onSubmit, isSubmitting, onCancel, submitButtonText = 'Save' }, ref) => {
    const nameInputRef = useRef<HTMLInputElement>(null);

    const {
      control,
      handleSubmit,
      reset,
      setError,
      watch,
      trigger,
      formState: { errors, isValid },
    } = useForm<CustomerFormData>({
      resolver: yupResolver(customerSchema) as never,
      mode: 'onChange',
      defaultValues: DEFAULT_FORM_VALUES,
    });

    const customerType = watch('customerType');

    useEffect(() => {
      if (initialValues) {
        const resolvedType =
          initialValues.customerType === 'B2B' ? 'B2B' : 'WalkIn';
        reset({
          customerType: resolvedType,
          name: initialValues.name || '',
          legalNameAr: initialValues.legalNameAr || '',
          emailAddress: initialValues.emailAddress || '',
          phone: initialValues.phone || '',
          address: initialValues.address || '',
          city: initialValues.city || '',
          vatNumber: initialValues.vatNumber || initialValues.gstin || '',
          crNumber: initialValues.crNumber || '',
          gstin: initialValues.gstin || initialValues.vatNumber || '',
          dateOfBirth: initialValues.dateOfBirth ? initialValues.dateOfBirth.split('T')[0] : '',
          dateOfMarriage: initialValues.dateOfMarriage
            ? initialValues.dateOfMarriage.split('T')[0]
            : '',
          status: initialValues.status === 'Inactive' ? 'Inactive' : 'Active',
        });
      } else {
        reset(DEFAULT_FORM_VALUES);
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
        const resolvedType =
          initialValues.customerType === 'B2B' ? 'B2B' : 'WalkIn';
        reset({
          customerType: resolvedType,
          name: initialValues.name || '',
          legalNameAr: initialValues.legalNameAr || '',
          emailAddress: initialValues.emailAddress || '',
          phone: initialValues.phone || '',
          address: initialValues.address || '',
          city: initialValues.city || '',
          vatNumber: initialValues.vatNumber || initialValues.gstin || '',
          crNumber: initialValues.crNumber || '',
          gstin: initialValues.gstin || initialValues.vatNumber || '',
          dateOfBirth: initialValues.dateOfBirth ? initialValues.dateOfBirth.split('T')[0] : '',
          dateOfMarriage: initialValues.dateOfMarriage
            ? initialValues.dateOfMarriage.split('T')[0]
            : '',
          status: initialValues.status === 'Inactive' ? 'Inactive' : 'Active',
        });
      } else {
        reset(DEFAULT_FORM_VALUES);
      }

      focusNameField();
    };

    useImperativeHandle(ref, () => ({
      resetForm: () => {
        reset(DEFAULT_FORM_VALUES);
        focusNameField();
      },

      focusNameField,

      setFieldError: (fieldName: keyof CustomerFormData, message: string) => {
        setError(fieldName, {
          type: 'manual',
          message,
        });
      },
    }));

    const handleCancelClick = () => {
      handleReset();
      if (onCancel) {
        onCancel();
      }
    };

    const handleFormSubmit = async (data: CustomerFormData) => {
      const cleanVat = data.vatNumber?.trim() || '';
      const cleanCr = data.crNumber?.trim() || '';
      const payload: CustomerRequest = {
        customerType: data.customerType,
        name: data.name.trim(),
        legalNameAr: data.legalNameAr?.trim() || undefined,
        emailAddress: data.emailAddress?.trim() || '',
        phone: data.phone.trim(),
        address: data.address.trim(),
        city: data.city.trim(),
        vatNumber: cleanVat || undefined,
        crNumber: cleanCr || undefined,
        gstin: cleanVat || data.gstin?.trim() || '',
        dateOfBirth: data.dateOfBirth || undefined,
        dateOfMarriage: data.dateOfMarriage || undefined,
        status: data.status,
      };

      await onSubmit(payload);
    };

    return (
      <Card
        sx={{
          p: 3,
          borderRadius: '16px',
          border: '1px solid #E5E8EB',
        }}
      >
        <form onSubmit={handleSubmit(handleFormSubmit)}>
          <CardContent sx={{ p: 0 }}>
            {/* Customer Type Segmented Switch */}
            <Box
              sx={{
                mb: 3,
                p: 2,
                borderRadius: 2,
                bgcolor: '#F9FAFB',
                border: '1px solid #E5E8EB',
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                alignItems: { xs: 'flex-start', sm: 'center' },
                justifyContent: 'space-between',
                gap: 2,
              }}
            >
              <Box>
                <Typography variant="subtitle2" fontWeight={700} color="#1C252E">
                  Customer Segment (ZATCA Classification)
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Walk-In customers receive Simplified (B2C) invoices; B2B customers require VAT or
                  CR Number for Standard (0100000) Tax Invoices.
                </Typography>
              </Box>
              <Controller
                name="customerType"
                control={control}
                render={({ field }) => (
                  <ToggleButtonGroup
                    exclusive
                    size="small"
                    value={field.value}
                    onChange={(_, val) => {
                      if (val) {
                        field.onChange(val);
                        setTimeout(() => {
                          void trigger(['vatNumber', 'crNumber']);
                        }, 0);
                      }
                    }}
                    color="primary"
                  >
                    <ToggleButton value="WalkIn" sx={{ px: 2, fontWeight: 600 }}>
                      Walk-In (B2C)
                    </ToggleButton>
                    <ToggleButton value="B2B" sx={{ px: 2, fontWeight: 600 }}>
                      Corporate (B2B)
                    </ToggleButton>
                  </ToggleButtonGroup>
                )}
              />
            </Box>

            <Grid container spacing={3}>
              {/* Left Column */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <Stack spacing={2.5}>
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
                        label="Customer Name *"
                        placeholder="Enter customer or company name"
                        fullWidth
                        error={!!errors.name}
                        helperText={errors.name?.message}
                      />
                    )}
                  />

                  <Controller
                    name="legalNameAr"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        value={field.value ?? ''}
                        label="Legal Name (Arabic)"
                        placeholder="الاسم القانوني بالعربية"
                        fullWidth
                        inputProps={{ dir: 'rtl' }}
                        error={!!errors.legalNameAr}
                        helperText={errors.legalNameAr?.message}
                      />
                    )}
                  />

                  <Controller
                    name="phone"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Phone Number *"
                        placeholder="e.g. 0501234567"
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
                        }}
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
                        fullWidth
                        error={!!errors.emailAddress}
                        helperText={errors.emailAddress?.message}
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
                        placeholder="e.g. Riyadh, Jeddah, Dammam"
                        fullWidth
                        error={!!errors.city}
                        helperText={errors.city?.message}
                      />
                    )}
                  />
                </Stack>
              </Grid>

              {/* Right Column */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <Stack spacing={2.5}>
                  <Controller
                    name="vatNumber"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        value={field.value ?? ''}
                        label={customerType === 'B2B' ? 'VAT Number (15-digit ZATCA) *' : 'VAT Number'}
                        placeholder="300000000000003"
                        fullWidth
                        onChange={(e) => {
                          field.onChange(e.target.value.replace(/\D/g, '').slice(0, 15));
                          setTimeout(() => {
                            void trigger('crNumber');
                          }, 0);
                        }}
                        error={!!errors.vatNumber}
                        helperText={
                          errors.vatNumber?.message ||
                          '15 digits starting and ending with 3 (^3\\d{13}3$)'
                        }
                      />
                    )}
                  />

                  <Controller
                    name="crNumber"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        value={field.value ?? ''}
                        label={customerType === 'B2B' ? 'CR Number (Commercial Reg.)' : 'CR Number'}
                        placeholder="e.g. 1010123456"
                        fullWidth
                        onChange={(e) => {
                          field.onChange(e.target.value);
                          setTimeout(() => {
                            void trigger('vatNumber');
                          }, 0);
                        }}
                        error={!!errors.crNumber}
                        helperText={errors.crNumber?.message}
                      />
                    )}
                  />

                  <Controller
                    name="address"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Address *"
                        placeholder="Enter street, district, building number"
                        multiline
                        minRows={3}
                        fullWidth
                        error={!!errors.address}
                        helperText={errors.address?.message}
                      />
                    )}
                  />

                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Controller
                        name="dateOfBirth"
                        control={control}
                        render={({ field }) => (
                          <DatePicker
                            label="Date of Birth"
                            value={parseDateString(field.value)}
                            onChange={(newValue) => field.onChange(formatDateString(newValue))}
                            slotProps={{
                              textField: {
                                fullWidth: true,
                                error: !!errors.dateOfBirth,
                                helperText: errors.dateOfBirth?.message,
                              },
                            }}
                          />
                        )}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Controller
                        name="dateOfMarriage"
                        control={control}
                        render={({ field }) => (
                          <DatePicker
                            label="Anniversary Date"
                            value={parseDateString(field.value)}
                            onChange={(newValue) => field.onChange(formatDateString(newValue))}
                            slotProps={{
                              textField: {
                                fullWidth: true,
                                error: !!errors.dateOfMarriage,
                                helperText: errors.dateOfMarriage?.message,
                              },
                            }}
                          />
                        )}
                      />
                    </Grid>
                  </Grid>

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
                </Stack>
              </Grid>
            </Grid>

            <Box sx={{ mt: 4 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="flex-end">
                <Button
                  variant="outlined"
                  color="inherit"
                  onClick={handleCancelClick}
                  disabled={isSubmitting}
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
                  type="submit"
                  variant="contained"
                  disabled={isSubmitting || !isValid}
                  sx={{ minWidth: 120, width: { xs: '100%', sm: 'auto' } }}
                >
                  {isSubmitting ? <CircularProgress size={24} color="inherit" /> : submitButtonText}
                </Button>
              </Stack>
            </Box>
          </CardContent>
        </form>
      </Card>
    );
  }
);

CustomerForm.displayName = 'CustomerForm';
