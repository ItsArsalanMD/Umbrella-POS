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
import { useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Dialog from '@mui/material/Dialog';
import Switch from '@mui/material/Switch';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import Snackbar from '@mui/material/Snackbar';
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
import InputAdornment from '@mui/material/InputAdornment';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';

import { DashboardContent } from 'src/layouts/dashboard';
import { uploadService, getAppImageUrl } from 'src/services/uploadService';
import { type Company, companyService } from 'src/services/company-service';
import {
  type Store,
  storeService,
  type CreateStoreDto,
  type UpdateStoreBrandingDto,
} from 'src/services/store-service';

import { Iconify } from 'src/components/iconify';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';
import { PERMISSION_KEYS } from 'src/auth/auth-service';

// ----------------------------------------------------------------------

const COLOR_PRESETS = [
  { name: 'Emerald', primary: '#00A76F', secondary: '#078DEE' },
  { name: 'Ocean Blue', primary: '#078DEE', secondary: '#FDA92D' },
  { name: 'Royal Purple', primary: '#8E33FF', secondary: '#FF5630' },
  { name: 'Crimson', primary: '#FF5630', secondary: '#00A76F' },
  { name: 'Amber Gold', primary: '#FFAB00', secondary: '#22C55E' },
  { name: 'Midnight', primary: '#1C252E', secondary: '#00A76F' },
];

const INITIAL_ADD_FORM: CreateStoreDto = {
  storeName: '',
  subdomain: '',
  tagline: '',
  description: '',
  contactPhone: '',
  contactEmail: '',
  address: '',
  primaryColor: '#00A76F',
  secondaryColor: '#078DEE',
};

const INITIAL_EDIT_FORM: UpdateStoreBrandingDto = {
  storeName: '',
  tagline: '',
  description: '',
  contactPhone: '',
  contactEmail: '',
  address: '',
  logoUrl: '',
  bannerUrl: '',
  primaryColor: '#00A76F',
  secondaryColor: '#078DEE',
  isPublished: false,
};

function getErrorMessage(error: any, fallback: string): string {
  return (
    error?.response?.data?.message ??
    error?.response?.data?.title ??
    error?.response?.data?.error ??
    error?.message ??
    fallback
  );
}

export function StoreLauncherView() {
  const { role, companyId: activeCompanyId, company, hasAnyPermission } = useAuth();

  // Resolved dynamic companyId
  const defaultCompanyId = activeCompanyId || company?.id || company?.companyId || '1';

  // Role permissions
  const isSuperAdmin = role === 'SuperAdmin';
  const isAdmin = role === 'Admin';
  const isEntityAdmin = role === 'EntityAdmin';
  const canManage =
    isSuperAdmin ||
    isAdmin ||
    isEntityAdmin ||
    hasAnyPermission([PERMISSION_KEYS.STORE_MANAGE, PERMISSION_KEYS.ADMIN_ORG]);

  // Selected company filter for SuperAdmin
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  // Store data state
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Notifications
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Table pagination & search
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Modals
  const [openAddModal, setOpenAddModal] = useState(false);
  const [openEditModal, setOpenEditModal] = useState(false);
  const [openViewModal, setOpenViewModal] = useState(false);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);

  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [deletingStore, setDeletingStore] = useState<Store | null>(null);

  // Form states
  const [addForm, setAddForm] = useState<CreateStoreDto>(INITIAL_ADD_FORM);
  const [editForm, setEditForm] = useState<UpdateStoreBrandingDto>(INITIAL_EDIT_FORM);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  // Subdomain validation state
  const [checkingSubdomain, setCheckingSubdomain] = useState(false);
  const [subdomainAvailability, setSubdomainAvailability] = useState<{
    checked: boolean;
    available: boolean;
    message?: string;
  } | null>(null);

  // Fetch Companies if SuperAdmin
  useEffect(() => {
    if (isSuperAdmin) {
      companyService
        .getCompanies()
        .then((list) => {
          setCompaniesList(list);
        })
        .catch(() => {
          setCompaniesList([]);
        });
    }
  }, [isSuperAdmin]);

  // Target companyId for store operations
  const activeTargetCompanyId = isSuperAdmin ? selectedCompanyId : defaultCompanyId;

  // Fetch store data
  const loadStoreData = useCallback(async () => {
    if (!activeTargetCompanyId || String(activeTargetCompanyId) === '0') {
      setStores([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await storeService.getStoresList(activeTargetCompanyId);
      setStores(data.filter(Boolean));
    } catch (err: any) {
      console.error('Error fetching store data:', err);
      setError(getErrorMessage(err, 'Failed to fetch store configuration.'));
      setStores([]);
    } finally {
      setLoading(false);
    }
  }, [activeTargetCompanyId]);

  useEffect(() => {
    loadStoreData();
  }, [loadStoreData]);

  // Debounced Subdomain Validation for Add Form
  useEffect(() => {
    let timer: NodeJS.Timeout | undefined;

    const rawSubdomain = addForm.subdomain?.trim().toLowerCase();
    if (!rawSubdomain || !openAddModal) {
      setSubdomainAvailability(null);
      setCheckingSubdomain(false);
    } else if (!/^[a-z0-9-]+$/.test(rawSubdomain)) {
      setSubdomainAvailability({
        checked: true,
        available: false,
        message: 'Only lowercase letters, numbers, and hyphens are allowed.',
      });
    } else {
      timer = setTimeout(async () => {
        setCheckingSubdomain(true);
        try {
          const result = await storeService.checkSubdomain(rawSubdomain, activeTargetCompanyId);
          setSubdomainAvailability({
            checked: true,
            available: result.isAvailable,
            message:
              result.message ||
              (result.isAvailable
                ? 'Subdomain is available!'
                : 'Subdomain is already taken.'),
          });
        } catch {
          setSubdomainAvailability({
            checked: true,
            available: true,
          });
        } finally {
          setCheckingSubdomain(false);
        }
      }, 450);
    }

    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [addForm.subdomain, openAddModal, activeTargetCompanyId]);

  // Filtered stores
  const filteredStores = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return stores;

    return stores.filter((st) => {
      const matchName = st.storeName?.toLowerCase().includes(query);
      const matchSubdomain = st.subdomain?.toLowerCase().includes(query);
      const matchEmail = st.contactEmail?.toLowerCase().includes(query);
      const matchPhone = st.contactPhone?.toLowerCase().includes(query);
      const matchTagline = st.tagline?.toLowerCase().includes(query);
      const matchAddress = st.address?.toLowerCase().includes(query);

      return (
        matchName || matchSubdomain || matchEmail || matchPhone || matchTagline || matchAddress
      );
    });
  }, [stores, search]);

  const pagedStores = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredStores.slice(start, start + rowsPerPage);
  }, [filteredStores, page, rowsPerPage]);

  // Publish / Unpublish Toggle Action
  const handleTogglePublish = async (st: Store) => {
    const targetCompId = st.companyId || activeTargetCompanyId;
    const nextStatus = !st.isPublished;

    try {
      setActionLoading(true);
      setError(null);
      await storeService.publishStore(targetCompId, nextStatus);

      setStores((prev) =>
        prev.map((item) =>
          (item.id && item.id === st.id) || item.subdomain === st.subdomain
            ? { ...item, isPublished: nextStatus }
            : item
        )
      );

      if (selectedStore && selectedStore.subdomain === st.subdomain) {
        setSelectedStore((prev) => (prev ? { ...prev, isPublished: nextStatus } : null));
      }

      setToastMessage(
        nextStatus
          ? `Store "${st.storeName}" has been published live!`
          : `Store "${st.storeName}" is now unpublished (draft).`
      );
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to update store publish status.'));
    } finally {
      setActionLoading(false);
    }
  };

  // Open Add Dialog
  const handleOpenAddModal = () => {
    const targetCompId = Number(activeTargetCompanyId);
    const activeCompanyObj = companiesList.find((c) => String(c.id || c.companyId) === String(activeTargetCompanyId));
    const initialName = activeCompanyObj?.companyName || company?.companyName || company?.name || '';

    setAddForm({
      ...INITIAL_ADD_FORM,
      companyId: targetCompId,
      storeName: initialName,
    });
    setSubdomainAvailability(null);
    setOpenAddModal(true);
  };

  // Submit Add Store
  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.storeName.trim()) {
      setError('Store Name is required.');
      return;
    }
    if (!addForm.subdomain.trim()) {
      setError('Subdomain is required.');
      return;
    }
    if (!/^[a-z0-9-]+$/.test(addForm.subdomain.trim().toLowerCase())) {
      setError('Subdomain may only contain lowercase letters, numbers, and hyphens.');
      return;
    }
    if (subdomainAvailability && !subdomainAvailability.available) {
      setError('The selected subdomain is not available. Please choose another.');
      return;
    }

    try {
      setActionLoading(true);
      setError(null);
      await storeService.createStore({
        ...addForm,
        companyId: Number(activeTargetCompanyId),
        subdomain: addForm.subdomain.trim().toLowerCase(),
      });

      setOpenAddModal(false);
      setSuccess('Store created successfully! Your online storefront is now configured.');
      setToastMessage('Store created successfully!');
      // Immediately refresh without browser reload
      await loadStoreData();
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to create store. Please check the inputs.'));
    } finally {
      setActionLoading(false);
    }
  };

  // Open Edit Dialog
  const handleOpenEditModal = (st: Store) => {
    setSelectedStore(st);
    setEditForm({
      companyId: Number(st.companyId || activeTargetCompanyId),
      storeName: st.storeName || '',
      tagline: st.tagline || '',
      description: st.description || '',
      contactPhone: st.contactPhone || '',
      contactEmail: st.contactEmail || '',
      address: st.address || '',
      logoUrl: st.logoUrl || '',
      bannerUrl: st.bannerUrl || '',
      primaryColor: st.primaryColor || '#00A76F',
      secondaryColor: st.secondaryColor || '#078DEE',
      isPublished: Boolean(st.isPublished),
    });
    setOpenEditModal(true);
  };

  // Submit Edit Store
  const handleUpdateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm.storeName.trim()) {
      setError('Store Name is required.');
      return;
    }

    try {
      setActionLoading(true);
      setError(null);
      await storeService.updateStore({
        ...editForm,
        companyId: Number(selectedStore?.companyId || activeTargetCompanyId),
      });

      setOpenEditModal(false);
      setSuccess('Store branding and configuration updated successfully.');
      setToastMessage('Store updated successfully!');
      // Immediately refresh without browser reload
      await loadStoreData();
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to update store branding.'));
    } finally {
      setActionLoading(false);
    }
  };

  // Open Delete Confirmation Dialog
  const handleOpenDeleteModal = (st: Store) => {
    setDeletingStore(st);
    setOpenDeleteModal(true);
  };

  // Submit Delete Store
  const handleDeleteStore = async () => {
    if (!deletingStore) return;
    const targetCompId = deletingStore.companyId || activeTargetCompanyId;

    try {
      setActionLoading(true);
      setError(null);
      await storeService.deleteStore(targetCompId);
      setOpenDeleteModal(false);
      setDeletingStore(null);
      setSuccess('Store has been deleted successfully.');
      setToastMessage('Store deleted successfully.');
      // Immediately refresh without browser reload
      await loadStoreData();
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to delete store.'));
    } finally {
      setActionLoading(false);
    }
  };

  // Image Upload Handlers
  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setUploadingLogo(true);
      const uploadedUrl = await uploadService.uploadImage(file, 'stores', activeTargetCompanyId);
      setEditForm((prev) => ({ ...prev, logoUrl: uploadedUrl }));
      setToastMessage('Logo uploaded successfully!');
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to upload logo image.'));
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleBannerUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setUploadingBanner(true);
      const uploadedUrl = await uploadService.uploadImage(file, 'stores', activeTargetCompanyId);
      setEditForm((prev) => ({ ...prev, bannerUrl: uploadedUrl }));
      setToastMessage('Banner uploaded successfully!');
    } catch (err: any) {
      setError(getErrorMessage(err, 'Failed to upload banner image.'));
    } finally {
      setUploadingBanner(false);
    }
  };

  // Copy Store Link to Clipboard
  const handleCopyStoreUrl = (subdomain: string) => {
    const url = `https://${subdomain}.umbrellapos.com`;
    navigator.clipboard.writeText(url);
    setToastMessage(`Copied store link: ${url}`);
  };

  return (
    <DashboardContent maxWidth="xl">
      <Stack spacing={3}>
        {/* Page Header Bar */}
        <Box
          display="flex"
          flexWrap="wrap"
          alignItems="center"
          justifyContent="space-between"
          gap={2}
        >
          <Box>
            <Typography variant="h4" fontWeight={700}>
              Store Launcher
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Dashboard &gt; Administration &gt; Store Launcher
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5} alignItems="center">
            {canManage && (
              <Button
                variant="contained"
                startIcon={<Iconify icon="mingcute:add-line" />}
                onClick={handleOpenAddModal}
                disabled={loading || actionLoading}
              >
                Add Store
              </Button>
            )}
          </Stack>
        </Box>

        {/* Global Feedback Alerts */}
        {error && (
          <Alert severity="error" onClose={() => setError(null)}>
            {error}
          </Alert>
        )}
        {success && (
          <Alert severity="success" onClose={() => setSuccess(null)}>
            {success}
          </Alert>
        )}

        {/* Main Card with Toolbar & Table */}
        <Card sx={{ p: { xs: 2, md: 3 } }}>
          {/* Toolbar: Company Selector (if SuperAdmin) + Search Bar + Refresh */}
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            alignItems={{ xs: 'stretch', md: 'center' }}
            sx={{ mb: 3 }}
          >
            {/* Company Selector for SuperAdmin */}
            {isSuperAdmin ? (
              <Box sx={{ minWidth: { xs: '100%', md: 260 } }}>
                <SearchableAutocomplete
                  size="small"
                  label="Company"
                  placeholder="Search company..."
                  options={companiesList}
                  value={selectedCompanyId}
                  onChange={(val) => {
                    setSelectedCompanyId(String(val || ''));
                    setPage(0);
                  }}
                  getOptionLabel={(comp: any) => {
                    const cId = String(comp.id || comp.companyId || '');
                    return `${comp.companyName || comp.name || `Company ${cId}`} (ID: ${cId})`;
                  }}
                  getOptionValue={(comp: any) => String(comp.id || comp.companyId || '')}
                  sx={{ minWidth: { xs: '100%', md: 260 } }}
                />
              </Box>
            ) : null}

            {/* Search Input */}
            <TextField
              size="small"
              placeholder="Search store name, subdomain, email, or tagline..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              sx={{ flex: 1, minWidth: { xs: '100%', md: 280 } }}
              InputProps={{
                startAdornment: (
                  <Iconify
                    icon="solar:magnifer-linear"
                    width={18}
                    sx={{ mr: 1, color: 'text.secondary' }}
                  />
                ),
              }}
            />

            {/* Refresh Button */}
            <Tooltip title="Refresh store list">
              <span>
                <IconButton
                  onClick={loadStoreData}
                  disabled={loading || actionLoading}
                  sx={{
                    bgcolor: (th) =>
                      th.palette.mode === 'dark'
                        ? 'rgba(255, 255, 255, 0.08)'
                        : 'rgba(0, 0, 0, 0.04)',
                  }}
                >
                  <Iconify
                    icon="solar:refresh-bold"
                    sx={{ animation: loading ? 'spin 1s linear infinite' : 'none' }}
                  />
                </IconButton>
              </span>
            </Tooltip>
          </Stack>

          {/* Table Area */}
          {loading ? (
            <Box display="flex" justifyContent="center" alignItems="center" py={8}>
              <Stack spacing={2} alignItems="center">
                <CircularProgress size={40} />
                <Typography variant="body2" color="text.secondary">
                  Loading stores...
                </Typography>
              </Stack>
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Store Name</TableCell>
                    <TableCell>Subdomain / URL</TableCell>
                    <TableCell>Contact</TableCell>
                    <TableCell>Brand Colors</TableCell>
                    <TableCell>Publish Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {pagedStores.length > 0 ? (
                    pagedStores.map((st) => {
                      const storeKey = st.id || st.subdomain;
                      const storeUrl = `https://${st.subdomain}.umbrellapos.com`;

                      return (
                        <TableRow hover key={storeKey}>
                          {/* Store Name & Logo */}
                          <TableCell>
                            <Stack direction="row" spacing={1.5} alignItems="center">
                              <Avatar
                                src={getAppImageUrl(st.logoUrl)}
                                alt={st.storeName}
                                sx={{
                                  width: 44,
                                  height: 44,
                                  bgcolor: st.primaryColor || '#00A76F',
                                  color: '#fff',
                                  fontWeight: 700,
                                }}
                              >
                                {st.storeName?.charAt(0)?.toUpperCase() || 'S'}
                              </Avatar>
                              <Box>
                                <Typography variant="subtitle2" fontWeight={600}>
                                  {st.storeName}
                                </Typography>
                                {st.tagline && (
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    sx={{
                                      display: '-webkit-box',
                                      WebkitLineClamp: 1,
                                      WebkitBoxOrient: 'vertical',
                                      overflow: 'hidden',
                                    }}
                                  >
                                    {st.tagline}
                                  </Typography>
                                )}
                              </Box>
                            </Stack>
                          </TableCell>

                          {/* Subdomain & Link */}
                          <TableCell>
                            <Stack direction="row" spacing={0.75} alignItems="center">
                              <Chip
                                size="small"
                                label={`${st.subdomain}.umbrellapos.com`}
                                variant="outlined"
                                color="primary"
                                onClick={() => handleCopyStoreUrl(st.subdomain)}
                                sx={{
                                  cursor: 'pointer',
                                  fontFamily: 'monospace',
                                  fontWeight: 500,
                                }}
                              />
                              <Tooltip title="Copy link">
                                <IconButton
                                  size="small"
                                  onClick={() => handleCopyStoreUrl(st.subdomain)}
                                >
                                  <Iconify icon="solar:copy-bold" width={16} />
                                </IconButton>
                              </Tooltip>
                            </Stack>
                          </TableCell>

                          {/* Contact */}
                          <TableCell>
                            <Box>
                              <Typography variant="body2">{st.contactEmail || '—'}</Typography>
                              {st.contactPhone && (
                                <Typography variant="caption" color="text.secondary" display="block">
                                  {st.contactPhone}
                                </Typography>
                              )}
                            </Box>
                          </TableCell>

                          {/* Brand Colors */}
                          <TableCell>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Tooltip title={`Primary: ${st.primaryColor || '#00A76F'}`}>
                                <Box
                                  sx={{
                                    width: 22,
                                    height: 22,
                                    borderRadius: '50%',
                                    bgcolor: st.primaryColor || '#00A76F',
                                    border: (th) => `2px solid ${th.palette.background.paper}`,
                                    boxShadow: 1,
                                  }}
                                />
                              </Tooltip>
                              <Tooltip title={`Secondary: ${st.secondaryColor || '#078DEE'}`}>
                                <Box
                                  sx={{
                                    width: 22,
                                    height: 22,
                                    borderRadius: '50%',
                                    bgcolor: st.secondaryColor || '#078DEE',
                                    border: (th) => `2px solid ${th.palette.background.paper}`,
                                    boxShadow: 1,
                                  }}
                                />
                              </Tooltip>
                            </Stack>
                          </TableCell>

                          {/* Status & Quick Toggle */}
                          <TableCell>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Chip
                                size="small"
                                label={st.isPublished ? 'Published' : 'Draft / Unpublished'}
                                color={st.isPublished ? 'success' : 'default'}
                                icon={
                                  <Iconify
                                    icon={
                                      st.isPublished
                                        ? 'solar:check-circle-bold'
                                        : 'solar:close-circle-bold'
                                    }
                                  />
                                }
                              />
                              {canManage && (
                                <Tooltip
                                  title={
                                    st.isPublished
                                      ? 'Click to Unpublish'
                                      : 'Click to Publish live'
                                  }
                                >
                                  <Switch
                                    size="small"
                                    checked={Boolean(st.isPublished)}
                                    onChange={() => handleTogglePublish(st)}
                                    disabled={actionLoading}
                                    color="success"
                                  />
                                </Tooltip>
                              )}
                            </Stack>
                          </TableCell>

                          {/* Actions */}
                          <TableCell align="right">
                            <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                              {/* Open storefront link */}
                              <Tooltip title="Visit Storefront" arrow>
                                <IconButton
                                  size="small"
                                  color="primary"
                                  onClick={() => window.open(storeUrl, '_blank')}
                                >
                                  <Iconify icon="solar:square-top-down-bold" width={18} />
                                </IconButton>
                              </Tooltip>

                              {/* View full store details */}
                              <Tooltip title="View Store Details" arrow>
                                <IconButton
                                  size="small"
                                  color="info"
                                  onClick={() => {
                                    setSelectedStore(st);
                                    setOpenViewModal(true);
                                  }}
                                >
                                  <Iconify icon="solar:eye-bold" width={18} />
                                </IconButton>
                              </Tooltip>

                              {/* Edit */}
                              {canManage && (
                                <>
                                  <Tooltip title="Edit Store & Branding" arrow>
                                    <IconButton
                                      size="small"
                                      onClick={() => handleOpenEditModal(st)}
                                      disabled={actionLoading}
                                    >
                                      <Iconify icon="solar:pen-bold" width={18} />
                                    </IconButton>
                                  </Tooltip>

                                  <Tooltip title="Delete Store" arrow>
                                    <IconButton
                                      size="small"
                                      color="error"
                                      onClick={() => handleOpenDeleteModal(st)}
                                      disabled={actionLoading}
                                    >
                                      <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                                    </IconButton>
                                  </Tooltip>
                                </>
                              )}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                        <Stack spacing={1.5} alignItems="center">
                          <Typography variant="subtitle1" color="text.secondary">
                            No stores found.
                          </Typography>
                          {canManage && (
                            <Button
                              variant="outlined"
                              size="small"
                              startIcon={<Iconify icon="mingcute:add-line" />}
                              onClick={handleOpenAddModal}
                            >
                              Add Store
                            </Button>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {/* Table Pagination */}
          <TablePagination
            component="div"
            count={filteredStores.length}
            page={page}
            rowsPerPage={rowsPerPage}
            onPageChange={(_, newPage) => setPage(newPage)}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[5, 10, 25]}
          />
        </Card>
      </Stack>

      {/* ------------------------------------------------------------------ */}
      {/* ADD STORE DIALOG (Exact fields required by POST /api/Stores)        */}
      {/* ------------------------------------------------------------------ */}
      <Dialog
        open={openAddModal}
        onClose={() => !actionLoading && setOpenAddModal(false)}
        maxWidth="md"
        fullWidth
      >
        <form onSubmit={handleCreateStore}>
          <DialogTitle sx={{ pb: 1 }}>
            <Typography variant="h6" fontWeight={700}>
              Launch New Online Store
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Configure your store name, subdomain, contact details, and brand colors.
            </Typography>
          </DialogTitle>

          <DialogContent dividers>
            <Stack spacing={2.5} sx={{ mt: 1 }}>
              <Grid container spacing={2.5}>
                {/* Store Name (Required) */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    required
                    label="Store Name"
                    placeholder="e.g. Umbrella Superstore"
                    value={addForm.storeName}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, storeName: e.target.value }))
                    }
                    slotProps={{ htmlInput: { maxLength: 200 } }}
                    helperText="Public storefront name (Max 200 chars)"
                  />
                </Grid>

                {/* Subdomain (Required, lowercase letters, numbers, hyphens) */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    required
                    label="Subdomain"
                    placeholder="e.g. umbrella-shop"
                    value={addForm.subdomain}
                    onChange={(e) =>
                      setAddForm((prev) => ({
                        ...prev,
                        subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                      }))
                    }
                    slotProps={{
                      htmlInput: { maxLength: 100 },
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            {checkingSubdomain ? (
                              <CircularProgress size={18} />
                            ) : subdomainAvailability ? (
                              subdomainAvailability.available ? (
                                <Tooltip title="Subdomain is available">
                                  <Iconify icon="solar:check-circle-bold" color="#10B981" />
                                </Tooltip>
                              ) : (
                                <Tooltip title={subdomainAvailability.message || 'Unavailable'}>
                                  <Iconify icon="solar:close-circle-bold" color="#EF4444" />
                                </Tooltip>
                              )
                            ) : null}
                          </InputAdornment>
                        ),
                      },
                    }}
                    error={Boolean(subdomainAvailability && !subdomainAvailability.available)}
                    helperText={
                      subdomainAvailability?.message ||
                      `Store URL: ${addForm.subdomain || 'your-store'}.umbrellapos.com`
                    }
                  />
                </Grid>

                {/* Tagline (Optional) */}
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Tagline"
                    placeholder="e.g. Fresh groceries and daily essentials delivered fast"
                    value={addForm.tagline || ''}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, tagline: e.target.value }))}
                    slotProps={{ htmlInput: { maxLength: 200 } }}
                  />
                </Grid>

                {/* Description (Optional) */}
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    multiline
                    rows={2.5}
                    label="Description"
                    placeholder="Brief overview about your company and storefront products..."
                    value={addForm.description || ''}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, description: e.target.value }))
                    }
                    slotProps={{ htmlInput: { maxLength: 1000 } }}
                  />
                </Grid>

                {/* Contact Email */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    type="email"
                    label="Contact Email"
                    placeholder="orders@umbrella.com"
                    value={addForm.contactEmail || ''}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, contactEmail: e.target.value }))
                    }
                    slotProps={{ htmlInput: { maxLength: 150 } }}
                  />
                </Grid>

                {/* Contact Phone */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    label="Contact Phone"
                    placeholder="+1 (555) 000-1122"
                    value={addForm.contactPhone || ''}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, contactPhone: e.target.value }))
                    }
                    slotProps={{ htmlInput: { maxLength: 50 } }}
                  />
                </Grid>

                {/* Address */}
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Store Address"
                    placeholder="123 Business Avenue, Suite 400"
                    value={addForm.address || ''}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, address: e.target.value }))}
                    slotProps={{ htmlInput: { maxLength: 500 } }}
                  />
                </Grid>

                {/* Theme Presets */}
                <Grid size={{ xs: 12 }}>
                  <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                    Theme Color Presets
                  </Typography>
                  <Stack direction="row" spacing={1.5} flexWrap="wrap" sx={{ gap: 1 }}>
                    {COLOR_PRESETS.map((preset) => (
                      <Chip
                        key={preset.name}
                        label={preset.name}
                        onClick={() =>
                          setAddForm((prev) => ({
                            ...prev,
                            primaryColor: preset.primary,
                            secondaryColor: preset.secondary,
                          }))
                        }
                        avatar={
                          <Avatar
                            sx={{
                              width: 16,
                              height: 16,
                              bgcolor: preset.primary,
                            }}
                          />
                        }
                        variant={addForm.primaryColor === preset.primary ? 'filled' : 'outlined'}
                        color={addForm.primaryColor === preset.primary ? 'primary' : 'default'}
                      />
                    ))}
                  </Stack>
                </Grid>

                {/* Primary Color */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    label="Primary Brand Color"
                    value={addForm.primaryColor || '#00A76F'}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, primaryColor: e.target.value }))
                    }
                    slotProps={{
                      htmlInput: { maxLength: 20 },
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <Box
                              component="input"
                              type="color"
                              value={addForm.primaryColor || '#00A76F'}
                              onChange={(e) =>
                                setAddForm((prev) => ({
                                  ...prev,
                                  primaryColor: e.target.value,
                                }))
                              }
                              sx={{
                                width: 24,
                                height: 24,
                                border: 'none',
                                p: 0,
                                cursor: 'pointer',
                                borderRadius: '50%',
                              }}
                            />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                </Grid>

                {/* Secondary Color */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    label="Secondary Brand Color"
                    value={addForm.secondaryColor || '#078DEE'}
                    onChange={(e) =>
                      setAddForm((prev) => ({ ...prev, secondaryColor: e.target.value }))
                    }
                    slotProps={{
                      htmlInput: { maxLength: 20 },
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <Box
                              component="input"
                              type="color"
                              value={addForm.secondaryColor || '#078DEE'}
                              onChange={(e) =>
                                setAddForm((prev) => ({
                                  ...prev,
                                  secondaryColor: e.target.value,
                                }))
                              }
                              sx={{
                                width: 24,
                                height: 24,
                                border: 'none',
                                p: 0,
                                cursor: 'pointer',
                                borderRadius: '50%',
                              }}
                            />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                </Grid>
              </Grid>
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button
              color="inherit"
              onClick={() => setOpenAddModal(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={
                actionLoading ||
                checkingSubdomain ||
                (subdomainAvailability !== null && !subdomainAvailability.available)
              }
              startIcon={
                actionLoading ? (
                  <CircularProgress size={16} />
                ) : (
                  <Iconify icon="mingcute:add-line" />
                )
              }
            >
              {actionLoading ? 'Creating...' : 'Launch Store'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* ------------------------------------------------------------------ */}
      {/* EDIT STORE DIALOG (Exact fields required by PUT /api/Stores)       */}
      {/* ------------------------------------------------------------------ */}
      <Dialog
        open={openEditModal}
        onClose={() => !actionLoading && setOpenEditModal(false)}
        maxWidth="md"
        fullWidth
      >
        <form onSubmit={handleUpdateStore}>
          <DialogTitle sx={{ pb: 1 }}>
            <Typography variant="h6" fontWeight={700}>
              Edit Store & Branding
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Update store text, colors, logo, and cover banner.
            </Typography>
          </DialogTitle>

          <DialogContent dividers>
            <Stack spacing={2.5} sx={{ mt: 1 }}>
              <Grid container spacing={2.5}>
                {/* Store Name (Required) */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    required
                    label="Store Name"
                    value={editForm.storeName}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, storeName: e.target.value }))
                    }
                    slotProps={{ htmlInput: { maxLength: 200 } }}
                  />
                </Grid>

                {/* Subdomain (Readonly display) */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    disabled
                    label="Subdomain (Fixed)"
                    value={selectedStore ? `${selectedStore.subdomain}.umbrellapos.com` : ''}
                    helperText="Subdomain cannot be modified after creation."
                  />
                </Grid>

                {/* Tagline */}
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Tagline"
                    value={editForm.tagline || ''}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, tagline: e.target.value }))}
                    slotProps={{ htmlInput: { maxLength: 200 } }}
                  />
                </Grid>

                {/* Description */}
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    multiline
                    rows={2.5}
                    label="Description"
                    value={editForm.description || ''}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, description: e.target.value }))
                    }
                    slotProps={{ htmlInput: { maxLength: 1000 } }}
                  />
                </Grid>

                {/* Contact Email */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    type="email"
                    label="Contact Email"
                    value={editForm.contactEmail || ''}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, contactEmail: e.target.value }))
                    }
                    slotProps={{ htmlInput: { maxLength: 150 } }}
                  />
                </Grid>

                {/* Contact Phone */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    label="Contact Phone"
                    value={editForm.contactPhone || ''}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, contactPhone: e.target.value }))
                    }
                    slotProps={{ htmlInput: { maxLength: 50 } }}
                  />
                </Grid>

                {/* Address */}
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Store Address"
                    value={editForm.address || ''}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, address: e.target.value }))}
                    slotProps={{ htmlInput: { maxLength: 500 } }}
                  />
                </Grid>

                {/* Logo Upload */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                      Store Logo
                    </Typography>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Avatar
                        src={getAppImageUrl(editForm.logoUrl)}
                        sx={{
                          width: 52,
                          height: 52,
                          bgcolor: editForm.primaryColor || '#00A76F',
                        }}
                      >
                        {editForm.storeName?.charAt(0)?.toUpperCase() || 'S'}
                      </Avatar>
                      <Box>
                        <Button
                          variant="outlined"
                          component="label"
                          size="small"
                          disabled={uploadingLogo}
                          startIcon={
                            uploadingLogo ? (
                              <CircularProgress size={14} />
                            ) : (
                              <Iconify icon="solar:cloud-upload-bold" />
                            )
                          }
                        >
                          {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
                          <input
                            type="file"
                            hidden
                            accept="image/*"
                            onChange={handleLogoUpload}
                          />
                        </Button>
                        {editForm.logoUrl && (
                          <Button
                            size="small"
                            color="error"
                            onClick={() => setEditForm((prev) => ({ ...prev, logoUrl: '' }))}
                            sx={{ ml: 1 }}
                          >
                            Remove
                          </Button>
                        )}
                      </Box>
                    </Stack>
                  </Paper>
                </Grid>

                {/* Banner Cover Upload */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="subtitle2" fontWeight={600} gutterBottom>
                      Header Banner Cover
                    </Typography>
                    <Stack direction="row" spacing={2} alignItems="center">
                      {editForm.bannerUrl ? (
                        <Box
                          component="img"
                          src={getAppImageUrl(editForm.bannerUrl)}
                          sx={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 1 }}
                        />
                      ) : (
                        <Box
                          sx={{
                            width: 52,
                            height: 52,
                            borderRadius: 1,
                            bgcolor: 'grey.300',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Iconify icon="solar:gallery-bold" color="grey.600" />
                        </Box>
                      )}
                      <Box>
                        <Button
                          variant="outlined"
                          component="label"
                          size="small"
                          disabled={uploadingBanner}
                          startIcon={
                            uploadingBanner ? (
                              <CircularProgress size={14} />
                            ) : (
                              <Iconify icon="solar:cloud-upload-bold" />
                            )
                          }
                        >
                          {uploadingBanner ? 'Uploading...' : 'Upload Banner'}
                          <input
                            type="file"
                            hidden
                            accept="image/*"
                            onChange={handleBannerUpload}
                          />
                        </Button>
                        {editForm.bannerUrl && (
                          <Button
                            size="small"
                            color="error"
                            onClick={() => setEditForm((prev) => ({ ...prev, bannerUrl: '' }))}
                            sx={{ ml: 1 }}
                          >
                            Remove
                          </Button>
                        )}
                      </Box>
                    </Stack>
                  </Paper>
                </Grid>

                {/* Primary Color */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    label="Primary Color"
                    value={editForm.primaryColor || '#00A76F'}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, primaryColor: e.target.value }))
                    }
                    slotProps={{
                      htmlInput: { maxLength: 20 },
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <Box
                              component="input"
                              type="color"
                              value={editForm.primaryColor || '#00A76F'}
                              onChange={(e) =>
                                setEditForm((prev) => ({
                                  ...prev,
                                  primaryColor: e.target.value,
                                }))
                              }
                              sx={{
                                width: 24,
                                height: 24,
                                border: 'none',
                                p: 0,
                                cursor: 'pointer',
                                borderRadius: '50%',
                              }}
                            />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                </Grid>

                {/* Secondary Color */}
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    fullWidth
                    label="Secondary Color"
                    value={editForm.secondaryColor || '#078DEE'}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, secondaryColor: e.target.value }))
                    }
                    slotProps={{
                      htmlInput: { maxLength: 20 },
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <Box
                              component="input"
                              type="color"
                              value={editForm.secondaryColor || '#078DEE'}
                              onChange={(e) =>
                                setEditForm((prev) => ({
                                  ...prev,
                                  secondaryColor: e.target.value,
                                }))
                              }
                              sx={{
                                width: 24,
                                height: 24,
                                border: 'none',
                                p: 0,
                                cursor: 'pointer',
                                borderRadius: '50%',
                              }}
                            />
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                </Grid>

                {/* isPublished switch */}
                <Grid size={{ xs: 12 }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={Boolean(editForm.isPublished)}
                        onChange={(e) =>
                          setEditForm((prev) => ({ ...prev, isPublished: e.target.checked }))
                        }
                        color="success"
                      />
                    }
                    label={
                      <Box>
                        <Typography variant="subtitle2" fontWeight={600}>
                          Publish Storefront Live
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Make this store visible to customers online
                        </Typography>
                      </Box>
                    }
                  />
                </Grid>
              </Grid>
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button
              color="inherit"
              onClick={() => setOpenEditModal(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={actionLoading || uploadingLogo || uploadingBanner}
              startIcon={
                actionLoading ? <CircularProgress size={16} /> : <Iconify icon="solar:pen-bold" />
              }
            >
              {actionLoading ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* ------------------------------------------------------------------ */}
      {/* VIEW STORE DETAILS DIALOG                                          */}
      {/* ------------------------------------------------------------------ */}
      <Dialog
        open={openViewModal && Boolean(selectedStore)}
        onClose={() => setOpenViewModal(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Stack direction="row" spacing={2} alignItems="center">
            <Avatar
              src={getAppImageUrl(selectedStore?.logoUrl)}
              alt={selectedStore?.storeName}
              sx={{
                width: 48,
                height: 48,
                bgcolor: selectedStore?.primaryColor || '#00A76F',
                fontWeight: 700,
              }}
            >
              {selectedStore?.storeName?.charAt(0)?.toUpperCase() || 'S'}
            </Avatar>
            <Box>
              <Typography variant="h6" fontWeight={700}>
                {selectedStore?.storeName}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {selectedStore?.subdomain}.umbrellapos.com
              </Typography>
            </Box>
          </Stack>
        </DialogTitle>

        <DialogContent dividers>
          {selectedStore && (
            <Stack spacing={3} sx={{ mt: 1 }}>
              {/* Banner if available */}
              {selectedStore.bannerUrl && (
                <Box
                  component="img"
                  src={getAppImageUrl(selectedStore.bannerUrl)}
                  alt="Banner"
                  sx={{
                    width: '100%',
                    height: 140,
                    objectFit: 'cover',
                    borderRadius: 1.5,
                  }}
                />
              )}

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary">
                    Store Name
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {selectedStore.storeName}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary">
                    Subdomain / URL
                  </Typography>
                  <Typography variant="body2" fontWeight={600} sx={{ fontFamily: 'monospace' }}>
                    https://{selectedStore.subdomain}.umbrellapos.com
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary">
                    Status
                  </Typography>
                  <Box sx={{ mt: 0.5 }}>
                    <Chip
                      size="small"
                      label={selectedStore.isPublished ? 'Published Live' : 'Draft / Unpublished'}
                      color={selectedStore.isPublished ? 'success' : 'default'}
                    />
                  </Box>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary">
                    Brand Colors
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
                    <Chip
                      size="small"
                      label={`Primary: ${selectedStore.primaryColor || '#00A76F'}`}
                      sx={{ bgcolor: selectedStore.primaryColor || '#00A76F', color: '#fff' }}
                    />
                    <Chip
                      size="small"
                      label={`Secondary: ${selectedStore.secondaryColor || '#078DEE'}`}
                      sx={{ bgcolor: selectedStore.secondaryColor || '#078DEE', color: '#fff' }}
                    />
                  </Stack>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary">
                    Contact Email
                  </Typography>
                  <Typography variant="body2">{selectedStore.contactEmail || '—'}</Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" color="text.secondary">
                    Contact Phone
                  </Typography>
                  <Typography variant="body2">{selectedStore.contactPhone || '—'}</Typography>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Typography variant="caption" color="text.secondary">
                    Tagline
                  </Typography>
                  <Typography variant="body2">{selectedStore.tagline || '—'}</Typography>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Typography variant="caption" color="text.secondary">
                    Description
                  </Typography>
                  <Typography variant="body2">{selectedStore.description || '—'}</Typography>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Typography variant="caption" color="text.secondary">
                    Address
                  </Typography>
                  <Typography variant="body2">{selectedStore.address || '—'}</Typography>
                </Grid>
              </Grid>
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant="outlined"
            startIcon={<Iconify icon="solar:square-top-down-bold" />}
            onClick={() =>
              window.open(`https://${selectedStore?.subdomain}.umbrellapos.com`, '_blank')
            }
          >
            Visit Storefront
          </Button>
          <Button color="inherit" onClick={() => setOpenViewModal(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* ------------------------------------------------------------------ */}
      {/* DELETE STORE CONFIRMATION DIALOG                                    */}
      {/* ------------------------------------------------------------------ */}
      <Dialog
        open={openDeleteModal}
        onClose={() => !actionLoading && setOpenDeleteModal(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Typography variant="h6" fontWeight={700}>
            Delete Online Store?
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Are you sure you want to permanently delete{' '}
            <strong>{deletingStore?.storeName}</strong>? This will take your online storefront
            offline and release the subdomain <strong>{deletingStore?.subdomain}</strong>.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            color="inherit"
            onClick={() => setOpenDeleteModal(false)}
            disabled={actionLoading}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDeleteStore}
            disabled={actionLoading}
            startIcon={
              actionLoading ? (
                <CircularProgress size={16} />
              ) : (
                <Iconify icon="solar:trash-bin-trash-bold" />
              )
            }
          >
            {actionLoading ? 'Deleting...' : 'Delete Store'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Global Toast Snackbar */}
      <Snackbar
        open={Boolean(toastMessage)}
        autoHideDuration={4000}
        onClose={() => setToastMessage(null)}
        message={toastMessage}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      />
    </DashboardContent>
  );
}

export default StoreLauncherView;
