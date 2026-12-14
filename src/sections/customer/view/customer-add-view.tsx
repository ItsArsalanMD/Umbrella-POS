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
import { useParams, useNavigate } from 'react-router-dom';
import { useRef, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Snackbar from '@mui/material/Snackbar';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { useOnlineStatus } from 'src/hooks/use-online-status';

import { submitWithOfflineSupport } from 'src/utils/submit-offline-support';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';

import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';

import { customerService } from '../customer-service';
import { CustomerForm, type CustomerFormHandle } from './customer-form';

import type { Customer, CustomerRequest } from '../customer-type';

export function CustomerAddView() {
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

  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const formRef = useRef<CustomerFormHandle>(null);

  const isEdit = Boolean(id);
  const customerId = id ? parseInt(id, 10) : undefined;

  const [initialCustomer, setInitialCustomer] = useState<Customer | null>(null);
  const [loadingCustomer, setLoadingCustomer] = useState<boolean>(isEdit);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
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

  // Load customer when editing
  useEffect(() => {
    if (isEdit && customerId) {
      let isMounted = true;

      setLoadingCustomer(true);

      customerService
        .getCustomerById(customerId, activeCompanyId)
        .then((customer) => {
          if (!isMounted) return;
          setInitialCustomer(customer);
        })
        .catch((err) => {
          if (!isMounted) return;

          const msg = err instanceof Error ? err.message : 'Failed to fetch customer details.';

          showSnackbar(msg, 'error');
        })
        .finally(() => {
          if (isMounted) {
            setLoadingCustomer(false);
          }
        });

      return () => {
        isMounted = false;
      };
    }

    return undefined;
  }, [customerId, isEdit, showSnackbar, activeCompanyId]);

  const isOnline = useOnlineStatus();

  const handleFormSubmit = async (payload: CustomerRequest) => {
    setIsSubmitting(true);
    setErrorMessage(null);

    const payloadWithCompany: CustomerRequest = {
      ...payload,
      companyId: activeCompanyId ? Number(activeCompanyId) : undefined,
    };

    try {
      // Duplicate Validation (Only if online, otherwise allow offline save)
      if (isOnline) {
        try {
          const customers = await customerService.getCustomers(activeCompanyId);
          const otherCustomers = customers.filter((c) => !isEdit || c.customerId !== customerId);
          const duplicate = otherCustomers.find(
            (c) => c.name.trim().toLowerCase() === payload.name.trim().toLowerCase()
          );

          if (duplicate) {
            showSnackbar('Customer already exists.', 'error');
            formRef.current?.setFieldError('name', 'Customer Name already exists');
            setIsSubmitting(false);
            return;
          }
        } catch {
          // If network failed during duplicate check, we'll let submitWithOfflineSupport handle the fallback
        }
      }

      const operation = isEdit ? 'UPDATE' : 'CREATE';
      const endpoint = isEdit && customerId ? `/api/Customers/${customerId}` : '/api/Customers';

      const { type } = await submitWithOfflineSupport<CustomerRequest, any>({
        module: 'Customer',
        operation,
        endpoint,
        payload: payloadWithCompany,
        description: `Customer: ${payload.name}`,
        isOnline,
        onlineSubmit: async (data) => {
          if (isEdit && customerId) {
            return await customerService.updateCustomer(customerId, data);
          } else {
            return await customerService.createCustomer(data);
          }
        },
      });

      if (type === 'offline') {
        showSnackbar("Saved Offline. Will sync automatically when you're back online.", 'info');
        if (!isEdit) formRef.current?.resetForm();
      } else {
        if (isEdit) {
          showSnackbar('Customer updated successfully.', 'success');
        } else {
          showSnackbar('Customer added successfully.', 'success');
          formRef.current?.resetForm();
        }
      }
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : isEdit
            ? 'Failed to update customer. Please try again.'
            : 'Failed to create customer. Please try again.';

      setErrorMessage(msg);
      showSnackbar(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigate('/dashboard/customer/manage');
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
            {isEdit ? 'Edit Customer' : 'Add New Customer'}
          </Typography>

          <Typography variant="body2" color="text.secondary">
            {isEdit ? 'Update existing customer details.' : 'Create a new customer.'}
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

      {loadingCustomer ? (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            py: 8,
          }}
        >
          <CircularProgress />
        </Box>
      ) : (
        <CustomerForm
          ref={formRef}
          initialValues={initialCustomer}
          onSubmit={handleFormSubmit}
          isSubmitting={isSubmitting}
          submitButtonText={isEdit ? 'Update Customer' : 'Save'}
          onCancel={handleCancel}
        />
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
