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
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { useOnlineStatus } from 'src/hooks/use-online-status';

import { submitWithOfflineSupport } from 'src/utils/submit-offline-support';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';

import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';

import { supplierService } from '../supplier-service';
import { SupplierForm, type SupplierFormHandle } from '../supplier-form';

import type { SupplierItem, SupplierPayload } from '../supplier-types';

export function AddSupplierView() {
  const { companyId: defaultCompanyId, role: userRole } = useAuth();
  const isSuperAdmin = userRole === 'SuperAdmin';

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId || 1));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const formRef = useRef<SupplierFormHandle>(null);

  const isEdit = Boolean(id);
  const supplierId = id ? parseInt(id, 10) : undefined;

  // Active Target Company ID
  const activeCompanyId = isSuperAdmin ? Number(selectedCompanyId) : defaultCompanyId;

  // Fetch Companies if SuperAdmin
  useEffect(() => {
    if (isSuperAdmin) {
      companyService
        .getCompanies()
        .then((list) => setCompaniesList(list))
        .catch(() => setCompaniesList([]));
    }
  }, [isSuperAdmin]);

  const [initialSupplier, setInitialSupplier] = useState<SupplierItem | null>(null);
  const [loadingSupplier, setLoadingSupplier] = useState<boolean>(isEdit);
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
      setSnackbar({ open: true, message, severity });
    },
    []
  );

  const handleCloseSnackbar = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  // Load existing supplier if editing
  useEffect(() => {
    if (isEdit && supplierId) {
      let isMounted = true;
      setLoadingSupplier(true);
      supplierService
        .getSuppliers(activeCompanyId)
        .then((suppliers) => {
          if (!isMounted) return;
          const found = suppliers.find((s) => s.supplierId === supplierId);
          if (found) {
            setInitialSupplier(found);
          } else {
            showSnackbar('Supplier not found', 'error');
            navigate('/suppliers');
          }
        })
        .catch((err) => {
          if (!isMounted) return;
          const msg = err instanceof Error ? err.message : 'Failed to fetch supplier details.';
          showSnackbar(msg, 'error');
        })
        .finally(() => {
          if (isMounted) setLoadingSupplier(false);
        });

      return () => {
        isMounted = false;
      };
    }
    return undefined;
  }, [isEdit, supplierId, activeCompanyId, navigate, showSnackbar]);

  const isOnline = useOnlineStatus();

  const handleFormSubmit = async (payloadData: Omit<SupplierPayload, 'companyId'>) => {
    setIsSubmitting(true);
    setErrorMessage(null);

    const targetCompanyId = activeCompanyId ? Number(activeCompanyId) : null;
    if (!targetCompanyId || isNaN(targetCompanyId)) {
      showSnackbar('Invalid or missing company ID. Please log in again.', 'error');
      setIsSubmitting(false);
      return;
    }

    const payload: SupplierPayload = {
      ...payloadData,
      companyId: targetCompanyId,
    };

    try {
      // ── Duplicate Validation Check ─────────────────────────────────────
      if (isOnline) {
        try {
          const existingSuppliers = await supplierService.getSuppliers();

          // Ignore current supplier's own record in Edit Mode
          const otherSuppliers = existingSuppliers.filter(
            (s) => !isEdit || s.supplierId !== supplierId
          );

          const payloadCompanyName = payload.companyName.trim().toLowerCase();
          const payloadEmail = payload.emailAddress?.trim().toLowerCase();
          const payloadGstin = payload.gstin?.trim().toLowerCase();
          const payloadPhone = payload.phone.trim().toLowerCase();

          let duplicateField: 'companyName' | 'emailAddress' | 'gstin' | 'phone' | null = null;
          let duplicateMessage = '';

          for (const s of otherSuppliers) {
            const sCompany = s.companyName ? s.companyName.trim().toLowerCase() : '';
            const sEmail = s.emailAddress ? s.emailAddress.trim().toLowerCase() : '';
            const sGstin = s.gstin ? s.gstin.trim().toLowerCase() : '';
            const sPhone = s.phone ? s.phone.trim().toLowerCase() : '';

            if (payloadCompanyName && sCompany === payloadCompanyName) {
              duplicateField = 'companyName';
              duplicateMessage = 'Company Name already exists';
              break;
            }
            if (payloadEmail && sEmail && sEmail === payloadEmail) {
              duplicateField = 'emailAddress';
              duplicateMessage = 'Email Address already exists';
              break;
            }
            if (payloadGstin && sGstin && sGstin === payloadGstin) {
              duplicateField = 'gstin';
              duplicateMessage = 'VAT / Tax Number already exists';
              break;
            }
            if (payloadPhone && sPhone && sPhone === payloadPhone) {
              duplicateField = 'phone';
              duplicateMessage = 'Phone Number already exists';
              break;
            }
          }

          if (duplicateField) {
            showSnackbar('Supplier already exists.', 'error');
            if (formRef.current) {
              formRef.current.setFieldError(duplicateField, duplicateMessage);
            }
            setIsSubmitting(false);
            return;
          }
        } catch {
          // If network failed during duplicate check, let submitWithOfflineSupport handle it
        }
      }

      // ── API Call ─────────────────────────────────────────────────────────
      const operation = isEdit ? 'UPDATE' : 'CREATE';
      const endpoint = isEdit && supplierId ? `/api/Suppliers/${supplierId}` : '/api/Suppliers';

      const { type } = await submitWithOfflineSupport<SupplierPayload, any>({
        module: 'Supplier',
        operation,
        endpoint,
        payload,
        description: `Supplier: ${payload.companyName}`,
        isOnline,
        onlineSubmit: async (data) => {
          if (isEdit && supplierId) {
            return await supplierService.updateSupplier(supplierId, data);
          } else {
            return await supplierService.createSupplier(data);
          }
        },
      });

      if (type === 'offline') {
        showSnackbar("Saved Offline. Will sync automatically when you're back online.", 'info');
        if (!isEdit && formRef.current) formRef.current.resetForm();
      } else {
        if (isEdit) {
          showSnackbar('Supplier updated successfully.', 'success');
        } else {
          showSnackbar('Supplier added successfully.', 'success');
          if (formRef.current) formRef.current.resetForm();
        }
      }
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : isEdit
            ? 'Failed to update supplier. Please try again.'
            : 'Failed to create supplier. Please try again.';
      setErrorMessage(msg);
      showSnackbar(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigate('/suppliers');
  };

  return (
    <DashboardContent maxWidth="xl">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ mb: 0.5 }}>
          {isEdit ? 'Edit Supplier' : 'Add New Supplier'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {isEdit
            ? 'Update existing supplier details for inventory and billing.'
            : 'Create a new supplier entry for inventory and billing.'}
        </Typography>
      </Box>

      {isSuperAdmin && !isEdit && (
        <Card sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <SearchableAutocomplete
                fullWidth
                size="small"
                label="Select Company (Tenant)"
                options={companiesList}
                value={selectedCompanyId}
                getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
                getOptionValue={(comp) => String(comp.companyId)}
                onChange={(val) => setSelectedCompanyId(String(val || ''))}
                disableClearable
              />
            </Grid>
          </Grid>
        </Card>
      )}

      {errorMessage && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setErrorMessage(null)}>
          {errorMessage}
        </Alert>
      )}

      {loadingSupplier ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <SupplierForm
          ref={formRef}
          initialValues={initialSupplier}
          onSubmit={handleFormSubmit}
          isSubmitting={isSubmitting}
          submitButtonText={isEdit ? 'Update Supplier' : 'Save'}
          onCancel={handleCancel}
        />
      )}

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
    </DashboardContent>
  );
}
