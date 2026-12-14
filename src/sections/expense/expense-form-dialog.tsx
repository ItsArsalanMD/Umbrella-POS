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
import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import CircularProgress from '@mui/material/CircularProgress';

import { useOnlineStatus } from 'src/hooks/use-online-status';

import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';
import { submitWithOfflineSupport } from 'src/utils/submit-offline-support';
import { parseDateString, formatDateString } from 'src/utils/date-format-helper';

import { type ExpenseRecord, type ExpenseCategory, expenseService } from 'src/services/expense-service';

import { Iconify } from 'src/components/iconify';
import { SearchableAutocomplete } from 'src/components/common';

import { getGeneralDetails } from 'src/sections/general-detail/general-detail-service';

import { useAuth } from 'src/auth/auth-context';

function formatSar(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return 'SAR 0.00';
  return `SAR ${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

interface Props {
  open: boolean;
  onClose: () => void;
  expense: ExpenseRecord | null;
  companyId?: number | string;
  categories?: ExpenseCategory[];
  onSuccess: (msg?: string, severity?: 'success' | 'error' | 'warning' | 'info') => void;
}

export function ExpenseFormDialog({
  open,
  onClose,
  expense,
  companyId: propCompanyId,
  categories: passedCategories,
  onSuccess,
}: Props) {
  const isOnline = useOnlineStatus();
  const { companyId: defaultCompanyId } = useAuth();
  const targetCompanyId = propCompanyId || defaultCompanyId;
  const isEdit = Boolean(expense);

  const [date, setDate] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [category, setCategory] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [vatAmountStr, setVatAmountStr] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [note, setNote] = useState('');
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);

  const [categories, setCategories] = useState<ExpenseCategory[]>(passedCategories || []);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [categoryError, setCategoryError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    if (open) {
      if (passedCategories && passedCategories.length > 0) {
        setCategories(passedCategories);
        setCategoryError('');
      } else {
        setLoadingCategories(true);
        setCategoryError('');
        expenseService
          .getExpensesCategories(Number(targetCompanyId || 1))
          .then((list) => {
            if (isMounted) {
              const activeList = Array.isArray(list)
                ? list.filter((c) => c.isActive !== false)
                : [];
              setCategories(activeList);
            }
          })
          .catch((err: any) => {
            if (isMounted) {
              setCategoryError(err?.response?.data?.message || 'Failed to load expense categories.');
            }
          })
          .finally(() => {
            if (isMounted) {
              setLoadingCategories(false);
            }
          });
      }
    }
    return () => {
      isMounted = false;
    };
  }, [open, targetCompanyId, passedCategories]);

  const generateRefNo = () => {
    const randomRef = `EXP-${Date.now().toString().slice(-6)}`;
    setReferenceNo(randomRef);
  };

  useEffect(() => {
    if (open) {
      setError('');
      if (expense) {
        setDate(expense.date ? expense.date.split('T')[0] : '');
        setReferenceNo(expense.referenceNo || '');
        const expCat = String(expense.category || '');
        const matched = categories.find(
          (c) => String(c.id) === expCat || c.name.toLowerCase() === expCat.toLowerCase()
        );
        setCategory(matched?.id !== undefined ? String(matched.id) : expCat);
        setAmountStr(expense.amount ? expense.amount.toString() : '');
        setVatAmountStr('0');
        setPaymentMethod('Cash');
        setNote(expense.note || '');
        setAttachmentFile(null);
      } else {
        const today = new Date().toISOString().split('T')[0];
        const randomRef = `EXP-${Date.now().toString().slice(-6)}`;
        setDate(today);
        setReferenceNo(randomRef);
        const defaultCatId = categories[0]?.id !== undefined ? String(categories[0].id) : '';
        setCategory(defaultCatId);
        setAmountStr('');
        setVatAmountStr('0');
        setPaymentMethod('Cash');
        setNote('');
        setAttachmentFile(null);
      }
    }
  }, [open, expense, categories]);

  const handleApply15Vat = () => {
    const gross = parseFloat(amountStr);
    if (!Number.isNaN(gross) && gross > 0) {
      // Extract 15% VAT portion from VAT-inclusive expense amount
      const vatIncluded = (gross * 15) / 115;
      setVatAmountStr(vatIncluded.toFixed(2));
    }
  };

  const handleSubmit = async () => {
    setError('');
    const amount = parseFloat(amountStr);
    const vatAmount = parseFloat(vatAmountStr) || 0;

    if (!date) {
      setError('Expense date is required.');
      return;
    }
    if (!referenceNo.trim()) {
      setError('Reference number is required.');
      return;
    }
    if (!category.trim()) {
      setError('Expense category is required.');
      return;
    }
    if (Number.isNaN(amount) || amount <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }
    if (vatAmount < 0 || vatAmount > amount) {
      setError('VAT Amount must be between 0 and the total expense amount.');
      return;
    }

    try {
      setSubmitting(true);
      const selectedCatObj = categories.find(
        (c) => String(c.id) === String(category) || c.name.toLowerCase() === category.toLowerCase()
      );
      const catDisplayName = selectedCatObj?.name || category;
      const effectiveCompanyId = targetCompanyId ? Number(targetCompanyId) : 1;

      const payload = {
        companyId: effectiveCompanyId,
        date,
        referenceNo: referenceNo.trim(),
        category: String(category),
        amount,
        vatAmount,
        paymentMethod,
        note: note.trim(),
        attachmentFile: attachmentFile || undefined,
      };

      const operation = isEdit ? 'UPDATE' : 'CREATE';
      const endpoint =
        isEdit && expense
          ? ENDPOINTS.EXPENSE.UPDATE(expense.id, effectiveCompanyId)
          : ENDPOINTS.EXPENSE.CREATE(effectiveCompanyId);

      const { type } = await submitWithOfflineSupport<typeof payload, any>({
        module: 'Expense',
        operation,
        endpoint,
        payload,
        description: `Expense: ${catDisplayName} - ${formatSar(amount)}`,
        isOnline,
        onlineSubmit: async (data) => {
          const formData = new FormData();
          formData.append('date', data.date);
          formData.append('referenceNo', data.referenceNo);
          formData.append('category', data.category);
          formData.append('amount', data.amount.toString());
          formData.append('vatAmount', data.vatAmount.toString());
          formData.append('paymentMethod', data.paymentMethod);
          formData.append('companyId', String(effectiveCompanyId));
          if (data.note) formData.append('note', data.note);
          if (data.attachmentFile) formData.append('attachmentFile', data.attachmentFile);

          if (isEdit && expense) {
            const res = await axiosInstance.put(
              ENDPOINTS.EXPENSE.UPDATE(expense.id, effectiveCompanyId),
              formData,
              { headers: { 'Content-Type': 'multipart/form-data' } }
            );
            return res.data?.data ?? res.data?.result ?? res.data;
          }
          const res = await axiosInstance.post(
            ENDPOINTS.EXPENSE.CREATE(effectiveCompanyId),
            formData,
            { headers: { 'Content-Type': 'multipart/form-data' } }
          );
          return res.data?.data ?? res.data?.result ?? res.data;
        },
      });

      if (type === 'offline') {
        onSuccess("Saved Offline. Will sync automatically when you're back online.", 'info');
      } else {
        onSuccess(
          isEdit ? 'Expense updated successfully.' : 'Expense added successfully.',
          'success'
        );
      }

      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to save expense entry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Iconify
          icon={isEdit ? 'solar:pen-bold-duotone' : 'solar:add-circle-bold-duotone'}
          width={24}
          sx={{ color: 'primary.main' }}
        />
        <Typography variant="h6" component="span" fontWeight={700}>
          {isEdit ? 'Edit Expense Record' : 'Record New Expense'}
        </Typography>
      </DialogTitle>

      <DialogContent dividers sx={{ py: 2.5 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2.5 }}>
            {error}
          </Alert>
        )}

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <DatePicker
              label="Expense Date"
              value={parseDateString(date)}
              onChange={(newValue) => setDate(formatDateString(newValue))}
              slotProps={{
                textField: {
                  fullWidth: true,
                  size: 'small',
                },
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              label="Reference / Receipt #"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              size="small"
              InputProps={{
                endAdornment: (
                  <Button
                    size="small"
                    onClick={generateRefNo}
                    sx={{ minWidth: 'auto', p: 0.5, fontSize: 11 }}
                  >
                    Auto
                  </Button>
                ),
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <SearchableAutocomplete
              label="Category"
              placeholder="Select category..."
              required
              loading={loadingCategories}
              disabled={loadingCategories}
              options={categories.filter((c) => c.isActive !== false)}
              value={category}
              onChange={(val) => setCategory(val ? String(val) : '')}
              getOptionLabel={(opt) => opt.name || String(opt.id || '')}
              getOptionValue={(opt) => String(opt.id ?? opt.name)}
              error={Boolean(categoryError)}
              helperText={categoryError}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Payment Method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <MenuItem value="Cash">Cash</MenuItem>
              <MenuItem value="Card">Card</MenuItem>
              <MenuItem value="Bank">Bank Transfer</MenuItem>
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              label="Total Amount (SAR)"
              type="number"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder="0.00"
              size="small"
              inputProps={{ min: 0, step: '0.01' }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              label="Input VAT (SAR)"
              type="number"
              value={vatAmountStr}
              onChange={(e) => setVatAmountStr(e.target.value)}
              placeholder="0.00"
              size="small"
              inputProps={{ min: 0, step: '0.01' }}
              InputProps={{
                endAdornment: (
                  <Button
                    size="small"
                    onClick={handleApply15Vat}
                    sx={{ minWidth: 'auto', p: 0.5, fontSize: 11, whiteSpace: 'nowrap' }}
                  >
                    15% VAT
                  </Button>
                ),
              }}
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              multiline
              rows={2}
              label="Description / Note"
              placeholder="Provide context or payment details..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              size="small"
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Box
              sx={{
                p: 2,
                border: '2px dashed',
                borderColor: 'divider',
                borderRadius: 1,
                textAlign: 'center',
                bgcolor: (theme) =>
                  theme.palette.mode === 'dark' ? 'background.neutral' : '#f9fafb',
                cursor: 'pointer',
                transition: 'all 0.2s',
                '&:hover': {
                  borderColor: 'primary.main',
                  bgcolor: (theme) =>
                    theme.palette.mode === 'dark' ? 'action.hover' : '#EDF4FE',
                },
              }}
              component="label"
            >
              <input
                type="file"
                hidden
                accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xlsx"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    setAttachmentFile(e.target.files[0]);
                  }
                }}
              />
              <Iconify
                icon="solar:upload-square-bold-duotone"
                width={32}
                sx={{ color: 'text.secondary', mb: 0.5 }}
              />
              <Typography variant="body2" fontWeight={600} display="block">
                {attachmentFile ? attachmentFile.name : 'Click to Upload Receipt Attachment'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Supports Images, PDF, Word, Excel (Max 10 MB)
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, display: 'flex', justifyContent: 'space-between' }}>
        <Button onClick={onClose} variant="outlined" color="inherit">
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          color="primary"
          disabled={submitting}
          startIcon={
            submitting ? (
              <CircularProgress size={18} color="inherit" />
            ) : (
              <Iconify icon="solar:diskette-bold" />
            )
          }
          sx={{ px: 3 }}
        >
          {isEdit ? 'Update Expense' : 'Save Expense'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
