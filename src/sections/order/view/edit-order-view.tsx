/*
 * Project: Umbrella-POS
 * Company: Umbrella Intelligence Private Limited
 * Copyright (c) 2026 Umbrella Intelligence Private Limited
 * All Rights Reserved.
 */
import type { Customer } from 'src/sections/customer/customer-type';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { DashboardContent } from 'src/layouts/dashboard';

import { useAuth } from 'src/auth/auth-context';

import { OrderForm } from './order-form';
import { orderService, getApiErrorMessage } from '../order-service';

import type { Order } from '../order-type';
import type { OrderSchemaType } from '../order-schema';

export function EditOrderView() {
  const { companyId } = useAuth();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const orderId = id ? parseInt(id, 10) : 0;

  const [initialOrder, setInitialOrder] = useState<Order | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
      setSnackbar({ open: true, message, severity });
    },
    []
  );

  useEffect(() => {
    let isMounted = true;
    if (!orderId) {
      setLoading(false);
      setErrorMessage('Invalid Order ID.');
      return () => {
        isMounted = false;
      };
    }

    setLoading(true);
    setErrorMessage(null);

    Promise.all([
      orderService.getOrderById(orderId, companyId),
      orderService.getCustomers(companyId),
    ])
      .then(([orderData, customerList]) => {
        if (!isMounted) return;
        if (orderData) {
          setInitialOrder(orderData);
        } else {
          setErrorMessage('Order not found.');
        }
        setCustomers(Array.isArray(customerList) ? customerList : []);
      })
      .catch((err) => {
        if (!isMounted) return;
        const msg = getApiErrorMessage(err, 'Failed to load order details.');
        setErrorMessage(msg);
        showSnackbar(msg, 'error');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [orderId, companyId, showSnackbar]);

  const isFiscalImmutable = Boolean(
    initialOrder?.zatcaUuid ||
      initialOrder?.documentType === 'CreditNote' ||
      initialOrder?.documentType === 'DebitNote'
  );

  const handleSubmit = async (formData: OrderSchemaType) => {
    setIsSubmitting(true);
    setErrorMessage(null);

    const payload = {
      customerId: Number(formData.customerId) || 0,
      companyId: companyId ? Number(companyId) : undefined,
      paymentType: formData.paymentType,
      paidAmount: Number(formData.paidAmount) || 0,
      totalDiscount: Number(formData.totalDiscount) || 0,
      shippingFee: Number(formData.shippingFee) || 0,
      isIgst: Boolean(formData.isIgst),
      taxType: initialOrder?.taxType || 'VAT',
      comment: formData.comment || '',
      shippingAddress: formData.shippingAddress || '',
      orderStatus: formData.orderStatus,
      paymentStatus: formData.paymentStatus,
      totalPayableInWord: formData.totalPayableInWord || initialOrder?.totalPayableInWord || '',
      items:
        initialOrder?.items && initialOrder.items.length > 0
          ? initialOrder.items.map((it) => ({
              productId: it.productId,
              quantity: it.quantity,
              unitPrice: it.retailPrice,
              discountRate: it.discountRate || 0,
              vatRate: it.vatRate ?? 15,
              taxRate: (it.tax1Rate || 0) + (it.tax2Rate || 0) + (it.tax3Rate || 0),
              note: it.note || '',
            }))
          : [],
    };

    try {
      await orderService.updateOrder(orderId, payload, companyId);
      showSnackbar('Order updated successfully! Redirecting...', 'success');
      setTimeout(() => {
        navigate('/dashboard/order/manage');
      }, 900);
    } catch (error: any) {
      const msg = getApiErrorMessage(error, 'Failed to update order.');
      setErrorMessage(msg);
      showSnackbar(msg, 'error');
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardContent maxWidth="xl">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      </DashboardContent>
    );
  }

  return (
    <DashboardContent maxWidth="xl">
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={800}>
          Edit Order {initialOrder?.orderNumber ? `#${initialOrder.orderNumber}` : ''}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Review order metadata, payment mode, customer assignment, and status.
        </Typography>
      </Box>

      {isFiscalImmutable && (
        <Alert severity="warning" sx={{ mb: 2.5 }}>
          This document has already been fiscalized under ZATCA (UUID: {initialOrder?.zatcaUuid}).
          Direct edits are locked — use <strong>Update Status</strong>, <strong>Issue Debit Note (383)</strong>, or{' '}
          <strong>Process Return / Credit Note (381)</strong> from Orders &amp; Invoices.
        </Alert>
      )}

      {errorMessage && (
        <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setErrorMessage(null)}>
          {errorMessage}
        </Alert>
      )}

      {initialOrder ? (
        <OrderForm
          initialValues={initialOrder}
          customers={customers}
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
          disabled={isFiscalImmutable}
          submitButtonText="Update Order"
          onCancel={() => navigate('/dashboard/order/manage')}
        />
      ) : (
        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">Order not found.</Typography>
        </Card>
      )}

      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardContent>
  );
}
