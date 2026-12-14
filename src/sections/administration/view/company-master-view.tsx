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
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Switch from '@mui/material/Switch';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';

import { DashboardContent } from 'src/layouts/dashboard';
import { companyService } from 'src/services/company-service';
import { uploadService, getAppImageUrl } from 'src/services/uploadService';

import { Iconify } from 'src/components/iconify';

import { useAuth } from 'src/auth/auth-context';
import { PERMISSION_KEYS } from 'src/auth/auth-service';
import { PermissionGuard } from 'src/auth/permission-guard';

const SAUDI_VAT_REGEX = /^3\d{13}3$/;

type Company = {
  id: string;
  name?: string;
  companyId?: string;
  companyName: string;
  legalNameAr?: string;
  crNumber?: string;
  vatNumber?: string;
  gstNumber?: string;
  branchName?: string;
  code: string;
  address?: string;
  buildingNumber?: string;
  streetName?: string;
  district?: string;
  postalCode?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  countryCode?: string;
  phone?: string;
  email?: string;
  taxType?: string;
  defaultVatRate?: number;
  enableZatca?: boolean;
  currency?: string;
  logoUrl?: string;
  plan?: string;
  accountingCompanyId?: string | null;
  isActive: boolean;
  status?: string;
};

type CompanyForm = {
  companyName: string;
  legalNameAr: string;
  crNumber: string;
  vatNumber: string;
  branchName: string;
  code: string;
  address: string;
  buildingNumber: string;
  streetName: string;
  district: string;
  postalCode: string;
  city: string;
  country: string;
  countryCode: string;
  phone: string;
  email: string;
  taxType: string;
  defaultVatRate: number;
  enableZatca: boolean;
  currency: string;
  logoUrl: string;
  plan: string;
  isActive: boolean;
};

const emptyForm: CompanyForm = {
  companyName: '',
  legalNameAr: '',
  crNumber: '',
  vatNumber: '',
  branchName: '',
  code: '',
  address: '',
  buildingNumber: '',
  streetName: '',
  district: '',
  postalCode: '',
  city: '',
  country: 'Saudi Arabia',
  countryCode: 'SA',
  phone: '',
  email: '',
  taxType: 'VAT',
  defaultVatRate: 15,
  enableZatca: true,
  currency: 'SAR',
  logoUrl: '',
  plan: '',
  isActive: true,
};

const read = (value: any, ...keys: string[]) =>
  keys.reduce((result, key) => result ?? value?.[key], undefined);

function normalizeCompany(company: any): Company {
  const vat = read(company, 'vatNumber', 'VatNumber', 'gstNumber', 'GstNumber') ?? '';
  return {
    id: String(read(company, 'id', 'Id', 'companyId', 'CompanyId') ?? company.code ?? ''),
    name: read(company, 'name', 'Name') ?? '',
    companyId: read(company, 'companyId', 'CompanyId'),
    companyName: read(company, 'companyName', 'CompanyName') ?? '',
    legalNameAr: read(company, 'legalNameAr', 'LegalNameAr') ?? '',
    crNumber: read(company, 'crNumber', 'CrNumber') ?? '',
    vatNumber: vat,
    gstNumber: vat,
    branchName: read(company, 'branchName', 'BranchName') ?? '',
    code: read(company, 'code', 'Code') ?? '',
    address: read(company, 'address', 'Address') ?? '',
    buildingNumber: read(company, 'buildingNumber', 'BuildingNumber') ?? '',
    streetName: read(company, 'streetName', 'StreetName') ?? '',
    district: read(company, 'district', 'District') ?? '',
    postalCode: read(company, 'postalCode', 'PostalCode', 'zipCode', 'ZipCode') ?? '',
    city: read(company, 'city', 'City') ?? '',
    state: read(company, 'state', 'State') ?? '',
    zipCode: read(company, 'zipCode', 'ZipCode', 'postalCode', 'PostalCode') ?? '',
    country: read(company, 'country', 'Country') ?? '',
    countryCode: read(company, 'countryCode', 'CountryCode') ?? 'SA',
    phone: read(company, 'phone', 'Phone') ?? '',
    email: read(company, 'email', 'Email') ?? '',
    taxType: read(company, 'taxType', 'TaxType') ?? 'VAT',
    defaultVatRate: Number(read(company, 'defaultVatRate', 'DefaultVatRate') ?? 15),
    enableZatca: read(company, 'enableZatca', 'EnableZatca') ?? true,
    currency: read(company, 'currency', 'Currency') ?? 'SAR',
    logoUrl: read(company, 'logoUrl', 'LogoUrl') ?? '',
    plan: read(company, 'plan', 'Plan') ?? '',
    accountingCompanyId: read(company, 'accountingCompanyId', 'AccountingCompanyId') ?? null,
    isActive: read(company, 'isActive', 'IsActive') ?? true,
    status: read(company, 'status', 'Status') ?? '',
  };
}

function getErrorMessage(error: any, fallback: string) {
  const data = error?.response?.data;
  if (data?.errors && typeof data.errors === 'object') {
    const fieldMessages = Object.entries(data.errors)
      .flatMap(([field, msgs]) =>
        Array.isArray(msgs) ? msgs.map((m) => `${field}: ${m}`) : [`${field}: ${String(msgs)}`]
      )
      .filter(Boolean);
    if (fieldMessages.length > 0) {
      return fieldMessages.join(' | ');
    }
  }
  return data?.message ?? data?.title ?? error?.message ?? fallback;
}

export function CompanyMasterView() {
  const { isSuperAdmin, hasPermission } = useAuth();
  const canView = isSuperAdmin || hasPermission(PERMISSION_KEYS.ADMIN_ORG);
  const canAdd = isSuperAdmin;
  const canEdit = isSuperAdmin || hasPermission(PERMISSION_KEYS.ADMIN_ORG);
  const canDelete = isSuperAdmin;

  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [success, setSuccess] = useState('');
  const [openModal, setOpenModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [form, setForm] = useState<CompanyForm>(emptyForm);
  const [vatError, setVatError] = useState('');
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [viewingCompany, setViewingCompany] = useState<Company | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchCompanies = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const list = await companyService.getCompanies();
      setCompanies(list.map(normalizeCompany));
    } catch (err: any) {
      setError(getErrorMessage(err, 'Unable to load companies'));
      setCompanies([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (canView) void fetchCompanies();
    else setLoading(false);
  }, [canView, fetchCompanies]);

  const updateField = (field: keyof CompanyForm, value: string | boolean | number) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (field === 'vatNumber') {
      const v = String(value).trim();
      setVatError(
        v && !SAUDI_VAT_REGEX.test(v)
          ? 'VAT Number must be 15 digits starting and ending with 3 (e.g. 300000000000003).'
          : ''
      );
    }
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingCompany && !canAdd) {
      setModalError('You do not have permission to create companies.');
      return;
    }
    if (editingCompany && !canEdit) {
      setModalError('You do not have permission to edit companies.');
      return;
    }

    if (!form.companyName.trim()) {
      setModalError('Company Name (English) is required.');
      return;
    }

    const cleanVat = form.vatNumber.trim();
    if (cleanVat && !SAUDI_VAT_REGEX.test(cleanVat)) {
      setVatError('VAT Number must be 15 digits starting and ending with 3 (3XXXXXXXXXXXXX3).');
      setModalError('VAT Number must be 15 digits starting and ending with 3 (3XXXXXXXXXXXXX3).');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      setModalError('');
      setSuccess('');
      const payload = {
        ...form,
        companyName: form.companyName.trim(),
        legalNameAr: form.legalNameAr.trim() || undefined,
        crNumber: form.crNumber.trim() || undefined,
        vatNumber: cleanVat || undefined,
        gstNumber: cleanVat || undefined,
        branchName: form.branchName.trim() || undefined,
        code: form.code.trim() || undefined,
        address: form.address.trim() || undefined,
        buildingNumber: form.buildingNumber.trim() || undefined,
        streetName: form.streetName.trim() || undefined,
        district: form.district.trim() || undefined,
        city: form.city.trim() || undefined,
        phone: form.phone.trim() || undefined,
        email: form.email.trim() || undefined,
        zipCode: form.postalCode.trim() || undefined,
        postalCode: form.postalCode.trim() || undefined,
        country: form.country.trim() || undefined,
        countryCode: (form.countryCode || 'SA').trim().toUpperCase(),
        taxType: form.taxType || 'VAT',
        defaultVatRate: Number(form.defaultVatRate) || 15,
        currency: (form.currency || 'SAR').trim().toUpperCase(),
        logoUrl: form.logoUrl.trim() || undefined,
        plan: form.plan.trim() || undefined,
      };
      if (editingCompany) {
        await companyService.updateCompany(editingCompany.id, payload);
        setSuccess('Company legal & ZATCA profile updated successfully.');
      } else {
        await companyService.createCompany(payload);
        setSuccess('Company created and accounting/ZATCA provisioned successfully.');
      }
      setForm(emptyForm);
      setVatError('');
      setModalError('');
      setEditingCompany(null);
      setOpenModal(false);
      await fetchCompanies();
    } catch (err: any) {
      setModalError(
        getErrorMessage(
          err,
          editingCompany ? 'Unable to update company' : 'Unable to create company'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (company: Company) => {
    if (!canEdit) {
      setError('You do not have permission to edit companies.');
      return;
    }
    setEditingCompany(company);
    setVatError('');
    setModalError('');
    setForm({
      companyName: company.companyName ?? '',
      legalNameAr: company.legalNameAr ?? '',
      crNumber: company.crNumber ?? '',
      vatNumber: company.vatNumber ?? company.gstNumber ?? '',
      branchName: company.branchName ?? '',
      code: company.code ?? '',
      address: company.address ?? '',
      buildingNumber: company.buildingNumber ?? '',
      streetName: company.streetName ?? '',
      district: company.district ?? '',
      postalCode: company.postalCode ?? company.zipCode ?? '',
      city: company.city ?? '',
      country: company.country ?? 'Saudi Arabia',
      countryCode: company.countryCode ?? 'SA',
      phone: company.phone ?? '',
      email: company.email ?? '',
      taxType: company.taxType ?? 'VAT',
      defaultVatRate: company.defaultVatRate ?? 15,
      enableZatca: company.enableZatca ?? true,
      currency: company.currency ?? 'SAR',
      logoUrl: company.logoUrl ?? '',
      plan: company.plan ?? '',
      isActive: company.isActive,
    });
    setOpenModal(true);
  };

  const handleDelete = async (companyId: string) => {
    if (!canDelete) {
      setError('You do not have permission to delete companies.');
      return;
    }
    try {
      setDeletingId(companyId);
      setError('');
      setSuccess('');
      await companyService.deleteCompany(companyId);
      setSuccess('Company deleted successfully.');
      await fetchCompanies();
    } catch (err: any) {
      setError(getErrorMessage(err, 'Unable to delete company'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <PermissionGuard permission={PERMISSION_KEYS.ADMIN_ORG} showAccessDenied>
      <DashboardContent>
        <Stack spacing={3}>
          <Box
            display="flex"
            flexWrap="wrap"
            alignItems="center"
            justifyContent="space-between"
            gap={2}
          >
            <Box>
              <Typography variant="h4" fontWeight={700}>
                Company Master &amp; ZATCA Legal Profile
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Configure organization legal details, Arabic name, CR, VAT number, ZATCA e-invoicing,
                and SAR currency defaults.
              </Typography>
            </Box>
            {canAdd ? (
              <Button
                variant="contained"
                startIcon={<Iconify icon="mingcute:add-line" />}
                onClick={() => {
                  setEditingCompany(null);
                  setVatError('');
                  setForm(emptyForm);
                  setOpenModal(true);
                }}
              >
                Add Company
              </Button>
            ) : null}
          </Box>

          {error ? <Alert severity="error">{error}</Alert> : null}
          {success ? <Alert severity="success">{success}</Alert> : null}

          <Card sx={{ p: { xs: 2, md: 3 }, borderRadius: '16px', border: '1px solid #E5E8EB' }}>
            {loading ? (
              <Box display="flex" justifyContent="center" py={6}>
                <CircularProgress />
              </Box>
            ) : (
              <TableContainer sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ '& th, & td': { px: 1 } }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Company Name</TableCell>
                      <TableCell>Legal Name (AR)</TableCell>
                      <TableCell>VAT / CR</TableCell>
                      <TableCell>Branch / Code</TableCell>
                      <TableCell>City</TableCell>
                      <TableCell>Tax / Currency</TableCell>
                      <TableCell>ZATCA</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {companies.length ? (
                      companies.map((company) => (
                        <TableRow hover key={company.id}>
                          <TableCell>
                            <Typography fontWeight={600}>{company.companyName || '—'}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {company.email || company.phone || ''}
                            </Typography>
                          </TableCell>
                          <TableCell dir="rtl">{company.legalNameAr || '—'}</TableCell>
                          <TableCell sx={{ fontFamily: 'monospace', fontSize: 12 }}>
                            <Box>VAT: {company.vatNumber || '—'}</Box>
                            <Box color="text.secondary">CR: {company.crNumber || '—'}</Box>
                          </TableCell>
                          <TableCell>
                            <Box>{company.branchName || 'Main'}</Box>
                            <Typography variant="caption" color="text.secondary">
                              {company.code || '—'}
                            </Typography>
                          </TableCell>
                          <TableCell>{company.city || '—'}</TableCell>
                          <TableCell>
                            {company.taxType || 'VAT'} {company.defaultVatRate ?? 15}% ·{' '}
                            {company.currency || 'SAR'}
                          </TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              label={company.enableZatca ? 'Enabled' : 'Disabled'}
                              color={company.enableZatca ? 'info' : 'default'}
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              label={company.isActive ? 'Active' : 'Inactive'}
                              color={company.isActive ? 'success' : 'default'}
                            />
                          </TableCell>
                          <TableCell align="right">
                            <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                              <Tooltip title="View Company" arrow>
                                <IconButton
                                  size="small"
                                  color="info"
                                  onClick={() => setViewingCompany(company)}
                                >
                                  <Iconify icon="solar:eye-bold" width={18} />
                                </IconButton>
                              </Tooltip>
                              {canEdit ? (
                                <Tooltip title="Edit Company" arrow>
                                  <IconButton size="small" onClick={() => handleEdit(company)}>
                                    <Iconify icon="solar:pen-bold" width={18} />
                                  </IconButton>
                                </Tooltip>
                              ) : null}
                              {canDelete ? (
                                <Tooltip title="Delete Company" arrow>
                                  <IconButton
                                    size="small"
                                    color="error"
                                    disabled={deletingId === company.id}
                                    onClick={() => void handleDelete(company.id)}
                                  >
                                    <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                                  </IconButton>
                                </Tooltip>
                              ) : null}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                          No companies found.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Card>
        </Stack>

        {/* Add / Edit Company Dialog */}
        <Dialog
          open={openModal && Boolean(editingCompany ? canEdit : canAdd)}
          onClose={() => setOpenModal(false)}
          fullWidth
          maxWidth="md"
        >
          <Box component="form" noValidate onSubmit={handleSave}>
            <DialogTitle>
              {editingCompany
                ? `Edit Organization: ${editingCompany.companyName}`
                : 'Add Organization & ZATCA Profile'}
            </DialogTitle>
            <DialogContent dividers>
              <Stack spacing={2.5} sx={{ pt: 1 }}>
                {modalError ? <Alert severity="error">{modalError}</Alert> : null}
                <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                  Legal &amp; ZATCA Identification
                </Typography>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      required
                      label="Company Name (English)"
                      value={form.companyName}
                      onChange={(e) => updateField('companyName', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Legal Name (Arabic / الاسم القانوني)"
                      value={form.legalNameAr}
                      inputProps={{ dir: 'rtl' }}
                      onChange={(e) => updateField('legalNameAr', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="VAT Number (15 digits)"
                      placeholder="300000000000003"
                      value={form.vatNumber}
                      error={Boolean(vatError)}
                      helperText={vatError || 'Format: ^3\\d{13}3$'}
                      onChange={(e) =>
                        updateField('vatNumber', e.target.value.replace(/\D/g, '').slice(0, 15))
                      }
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="CR Number (Commercial Reg.)"
                      placeholder="1010123456"
                      value={form.crNumber}
                      onChange={(e) => updateField('crNumber', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Branch Name / Code"
                      placeholder="Main Branch"
                      value={form.branchName}
                      onChange={(e) => updateField('branchName', e.target.value)}
                    />
                  </Grid>
                </Grid>

                <Divider />
                <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                  Saudi National Address (ZATCA Phase 2)
                </Typography>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 3 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Building Number"
                      value={form.buildingNumber}
                      onChange={(e) => updateField('buildingNumber', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 5 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Street Name"
                      value={form.streetName}
                      onChange={(e) => updateField('streetName', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="District"
                      value={form.district}
                      onChange={(e) => updateField('district', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="City"
                      value={form.city}
                      onChange={(e) => updateField('city', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Postal Code"
                      value={form.postalCode}
                      onChange={(e) => updateField('postalCode', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Country Code"
                      value={form.countryCode}
                      onChange={(e) => updateField('countryCode', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Full Address Line"
                      value={form.address}
                      onChange={(e) => updateField('address', e.target.value)}
                    />
                  </Grid>
                </Grid>

                <Divider />
                <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                  Tax, Currency &amp; Contact Settings
                </Typography>

                <Grid container spacing={2} alignItems="center">
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Phone"
                      value={form.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Email"
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Company Code"
                      value={form.code}
                      onChange={(e) => updateField('code', e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      label="Tax Regime"
                      value={form.taxType}
                      onChange={(e) => updateField('taxType', e.target.value)}
                    >
                      <MenuItem value="VAT">VAT (Saudi Arabia)</MenuItem>
                      <MenuItem value="GST">GST</MenuItem>
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      label="Default VAT Rate (%)"
                      value={form.defaultVatRate}
                      inputProps={{ min: 0, max: 100, step: '0.01' }}
                      onChange={(e) => updateField('defaultVatRate', Number(e.target.value))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      select
                      fullWidth
                      size="small"
                      label="Currency"
                      value={(form.currency || 'SAR').toUpperCase()}
                      onChange={(e) => updateField('currency', e.target.value)}
                    >
                      <MenuItem value="SAR">SAR (Saudi Riyal)</MenuItem>
                      <MenuItem value="INR">INR (Indian Rupee)</MenuItem>
                      <MenuItem value="USD">USD (US Dollar)</MenuItem>
                      <MenuItem value="AED">AED (UAE Dirham)</MenuItem>
                      <MenuItem value="EUR">EUR (Euro)</MenuItem>
                      <MenuItem value="GBP">GBP (British Pound)</MenuItem>
                      {form.currency &&
                        !['SAR', 'INR', 'USD', 'AED', 'EUR', 'GBP'].includes(
                          form.currency.toUpperCase()
                        ) && (
                          <MenuItem value={form.currency.toUpperCase()}>
                            {form.currency.toUpperCase()}
                          </MenuItem>
                        )}
                    </TextField>
                  </Grid>
                </Grid>

                <Stack direction="row" spacing={3} alignItems="center" flexWrap="wrap">
                  <Button variant="outlined" component="label" disabled={uploadingLogo}>
                    {uploadingLogo ? 'Uploading...' : 'Upload Company Logo'}
                    <input
                      type="file"
                      hidden
                      accept="image/png, image/jpeg, image/jpg, image/webp"
                      onChange={async (event) => {
                        const file = event.target.files?.[0];
                        if (!file) return;
                        try {
                          setUploadingLogo(true);
                          const url = await uploadService.uploadImage(file, 'companies');
                          updateField('logoUrl', url);
                        } catch (err: any) {
                          setError(getErrorMessage(err, 'Unable to upload logo'));
                        } finally {
                          setUploadingLogo(false);
                        }
                      }}
                    />
                  </Button>

                  {form.logoUrl && (
                    <Box
                      component="img"
                      src={getAppImageUrl(form.logoUrl)}
                      alt="Company logo"
                      sx={{
                        height: 40,
                        width: 40,
                        objectFit: 'contain',
                        borderRadius: 1,
                        border: '1px solid #E5E8EB',
                      }}
                    />
                  )}

                  <FormControlLabel
                    control={
                      <Switch
                        checked={form.enableZatca}
                        onChange={(event) => updateField('enableZatca', event.target.checked)}
                      />
                    }
                    label="Enable ZATCA E-Invoicing"
                  />

                  <FormControlLabel
                    control={
                      <Switch
                        checked={form.isActive}
                        onChange={(event) => updateField('isActive', event.target.checked)}
                      />
                    }
                    label="Company Active"
                  />
                </Stack>
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setOpenModal(false)} color="inherit">
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={submitting}>
                {submitting ? <CircularProgress size={24} color="inherit" /> : 'Save Organization'}
              </Button>
            </DialogActions>
          </Box>
        </Dialog>

        {/* View Company Dialog */}
        <Dialog
          open={!!viewingCompany}
          onClose={() => setViewingCompany(null)}
          fullWidth
          maxWidth="sm"
        >
          <DialogTitle>Organization Details</DialogTitle>
          <DialogContent dividers>
            {viewingCompany ? (
              <Stack spacing={2}>
                <Box>
                  <Typography variant="h6">{viewingCompany.companyName || '—'}</Typography>
                  {viewingCompany.legalNameAr && (
                    <Typography variant="body1" dir="rtl" color="text.secondary">
                      {viewingCompany.legalNameAr}
                    </Typography>
                  )}
                </Box>
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                    gap: 2,
                  }}
                >
                  {[
                    ['VAT Number', viewingCompany.vatNumber],
                    ['CR Number', viewingCompany.crNumber],
                    ['Branch', viewingCompany.branchName],
                    ['Code', viewingCompany.code],
                    ['Tax / VAT', `${viewingCompany.taxType || 'VAT'} ${viewingCompany.defaultVatRate ?? 15}%`],
                    ['Currency', viewingCompany.currency || 'SAR'],
                    ['Building / Street', `${viewingCompany.buildingNumber || '-'} ${viewingCompany.streetName || ''}`],
                    ['District / Postal', `${viewingCompany.district || '-'} ${viewingCompany.postalCode || ''}`],
                    ['City', viewingCompany.city],
                    ['Phone', viewingCompany.phone],
                    ['Email', viewingCompany.email],
                    ['Address', viewingCompany.address],
                  ].map(([label, value]) => (
                    <Box key={String(label)} sx={{ minWidth: 0 }}>
                      <Typography variant="caption" color="text.secondary">
                        {label}
                      </Typography>
                      <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                        {value || '—'}
                      </Typography>
                    </Box>
                  ))}
                </Box>
                <Stack direction="row" spacing={1}>
                  <Chip
                    label={viewingCompany.isActive ? 'Active' : 'Inactive'}
                    color={viewingCompany.isActive ? 'success' : 'default'}
                    size="small"
                  />
                  <Chip
                    label={viewingCompany.enableZatca ? 'ZATCA Enabled' : 'ZATCA Disabled'}
                    color={viewingCompany.enableZatca ? 'info' : 'default'}
                    size="small"
                    variant="outlined"
                  />
                </Stack>
              </Stack>
            ) : null}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setViewingCompany(null)}>Close</Button>
          </DialogActions>
        </Dialog>
      </DashboardContent>
    </PermissionGuard>
  );
}

export default CompanyMasterView;
