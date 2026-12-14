/*
 * Project: Umbrella-POS
 * Company: Umbrella Intelligence Private Limited
 * Copyright (c) 2026 Umbrella Intelligence Private Limited
 * All Rights Reserved.
 */
import type { Customer } from 'src/sections/customer/customer-type';

import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useEffect, forwardRef, useImperativeHandle } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CardContent from '@mui/material/CardContent';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';

import { SearchableAutocomplete } from 'src/components/common';

import { formatSar } from '../order-service';
import { orderSchema, type OrderSchemaType } from '../order-schema';

import type { Order } from '../order-type';

export interface OrderFormHandle {
  resetForm: () => void;
  setFieldError: (fieldName: keyof OrderSchemaType, message: string) => void;
}

interface OrderFormProps {
  initialValues?: Order | null;
  customers?: Customer[];
  onSubmit: (data: OrderSchemaType) => Promise<void>;
  isSubmitting: boolean;
  onCancel?: () => void;
  submitButtonText?: string;
  disabled?: boolean;
}

const DEFAULT_FORM_VALUES: OrderSchemaType = {
  customerId: 0,
  paymentType: 'Cash',
  paidAmount: 0,
  totalDiscount: 0,
  shippingFee: 0,
  isIgst: false,
  comment: '',
  shippingAddress: '',
  orderStatus: 'Completed',
  paymentStatus: 'Paid',
  totalPayableInWord: '',
  items: [],
};

export const OrderForm = forwardRef<OrderFormHandle, OrderFormProps>(
  (
    {
      initialValues,
      customers = [],
      onSubmit,
      isSubmitting,
      onCancel,
      submitButtonText = 'Save',
      disabled = false,
    },
    ref
  ) => {
    const {
      control,
      handleSubmit,
      reset,
      setError,
      formState: { errors },
    } = useForm<OrderSchemaType>({
      resolver: yupResolver(orderSchema),
      mode: 'onChange',
      defaultValues: DEFAULT_FORM_VALUES,
    });

    useEffect(() => {
      if (initialValues) {
        reset({
          customerId: initialValues.customerId || 0,
          paymentType: initialValues.paymentType || 'Cash',
          paidAmount: Number(initialValues.paidAmount) || 0,
          totalDiscount: Number(initialValues.totalDiscount) || 0,
          shippingFee: Number(initialValues.shippingFee) || 0,
          isIgst: Boolean(initialValues.isIgst),
          comment: initialValues.comment || '',
          shippingAddress: initialValues.shippingAddress || '',
          orderStatus: initialValues.orderStatus || 'Completed',
          paymentStatus: initialValues.paymentStatus || 'Paid',
          totalPayableInWord: initialValues.totalPayableInWord || '',
          items: initialValues.items || [],
        });
      } else {
        reset(DEFAULT_FORM_VALUES);
      }
    }, [initialValues, reset]);

    useImperativeHandle(ref, () => ({
      resetForm: () => reset(DEFAULT_FORM_VALUES),
      setFieldError: (fieldName: keyof OrderSchemaType, message: string) => {
        setError(fieldName, { type: 'manual', message });
      },
    }));

    return (
      <Card
        sx={{
          p: 3,
          borderRadius: '16px',
          border: '1px solid #E5E8EB',
          boxShadow: '0 1px 3px rgba(28,37,46,0.06), 0 8px 24px rgba(28,37,46,0.04)',
        }}
      >
        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent sx={{ p: 0 }}>
            {initialValues && (
              <Box
                sx={{
                  mb: 3,
                  pb: 2,
                  borderBottom: '1px dashed #DFE3E8',
                }}
              >
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      Document Number
                    </Typography>
                    <Typography variant="subtitle1" fontWeight={700}>
                      {initialValues.orderNumber || '-'}
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      Order Date
                    </Typography>
                    <Typography variant="subtitle1" fontWeight={600}>
                      {initialValues.orderDate
                        ? new Date(initialValues.orderDate).toLocaleString()
                        : '-'}
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      Total Payable
                    </Typography>
                    <Typography variant="subtitle1" color="primary.main" fontWeight={700}>
                      {formatSar(initialValues.totalPayable || 0)}
                    </Typography>
                  </Grid>
                </Grid>
              </Box>
            )}

            <Grid container spacing={3}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Stack spacing={2.5}>
                  <Controller
                    name="customerId"
                    control={control}
                    render={({ field }) => (
                      <SearchableAutocomplete
                        fullWidth
                        label="Customer *"
                        disabled={disabled}
                        options={customers}
                        value={field.value ?? 0}
                        getOptionLabel={(c) => `${c.name}${c.phone ? ` (${c.phone})` : ''}`}
                        getOptionValue={(c) => c.customerId}
                        onChange={(val) => field.onChange(Number(val ?? 0))}
                        error={!!errors.customerId}
                        helperText={errors.customerId?.message}
                        disableClearable
                      />
                    )}
                  />

                  <Controller
                    name="paymentType"
                    control={control}
                    render={({ field }) => (
                      <SearchableAutocomplete
                        fullWidth
                        label="Payment Mode *"
                        disabled={disabled}
                        options={['Cash', 'Card', 'Mada', 'STC Pay', 'Bank Transfer', 'Credit']}
                        value={field.value}
                        onChange={(val) => field.onChange(val || 'Cash')}
                        error={!!errors.paymentType}
                        helperText={errors.paymentType?.message}
                        disableClearable
                      />
                    )}
                  />

                  <Controller
                    name="paidAmount"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        type="number"
                        label="Paid Amount (SAR)"
                        fullWidth
                        disabled={disabled}
                        value={field.value ?? 0}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        error={!!errors.paidAmount}
                        helperText={errors.paidAmount?.message}
                      />
                    )}
                  />

                  <Controller
                    name="totalDiscount"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        type="number"
                        label="Total Discount (SAR)"
                        fullWidth
                        disabled={disabled}
                        value={field.value ?? 0}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        error={!!errors.totalDiscount}
                        helperText={errors.totalDiscount?.message}
                      />
                    )}
                  />

                  <Controller
                    name="shippingFee"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        type="number"
                        label="Shipping Fee (SAR)"
                        fullWidth
                        disabled={disabled}
                        value={field.value ?? 0}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        error={!!errors.shippingFee}
                        helperText={errors.shippingFee?.message}
                      />
                    )}
                  />
                </Stack>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <Stack spacing={2.5}>
                  <Controller
                    name="orderStatus"
                    control={control}
                    render={({ field }) => (
                      <SearchableAutocomplete
                        fullWidth
                        label="Order Status *"
                        disabled={disabled}
                        options={['Completed', 'Paid', 'Pending', 'Cancelled']}
                        value={field.value}
                        onChange={(val) => field.onChange(val || 'Completed')}
                        error={!!errors.orderStatus}
                        helperText={errors.orderStatus?.message}
                        disableClearable
                      />
                    )}
                  />

                  <Controller
                    name="paymentStatus"
                    control={control}
                    render={({ field }) => (
                      <SearchableAutocomplete
                        fullWidth
                        label="Payment Status *"
                        disabled={disabled}
                        options={['Paid', 'Partial', 'Unpaid']}
                        value={field.value}
                        onChange={(val) => field.onChange(val || 'Paid')}
                        error={!!errors.paymentStatus}
                        helperText={errors.paymentStatus?.message}
                        disableClearable
                      />
                    )}
                  />

                  <Controller
                    name="shippingAddress"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Shipping Address"
                        multiline
                        minRows={2}
                        fullWidth
                        disabled={disabled}
                        error={!!errors.shippingAddress}
                        helperText={errors.shippingAddress?.message}
                      />
                    )}
                  />

                  <Controller
                    name="comment"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="Remarks / Comments"
                        multiline
                        minRows={2}
                        fullWidth
                        disabled={disabled}
                        error={!!errors.comment}
                        helperText={errors.comment?.message}
                      />
                    )}
                  />
                </Stack>
              </Grid>
            </Grid>

            {initialValues?.items && initialValues.items.length > 0 && (
              <Box sx={{ mt: 4 }}>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
                  Order Line Items ({initialValues.items.length})
                </Typography>
                <TableContainer sx={{ border: '1px solid #E5E8EB', borderRadius: 1 }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: '#F4F6F8' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 600 }}>Product</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 600 }}>
                          Qty
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>
                          Price (SAR)
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>
                          VAT (SAR)
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>
                          Total (SAR)
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {initialValues.items.map((item, idx) => (
                        <TableRow key={item.id || idx}>
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>
                              {item.productName || item.productId}
                            </Typography>
                            {item.note && (
                              <Typography variant="caption" color="text.secondary">
                                {item.note}
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell align="center">{item.quantity}</TableCell>
                          <TableCell align="right">{formatSar(item.retailPrice || 0)}</TableCell>
                          <TableCell align="right">{formatSar(item.vatAmount || 0)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            {formatSar(item.total || item.retailPrice * item.quantity)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}

            <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button variant="outlined" color="inherit" onClick={onCancel} disabled={isSubmitting}>
                Back
              </Button>
              {!disabled && (
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  disabled={isSubmitting}
                  sx={{ minWidth: 140 }}
                >
                  {isSubmitting ? <CircularProgress size={24} color="inherit" /> : submitButtonText}
                </Button>
              )}
            </Box>
          </CardContent>
        </form>
      </Card>
    );
  }
);

OrderForm.displayName = 'OrderForm';
