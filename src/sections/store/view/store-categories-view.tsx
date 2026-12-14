import { varAlpha } from 'minimal-shared/utils';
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
import Grid from '@mui/material/Grid';
import Menu from '@mui/material/Menu';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Paper from '@mui/material/Paper';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Dialog from '@mui/material/Dialog';
import Drawer from '@mui/material/Drawer';
import Switch from '@mui/material/Switch';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import MenuItem from '@mui/material/MenuItem';
import Collapse from '@mui/material/Collapse';
import Skeleton from '@mui/material/Skeleton';
import Snackbar from '@mui/material/Snackbar';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import { useTheme } from '@mui/material/styles';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import InputAdornment from '@mui/material/InputAdornment';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';

import { RouterLink } from 'src/routes/components';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Store, storeService } from 'src/services/store-service';
import { uploadService, getAppImageUrl } from 'src/services/uploadService';
import { type Company, companyService } from 'src/services/company-service';
import {
  type StoreCategory,
  getStoreCategoryId,
  storeCategoryService,
  type StoreSubCategory,
  getStoreSubCategoryId,
  type CreateStoreCategoryDto,
  type UpdateStoreCategoryDto,
  type CreateStoreSubCategoryDto,
  type UpdateStoreSubCategoryDto,
} from 'src/services/store-category-service';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';
import { PERMISSION_KEYS } from 'src/auth/auth-service';

// ----------------------------------------------------------------------

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

interface CategoryFormState {
  categoryName: string;
  slug: string;
  imageUrl: string;
  displayOrder: number;
  isActive: boolean;
}

const INITIAL_CATEGORY_FORM: CategoryFormState = {
  categoryName: '',
  slug: '',
  imageUrl: '',
  displayOrder: 0,
  isActive: true,
};

interface SubCategoryFormState {
  subCategoryName: string;
  slug: string;
  displayOrder: number;
  isActive: boolean;
}

const INITIAL_SUBCATEGORY_FORM: SubCategoryFormState = {
  subCategoryName: '',
  slug: '',
  displayOrder: 0,
  isActive: true,
};

// ----------------------------------------------------------------------

export function StoreCategoriesView() {
  const theme = useTheme();
  const { companyId: defaultCompanyId, role: userRole, hasAnyPermission } = useAuth();

  const isSuperAdmin = userRole === 'SuperAdmin';
  const isAdmin = userRole === 'Admin';
  const isEntityAdmin = userRole === 'EntityAdmin';
  const canManage =
    isSuperAdmin ||
    isAdmin ||
    isEntityAdmin ||
    hasAnyPermission([PERMISSION_KEYS.STORE_MANAGE, PERMISSION_KEYS.ADMIN_ORG]);

  // Company selection for SuperAdmin
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId || 1));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  // Store selection
  const [storesList, setStoresList] = useState<Store[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<number | string>('');
  const [storesLoading, setStoresLoading] = useState(true);

  // Categories data
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedCategoryId, setExpandedCategoryId] = useState<number | null>(null);

  // Subcategories cache per category { [categoryId]: StoreSubCategory[] }
  const [subcategoriesMap, setSubcategoriesMap] = useState<Record<number, StoreSubCategory[]>>({});
  const [subcategoriesLoadingMap, setSubcategoriesLoadingMap] = useState<Record<number, boolean>>({});

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Category Actions Menu
  const [categoryMenuAnchor, setCategoryMenuAnchor] = useState<null | HTMLElement>(null);
  const [menuTargetCategory, setMenuTargetCategory] = useState<StoreCategory | null>(null);

  // Category Dialogs State
  const [openCategoryDialog, setOpenCategoryDialog] = useState(false);
  const [isEditingCategory, setIsEditingCategory] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [categoryForm, setCategoryForm] = useState<CategoryFormState>(INITIAL_CATEGORY_FORM);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [categorySubmitting, setCategorySubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Delete Category Dialog State
  const [openDeleteCategoryDialog, setOpenDeleteCategoryDialog] = useState(false);
  const [deletingCategory, setDeletingCategory] = useState<StoreCategory | null>(null);

  // Subcategory Dialogs State
  const [openSubCategoryDialog, setOpenSubCategoryDialog] = useState(false);
  const [isEditingSubCategory, setIsEditingSubCategory] = useState(false);
  const [editingSubCategoryId, setEditingSubCategoryId] = useState<number | null>(null);
  const [parentCategoryForSub, setParentCategoryForSub] = useState<StoreCategory | null>(null);
  const [parentCategoryIdForSub, setParentCategoryIdForSub] = useState<number>(0);
  const [parentCategoryNameForSub, setParentCategoryNameForSub] = useState<string>('');
  const [subCategoryForm, setSubCategoryForm] = useState<SubCategoryFormState>(INITIAL_SUBCATEGORY_FORM);
  const [subSlugManuallyEdited, setSubSlugManuallyEdited] = useState(false);
  const [subCategorySubmitting, setSubCategorySubmitting] = useState(false);

  // Delete Subcategory Dialog State
  const [openDeleteSubCategoryDialog, setOpenDeleteSubCategoryDialog] = useState(false);
  const [deletingSubCategory, setDeletingSubCategory] = useState<StoreSubCategory | null>(null);
  const [deletingSubCategoryParentId, setDeletingSubCategoryParentId] = useState<number | null>(null);

  // Subcategories Dedicated Drawer State
  const [openSubDrawer, setOpenSubDrawer] = useState(false);
  const [drawerCategory, setDrawerCategory] = useState<StoreCategory | null>(null);

  // Feedback Notification
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const showSnackbar = useCallback((message: string, severity: 'success' | 'error' | 'warning' | 'info' = 'success') => {
    setSnackbar({ open: true, message, severity });
  }, []);

  const handleCloseSnackbar = () => {
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  // Active Target Company ID
  const activeCompanyId = isSuperAdmin ? selectedCompanyId : defaultCompanyId;

  // 1. Fetch Companies if SuperAdmin
  useEffect(() => {
    if (isSuperAdmin) {
      companyService
        .getCompanies()
        .then((list) => setCompaniesList(list))
        .catch(() => setCompaniesList([]));
    }
  }, [isSuperAdmin]);

  // 2. Fetch Stores for active company
  const loadStores = useCallback(async () => {
    if (!activeCompanyId || String(activeCompanyId) === '0') {
      setStoresList([]);
      setSelectedStoreId('');
      setStoresLoading(false);
      return;
    }

    try {
      setStoresLoading(true);
      const list = await storeService.getStoresList(activeCompanyId);
      const validStores = list.filter((s) => s && (s.id || s.storeId));
      setStoresList(validStores);

      if (validStores.length > 0) {
        const firstStoreId = validStores[0].id ?? validStores[0].storeId ?? '';
        setSelectedStoreId((prev) => {
          const exists = validStores.some((s) => String(s.id ?? s.storeId) === String(prev));
          return exists ? prev : firstStoreId;
        });
      } else {
        setSelectedStoreId('');
        setCategories([]);
      }
    } catch (err: any) {
      console.error('Error loading stores:', err);
      showSnackbar('Failed to load stores for the selected company.', 'error');
      setStoresList([]);
      setSelectedStoreId('');
    } finally {
      setStoresLoading(false);
    }
  }, [activeCompanyId, showSnackbar]);

  useEffect(() => {
    loadStores();
  }, [loadStores]);

  // 3. Fetch Categories for selected store
  const loadCategories = useCallback(async () => {
    if (!selectedStoreId || String(selectedStoreId) === '0') {
      setCategories([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await storeCategoryService.getCategoriesByStore(selectedStoreId);
      setCategories(data);
    } catch (err: any) {
      console.error('Error loading store categories:', err);
      showSnackbar(err?.response?.data?.message || err?.message || 'Failed to fetch categories for this store.', 'error');
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, [selectedStoreId, showSnackbar]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // 4. Fetch Subcategories for a parent category
  const loadSubcategories = useCallback(
    async (categoryId: number, forceRefresh = false) => {
      if (!forceRefresh && subcategoriesMap[categoryId]) {
        return;
      }
      setSubcategoriesLoadingMap((prev) => ({ ...prev, [categoryId]: true }));
      try {
        const subs = await storeCategoryService.getSubcategories(categoryId);
        setSubcategoriesMap((prev) => ({ ...prev, [categoryId]: subs }));
      } catch (err: any) {
        console.error(`Error loading subcategories for category ${categoryId}:`, err);
        setSubcategoriesMap((prev) => ({ ...prev, [categoryId]: [] }));
      } finally {
        setSubcategoriesLoadingMap((prev) => ({ ...prev, [categoryId]: false }));
      }
    },
    [subcategoriesMap]
  );

  // Toggle Category Inline Row Expansion
  const handleToggleExpand = (category: StoreCategory) => {
    const catId = getStoreCategoryId(category);
    if (expandedCategoryId === catId) {
      setExpandedCategoryId(null);
    } else {
      setExpandedCategoryId(catId);
      loadSubcategories(catId);
    }
  };

  // Selected Store Object
  const currentStore = useMemo(
    () => storesList.find((s) => String(s.id ?? s.storeId) === String(selectedStoreId)) || null,
    [storesList, selectedStoreId]
  );

  // Metrics calculation
  const metrics = useMemo(() => {
    const totalCategories = categories.length;
    const activeCategories = categories.filter((c) => c.isActive).length;
    let totalSubcategoriesCount = 0;
    Object.values(subcategoriesMap).forEach((list) => {
      totalSubcategoriesCount += list.length;
    });
    return {
      totalCategories,
      activeCategories,
      totalSubcategoriesCount,
    };
  }, [categories, subcategoriesMap]);

  // Filter & Search
  const filteredCategories = useMemo(
    () =>
      categories.filter((cat) => {
        const matchSearch =
          !searchQuery ||
          cat.categoryName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          cat.slug?.toLowerCase().includes(searchQuery.toLowerCase());

        const matchStatus =
          statusFilter === 'all' ||
          (statusFilter === 'active' && cat.isActive) ||
          (statusFilter === 'inactive' && !cat.isActive);

        return matchSearch && matchStatus;
      }),
    [categories, searchQuery, statusFilter]
  );

  const paginatedCategories = useMemo(
    () => filteredCategories.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filteredCategories, page, rowsPerPage]
  );

  // ----------------------------------------------------------------------
  // Category CRUD Handlers
  // ----------------------------------------------------------------------

  const handleOpenAddCategory = () => {
    if (!selectedStoreId) {
      showSnackbar('Please select or create an active Store first.', 'warning');
      return;
    }
    setIsEditingCategory(false);
    setEditingCategoryId(null);
    setCategoryForm(INITIAL_CATEGORY_FORM);
    setSlugManuallyEdited(false);
    setOpenCategoryDialog(true);
  };

  const handleOpenEditCategory = (cat: StoreCategory) => {
    const catId = getStoreCategoryId(cat);
    setIsEditingCategory(true);
    setEditingCategoryId(catId);
    setCategoryForm({
      categoryName: cat.categoryName || '',
      slug: cat.slug || generateSlug(cat.categoryName || ''),
      imageUrl: cat.imageUrl || '',
      displayOrder: cat.displayOrder ?? 0,
      isActive: cat.isActive ?? true,
    });
    setSlugManuallyEdited(true);
    setOpenCategoryDialog(true);
    handleCloseCategoryMenu();
  };

  const handleOpenDeleteCategory = (cat: StoreCategory) => {
    setDeletingCategory(cat);
    setOpenDeleteCategoryDialog(true);
    handleCloseCategoryMenu();
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showSnackbar('Please upload a valid image file (PNG, JPG, WEBP).', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showSnackbar('Image size should be less than 5MB.', 'error');
      return;
    }

    try {
      setUploadingImage(true);
      const url = await uploadService.uploadImage(file, 'categories', activeCompanyId);
      setCategoryForm((prev) => ({ ...prev, imageUrl: url }));
      showSnackbar('Category image uploaded successfully!', 'success');
    } catch (err: any) {
      console.error('Image upload failed:', err);
      showSnackbar(err?.response?.data?.message || 'Failed to upload image.', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmitCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.categoryName.trim()) {
      showSnackbar('Category Name is required.', 'error');
      return;
    }
    if (!selectedStoreId) {
      showSnackbar('Active storeId is required.', 'error');
      return;
    }

    setCategorySubmitting(true);
    try {
      const finalSlug = categoryForm.slug.trim() || generateSlug(categoryForm.categoryName);

      if (isEditingCategory && editingCategoryId) {
        const dto: UpdateStoreCategoryDto = {
          storeId: Number(selectedStoreId),
          categoryName: categoryForm.categoryName.trim(),
          slug: finalSlug,
          imageUrl: categoryForm.imageUrl?.trim() || null,
          displayOrder: Number(categoryForm.displayOrder ?? 0),
          isActive: categoryForm.isActive,
        };
        await storeCategoryService.updateCategory(editingCategoryId, dto);
        showSnackbar('Category updated successfully!', 'success');
      } else {
        const dto: CreateStoreCategoryDto = {
          storeId: Number(selectedStoreId),
          categoryName: categoryForm.categoryName.trim(),
          slug: finalSlug,
          imageUrl: categoryForm.imageUrl?.trim() || null,
          displayOrder: Number(categoryForm.displayOrder ?? 0),
          isActive: categoryForm.isActive,
        };
        await storeCategoryService.createCategory(dto);
        showSnackbar('Category created successfully!', 'success');
      }

      setOpenCategoryDialog(false);
      setCategoryForm(INITIAL_CATEGORY_FORM);
      await loadCategories();
    } catch (err: any) {
      console.error('Category submit error:', err);
      showSnackbar(err?.response?.data?.message || err?.message || 'Failed to save category.', 'error');
    } finally {
      setCategorySubmitting(false);
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!deletingCategory) return;
    const catId = getStoreCategoryId(deletingCategory);

    setCategorySubmitting(true);
    try {
      await storeCategoryService.deleteCategory(catId);
      showSnackbar(`Category "${deletingCategory.categoryName}" deleted successfully!`, 'success');
      setOpenDeleteCategoryDialog(false);
      setDeletingCategory(null);
      if (expandedCategoryId === catId) {
        setExpandedCategoryId(null);
      }
      await loadCategories();
    } catch (err: any) {
      console.error('Error deleting category:', err);
      showSnackbar(err?.response?.data?.message || err?.message || 'Failed to delete category.', 'error');
    } finally {
      setCategorySubmitting(false);
    }
  };

  // ----------------------------------------------------------------------
  // Subcategory CRUD Handlers
  // ----------------------------------------------------------------------

  const handleOpenAddSubCategory = (parentCat: StoreCategory) => {
    const parentId = getStoreCategoryId(parentCat);
    setParentCategoryForSub(parentCat);
    setParentCategoryIdForSub(parentId);
    setParentCategoryNameForSub(parentCat.categoryName || '');
    setIsEditingSubCategory(false);
    setEditingSubCategoryId(null);
    setSubCategoryForm(INITIAL_SUBCATEGORY_FORM);
    setSubSlugManuallyEdited(false);
    setOpenSubCategoryDialog(true);
    handleCloseCategoryMenu();
  };

  const handleOpenEditSubCategory = (sub: StoreSubCategory, parentCat: StoreCategory) => {
    const subId = getStoreSubCategoryId(sub);
    const parentId = getStoreCategoryId(parentCat) || Number(sub.categoryId ?? sub.parentCategoryId ?? sub.storeCategoryId ?? 0);
    setParentCategoryForSub(parentCat);
    setParentCategoryIdForSub(parentId);
    setParentCategoryNameForSub(parentCat.categoryName || '');
    setIsEditingSubCategory(true);
    setEditingSubCategoryId(subId);
    setSubCategoryForm({
      subCategoryName: sub.subCategoryName || '',
      slug: sub.slug || generateSlug(sub.subCategoryName || ''),
      displayOrder: sub.displayOrder ?? 0,
      isActive: sub.isActive ?? true,
    });
    setSubSlugManuallyEdited(true);
    setOpenSubCategoryDialog(true);
  };

  const handleOpenDeleteSubCategory = (sub: StoreSubCategory, parentCatId: number) => {
    setDeletingSubCategory(sub);
    setDeletingSubCategoryParentId(parentCatId);
    setOpenDeleteSubCategoryDialog(true);
  };

  const handleSubmitSubCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const parentCatId = parentCategoryIdForSub || getStoreCategoryId(parentCategoryForSub);
    if (!parentCatId || parentCatId <= 0) {
      showSnackbar('Valid Parent Category ID is required.', 'error');
      return;
    }
    if (!subCategoryForm.subCategoryName.trim()) {
      showSnackbar('Subcategory Name is required.', 'error');
      return;
    }

    const finalSlug = subCategoryForm.slug.trim() || generateSlug(subCategoryForm.subCategoryName);

    setSubCategorySubmitting(true);
    try {
      if (isEditingSubCategory && editingSubCategoryId) {
        const dto: UpdateStoreSubCategoryDto = {
          subCategoryName: subCategoryForm.subCategoryName.trim(),
          slug: finalSlug,
          displayOrder: Number(subCategoryForm.displayOrder ?? 0),
          isActive: subCategoryForm.isActive,
        };
        await storeCategoryService.updateSubcategory(editingSubCategoryId, dto);
        showSnackbar('Subcategory updated successfully!', 'success');
      } else {
        const dto: CreateStoreSubCategoryDto = {
          storeCategoryId: parentCatId,
          subCategoryName: subCategoryForm.subCategoryName.trim(),
          slug: finalSlug,
          displayOrder: Number(subCategoryForm.displayOrder ?? 0),
          isActive: subCategoryForm.isActive,
        };
        await storeCategoryService.createSubcategory(dto);
        showSnackbar('Subcategory created successfully!', 'success');
      }

      setOpenSubCategoryDialog(false);
      setSubCategoryForm(INITIAL_SUBCATEGORY_FORM);
      await loadSubcategories(parentCatId, true);
      await loadCategories();
    } catch (err: any) {
      console.error('Subcategory submit error:', err);
      showSnackbar(err?.response?.data?.message || err?.message || 'Failed to save subcategory.', 'error');
    } finally {
      setSubCategorySubmitting(false);
    }
  };

  const handleConfirmDeleteSubCategory = async () => {
    if (!deletingSubCategory || !deletingSubCategoryParentId) return;
    const subId = getStoreSubCategoryId(deletingSubCategory);

    setSubCategorySubmitting(true);
    try {
      await storeCategoryService.deleteSubcategory(subId);
      showSnackbar(`Subcategory "${deletingSubCategory.subCategoryName}" deleted successfully!`, 'success');
      setOpenDeleteSubCategoryDialog(false);
      setDeletingSubCategory(null);
      await loadSubcategories(deletingSubCategoryParentId, true);
      await loadCategories();
    } catch (err: any) {
      console.error('Error deleting subcategory:', err);
      showSnackbar(err?.response?.data?.message || err?.message || 'Failed to delete subcategory.', 'error');
    } finally {
      setSubCategorySubmitting(false);
    }
  };

  // Open full subcategory manager drawer
  const handleOpenDrawer = (cat: StoreCategory) => {
    const catId = getStoreCategoryId(cat);
    setDrawerCategory(cat);
    setOpenSubDrawer(true);
    loadSubcategories(catId);
    handleCloseCategoryMenu();
  };

  // Category menu handlers
  const handleOpenCategoryMenu = (event: React.MouseEvent<HTMLElement>, cat: StoreCategory) => {
    setCategoryMenuAnchor(event.currentTarget);
    setMenuTargetCategory(cat);
  };

  const handleCloseCategoryMenu = () => {
    setCategoryMenuAnchor(null);
    setMenuTargetCategory(null);
  };

  return (
    <DashboardContent>
      {/* ------------------------------------------------------------------ */}
      {/* PAGE HEADER & CONTROLS */}
      {/* ------------------------------------------------------------------ */}
      <Box sx={{ mb: { xs: 2.5, md: 3.5 } }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          justifyContent="space-between"
          gap={2}
          sx={{ mb: 2 }}
        >
          <Box>
            <Typography variant="h4" fontWeight={700} sx={{ letterSpacing: -0.5 }}>
              Store Categories
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Dashboard &gt; Store &gt; Store Categories &amp; Subcategories
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<Iconify icon="solar:refresh-bold" />}
              onClick={() => {
                loadStores();
                loadCategories();
              }}
              disabled={loading || storesLoading}
            >
              Refresh
            </Button>

            {canManage && (
              <Button
                variant="contained"
                startIcon={<Iconify icon="mingcute:add-line" />}
                onClick={handleOpenAddCategory}
                disabled={!selectedStoreId || loading || storesLoading}
              >
                Add Category
              </Button>
            )}
          </Stack>
        </Stack>

        {/* Store & Company Selector Bar */}
        <Paper
          elevation={0}
          sx={{
            p: 2,
            borderRadius: 1.5,
            border: `1px solid ${theme.vars.palette.divider}`,
            bgcolor: varAlpha(theme.vars.palette.background.neutralChannel, 0.4),
          }}
        >
          <Grid container spacing={2} alignItems="center">
            {isSuperAdmin && (
              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <SearchableAutocomplete
                  fullWidth
                  size="small"
                  label="Select Company (Tenant)"
                  placeholder="Search company..."
                  options={companiesList}
                  value={selectedCompanyId}
                  onChange={(val) => {
                    setSelectedCompanyId(String(val || ''));
                    setPage(0);
                  }}
                  getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
                  getOptionValue={(comp) => String(comp.companyId)}
                />
              </Grid>
            )}

            <Grid size={{ xs: 12, sm: isSuperAdmin ? 6 : 8, md: isSuperAdmin ? 4 : 5 }}>
              <SearchableAutocomplete
                fullWidth
                size="small"
                label="Active Store"
                placeholder="Search store..."
                options={storesList}
                value={selectedStoreId}
                onChange={(val) => {
                  setSelectedStoreId(val ? Number(val) : '');
                  setPage(0);
                  setExpandedCategoryId(null);
                }}
                getOptionLabel={(store) =>
                  store.subdomain
                    ? `${store.storeName} (${store.subdomain})`
                    : store.storeName
                }
                getOptionValue={(store) => store.id ?? store.storeId}
                loading={storesLoading}
                disabled={storesLoading || storesList.length === 0}
              />
            </Grid>

            <Grid size={{ xs: 12, md: isSuperAdmin ? 4 : 7 }}>
              {currentStore ? (
                <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
                  <Label color={currentStore.isPublished ? 'success' : 'warning'} variant="soft">
                    {currentStore.isPublished ? 'Store Online' : 'Draft / Unpublished'}
                  </Label>
                  {currentStore.subdomain && (
                    <Label color="info" variant="soft">
                      {currentStore.subdomain}
                    </Label>
                  )}
                  <Button
                    component={RouterLink}
                    href="/administration/store-launcher"
                    size="small"
                    color="primary"
                    startIcon={<Iconify icon="solar:pen-bold" width={14} />}
                  >
                    Manage Store
                  </Button>
                </Stack>
              ) : !storesLoading && storesList.length === 0 ? (
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="caption" color="error.main">
                    No store configured for this company.
                  </Typography>
                  <Button
                    component={RouterLink}
                    href="/administration/store-launcher"
                    size="small"
                    variant="outlined"
                    color="primary"
                  >
                    Launch Store
                  </Button>
                </Stack>
              ) : null}
            </Grid>
          </Grid>
        </Paper>
      </Box>

      {/* ------------------------------------------------------------------ */}
      {/* METRIC OVERVIEW CARDS */}
      {/* ------------------------------------------------------------------ */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Card
            sx={{
              p: 2.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: theme.customShadows?.card || '0 2px 8px rgba(0,0,0,0.08)',
            }}
          >
            <Box>
              <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 0.5 }}>
                Total Categories
              </Typography>
              <Typography variant="h3" fontWeight={700} color="primary.main">
                {metrics.totalCategories}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Configured for {currentStore?.storeName || 'Active Store'}
              </Typography>
            </Box>
            <Avatar
              sx={{
                width: 54,
                height: 54,
                bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.12),
                color: 'primary.main',
              }}
            >
              <Iconify icon="solar:folder-with-files-bold-duotone" width={28} />
            </Avatar>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Card
            sx={{
              p: 2.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: theme.customShadows?.card || '0 2px 8px rgba(0,0,0,0.08)',
            }}
          >
            <Box>
              <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 0.5 }}>
                Active Categories
              </Typography>
              <Typography variant="h3" fontWeight={700} color="success.main">
                {metrics.activeCategories}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Visible on storefront &amp; customer catalog
              </Typography>
            </Box>
            <Avatar
              sx={{
                width: 54,
                height: 54,
                bgcolor: varAlpha(theme.vars.palette.success.mainChannel, 0.12),
                color: 'success.main',
              }}
            >
              <Iconify icon="solar:check-circle-bold-duotone" width={28} />
            </Avatar>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <Card
            sx={{
              p: 2.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: theme.customShadows?.card || '0 2px 8px rgba(0,0,0,0.08)',
            }}
          >
            <Box>
              <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 0.5 }}>
                Subcategories
              </Typography>
              <Typography variant="h3" fontWeight={700} color="info.main">
                {metrics.totalSubcategoriesCount}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Nested product sub-hierarchies
              </Typography>
            </Box>
            <Avatar
              sx={{
                width: 54,
                height: 54,
                bgcolor: varAlpha(theme.vars.palette.info.mainChannel, 0.12),
                color: 'info.main',
              }}
            >
              <Iconify icon="solar:diagram-up-bold-duotone" width={28} />
            </Avatar>
          </Card>
        </Grid>
      </Grid>

      {/* ------------------------------------------------------------------ */}
      {/* CATEGORIES TABLE CARD */}
      {/* ------------------------------------------------------------------ */}
      <Card sx={{ boxShadow: theme.customShadows?.card || '0 2px 8px rgba(0,0,0,0.08)' }}>
        {/* Table Toolbar */}
        <Box
          sx={{
            p: 2.5,
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { xs: 'stretch', sm: 'center' },
            justifyContent: 'space-between',
            gap: 2,
            borderBottom: `1px solid ${theme.vars.palette.divider}`,
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
            <Typography variant="h6" fontWeight={700}>
              Category Catalog
            </Typography>
            <Label color="default" variant="filled">
              {filteredCategories.length} items
            </Label>
          </Stack>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems="center">
            {/* Status Filter */}
            <SearchableAutocomplete
              size="small"
              sx={{ minWidth: 140 }}
              label="Status"
              options={[
                { value: 'all', label: 'All Status' },
                { value: 'active', label: 'Active Only' },
                { value: 'inactive', label: 'Inactive Only' },
              ]}
              value={statusFilter}
              getOptionLabel={(o) => o.label}
              getOptionValue={(o) => o.value}
              onChange={(val) => {
                setStatusFilter(val || 'all');
                setPage(0);
              }}
              disableClearable
            />

            {/* Search input */}
            <TextField
              size="small"
              placeholder="Search category or slug..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(0);
              }}
              sx={{ minWidth: { xs: '100%', sm: 240 } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Iconify icon="solar:magnifer-linear" width={18} />
                  </InputAdornment>
                ),
                endAdornment: searchQuery ? (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setSearchQuery('')}>
                      <Iconify icon="solar:close-circle-bold" width={16} />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
            />
          </Stack>
        </Box>

        {/* Table Content */}
        <Scrollbar>
          <TableContainer sx={{ minWidth: 850 }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: 48 }} />
                  <TableCell>Image</TableCell>
                  <TableCell>Category Name &amp; Slug</TableCell>
                  <TableCell>Store Association</TableCell>
                  <TableCell align="center">Display Order</TableCell>
                  <TableCell align="center">Status</TableCell>
                  <TableCell align="center">Subcategories</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton width={24} height={24} /></TableCell>
                      <TableCell><Skeleton variant="circular" width={40} height={40} /></TableCell>
                      <TableCell><Skeleton width={180} height={24} /></TableCell>
                      <TableCell><Skeleton width={120} height={24} /></TableCell>
                      <TableCell align="center"><Skeleton width={40} height={24} sx={{ mx: 'auto' }} /></TableCell>
                      <TableCell align="center"><Skeleton width={60} height={24} sx={{ mx: 'auto' }} /></TableCell>
                      <TableCell align="center"><Skeleton width={90} height={24} sx={{ mx: 'auto' }} /></TableCell>
                      <TableCell align="right"><Skeleton width={70} height={24} sx={{ ml: 'auto' }} /></TableCell>
                    </TableRow>
                  ))
                ) : !selectedStoreId ? (
                  <TableRow>
                    <TableCell colSpan={8} sx={{ py: 8, textAlign: 'center' }}>
                      <Box sx={{ maxWidth: 420, mx: 'auto' }}>
                        <Avatar
                          sx={{
                            width: 64,
                            height: 64,
                            mx: 'auto',
                            mb: 2,
                            bgcolor: varAlpha(theme.vars.palette.warning.mainChannel, 0.12),
                            color: 'warning.main',
                          }}
                        >
                          <Iconify icon="solar:shop-2-bold-duotone" width={36} />
                        </Avatar>
                        <Typography variant="h6" fontWeight={700} gutterBottom>
                          No Store Selected
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                          Please select or create an online store in Store Launcher to manage categories.
                        </Typography>
                        <Button
                          component={RouterLink}
                          href="/administration/store-launcher"
                          variant="contained"
                          color="primary"
                          startIcon={<Iconify icon="solar:shop-2-bold" />}
                        >
                          Open Store Launcher
                        </Button>
                      </Box>
                    </TableCell>
                  </TableRow>
                ) : paginatedCategories.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} sx={{ py: 8, textAlign: 'center' }}>
                      <Box sx={{ maxWidth: 360, mx: 'auto' }}>
                        <Avatar
                          sx={{
                            width: 64,
                            height: 64,
                            mx: 'auto',
                            mb: 2,
                            bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.12),
                            color: 'primary.main',
                          }}
                        >
                          <Iconify icon="solar:folder-with-files-bold-duotone" width={36} />
                        </Avatar>
                        <Typography variant="h6" fontWeight={700} gutterBottom>
                          No Categories Found
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                          {searchQuery || statusFilter !== 'all'
                            ? 'No categories match the active filters.'
                            : `There are currently no categories created for ${currentStore?.storeName || 'this store'}.`}
                        </Typography>
                        {canManage && (
                          <Button
                            variant="contained"
                            startIcon={<Iconify icon="mingcute:add-line" />}
                            onClick={handleOpenAddCategory}
                          >
                            + Add First Category
                          </Button>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedCategories.map((category) => {
                    const catId = getStoreCategoryId(category);
                    const isExpanded = expandedCategoryId === catId;
                    const subList = subcategoriesMap[catId] || [];
                    const subLoading = subcategoriesLoadingMap[catId] || false;

                    return (
                      <CategoryTableRow
                        key={catId}
                        category={category}
                        catId={catId}
                        isExpanded={isExpanded}
                        subList={subList}
                        subLoading={subLoading}
                        canManage={canManage}
                        currentStore={currentStore}
                        onToggleExpand={() => handleToggleExpand(category)}
                        onOpenMenu={(e) => handleOpenCategoryMenu(e, category)}
                        onEdit={() => handleOpenEditCategory(category)}
                        onDelete={() => handleOpenDeleteCategory(category)}
                        onAddSubCategory={() => handleOpenAddSubCategory(category)}
                        onOpenDrawer={() => handleOpenDrawer(category)}
                        onEditSubCategory={(sub) => handleOpenEditSubCategory(sub, category)}
                        onDeleteSubCategory={(sub) => handleOpenDeleteSubCategory(sub, catId)}
                      />
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Scrollbar>

        {/* Pagination */}
        <TablePagination
          component="div"
          count={filteredCategories.length}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </Card>

      {/* ------------------------------------------------------------------ */}
      {/* CATEGORY ACTIONS POPUP MENU */}
      {/* ------------------------------------------------------------------ */}
      <Menu
        anchorEl={categoryMenuAnchor}
        open={Boolean(categoryMenuAnchor)}
        onClose={handleCloseCategoryMenu}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <MenuItem
          onClick={() => {
            if (menuTargetCategory) handleOpenDrawer(menuTargetCategory);
          }}
        >
          <Iconify icon="solar:diagram-up-bold" sx={{ mr: 1.5 }} />
          Manage Subcategories
        </MenuItem>

        <MenuItem
          onClick={() => {
            if (menuTargetCategory) handleOpenAddSubCategory(menuTargetCategory);
          }}
        >
          <Iconify icon="solar:add-circle-bold" sx={{ mr: 1.5 }} />
          Add Subcategory
        </MenuItem>

        <MenuItem
          onClick={() => {
            if (menuTargetCategory) handleOpenEditCategory(menuTargetCategory);
          }}
        >
          <Iconify icon="solar:pen-bold" sx={{ mr: 1.5 }} />
          Edit Category
        </MenuItem>

        <MenuItem
          onClick={() => {
            if (menuTargetCategory) handleOpenDeleteCategory(menuTargetCategory);
          }}
          sx={{ color: 'error.main' }}
        >
          <Iconify icon="solar:trash-bin-trash-bold" sx={{ mr: 1.5 }} />
          Delete Category
        </MenuItem>
      </Menu>

      {/* ------------------------------------------------------------------ */}
      {/* ADD / EDIT CATEGORY DIALOG */}
      {/* ------------------------------------------------------------------ */}
      <Dialog
        open={openCategoryDialog}
        onClose={() => !categorySubmitting && setOpenCategoryDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <form onSubmit={handleSubmitCategory}>
          <DialogTitle sx={{ pb: 1 }}>
            <Typography variant="h5" component="span" fontWeight={700} display="block">
              {isEditingCategory ? 'Edit Store Category' : 'Create Store Category'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Configure category details for {currentStore?.storeName || 'Active Store'}
            </Typography>
          </DialogTitle>

          <DialogContent dividers>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
              {/* Category Name */}
              <TextField
                label="Category Name"
                required
                fullWidth
                value={categoryForm.categoryName}
                onChange={(e) => {
                  const name = e.target.value;
                  setCategoryForm((prev) => ({
                    ...prev,
                    categoryName: name,
                    slug: slugManuallyEdited ? prev.slug : generateSlug(name),
                  }));
                }}
                placeholder="e.g. Fresh Groceries, Electronics, Apparel"
              />

              {/* Slug */}
              <TextField
                label="Category Slug (URL Identifier)"
                required
                fullWidth
                value={categoryForm.slug}
                onChange={(e) => {
                  setSlugManuallyEdited(true);
                  setCategoryForm((prev) => ({ ...prev, slug: generateSlug(e.target.value) }));
                }}
                helperText="Auto-generated web-friendly slug used in storefront URLs."
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Iconify icon="solar:link-bold" width={18} />
                    </InputAdornment>
                  ),
                }}
              />

              {/* Display Order & Active Toggle in 2 columns */}
              <Grid container spacing={2} alignItems="center">
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Display Order"
                    type="number"
                    fullWidth
                    value={categoryForm.displayOrder}
                    onChange={(e) =>
                      setCategoryForm((prev) => ({
                        ...prev,
                        displayOrder: Math.max(0, parseInt(e.target.value, 10) || 0),
                      }))
                    }
                    helperText="Lower numbers appear first on the storefront."
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 1.5,
                      borderRadius: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      bgcolor: varAlpha(theme.vars.palette.background.neutralChannel, 0.5),
                    }}
                  >
                    <Box>
                      <Typography variant="subtitle2">Status</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {categoryForm.isActive ? 'Active on store' : 'Hidden / Inactive'}
                      </Typography>
                    </Box>
                    <Switch
                      checked={categoryForm.isActive}
                      onChange={(e) =>
                        setCategoryForm((prev) => ({ ...prev, isActive: e.target.checked }))
                      }
                      color="success"
                    />
                  </Paper>
                </Grid>
              </Grid>

              {/* Image Upload / Preview */}
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  Category Image
                </Typography>
                <Paper
                  variant="outlined"
                  sx={{
                    p: 2,
                    borderRadius: 1.5,
                    borderStyle: 'dashed',
                    textAlign: 'center',
                    bgcolor: varAlpha(theme.vars.palette.background.neutralChannel, 0.3),
                  }}
                >
                  {categoryForm.imageUrl ? (
                    <Stack alignItems="center" spacing={1.5}>
                      <Box
                        component="img"
                        src={getAppImageUrl(categoryForm.imageUrl)}
                        alt="Category Preview"
                        sx={{
                          width: 120,
                          height: 120,
                          borderRadius: 2,
                          objectFit: 'cover',
                          border: `1px solid ${theme.vars.palette.divider}`,
                        }}
                      />
                      <Stack direction="row" spacing={1}>
                        <Button
                          variant="outlined"
                          size="small"
                          component="label"
                          startIcon={<Iconify icon="solar:camera-bold" />}
                          disabled={uploadingImage}
                        >
                          Change Image
                          <input type="file" accept="image/*" hidden onChange={handleImageUpload} />
                        </Button>
                        <Button
                          variant="text"
                          color="error"
                          size="small"
                          startIcon={<Iconify icon="solar:trash-bin-trash-bold" />}
                          onClick={() => setCategoryForm((prev) => ({ ...prev, imageUrl: '' }))}
                        >
                          Remove
                        </Button>
                      </Stack>
                    </Stack>
                  ) : (
                    <Box>
                      <Avatar
                        sx={{
                          width: 52,
                          height: 52,
                          mx: 'auto',
                          mb: 1,
                          bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.1),
                          color: 'primary.main',
                        }}
                      >
                        <Iconify icon="solar:cloud-upload-bold" width={28} />
                      </Avatar>
                      <Typography variant="body2" fontWeight={600} gutterBottom>
                        Upload Category Thumbnail
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                        PNG, JPG, or WEBP up to 5MB
                      </Typography>
                      <Button
                        variant="outlined"
                        size="small"
                        component="label"
                        startIcon={
                          uploadingImage ? (
                            <CircularProgress size={16} color="inherit" />
                          ) : (
                            <Iconify icon="solar:upload-bold" />
                          )
                        }
                        disabled={uploadingImage}
                      >
                        {uploadingImage ? 'Uploading...' : 'Choose File'}
                        <input type="file" accept="image/*" hidden onChange={handleImageUpload} />
                      </Button>
                    </Box>
                  )}
                </Paper>
              </Box>
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button
              variant="outlined"
              color="inherit"
              onClick={() => setOpenCategoryDialog(false)}
              disabled={categorySubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={categorySubmitting || uploadingImage}
              startIcon={
                categorySubmitting ? <CircularProgress size={16} color="inherit" /> : null
              }
            >
              {isEditingCategory ? 'Save Changes' : 'Create Category'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* ------------------------------------------------------------------ */}
      {/* DELETE CATEGORY CONFIRMATION DIALOG */}
      {/* ------------------------------------------------------------------ */}
      <Dialog
        open={openDeleteCategoryDialog}
        onClose={() => !categorySubmitting && setOpenDeleteCategoryDialog(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1 }}>
          <Avatar sx={{ bgcolor: 'error.lighter', color: 'error.main', width: 40, height: 40 }}>
            <Iconify icon="solar:trash-bin-trash-bold" width={22} />
          </Avatar>
          <Typography variant="h6" fontWeight={700}>
            Delete Category?
          </Typography>
        </DialogTitle>

        <DialogContent sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Are you sure you want to permanently delete the category{' '}
            <strong>&quot;{deletingCategory?.categoryName}&quot;</strong>?
          </Typography>
          <Alert severity="warning" variant="outlined" sx={{ py: 0.5 }}>
            All linked subcategories under this category may also be affected.
          </Alert>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant="outlined"
            color="inherit"
            onClick={() => setOpenDeleteCategoryDialog(false)}
            disabled={categorySubmitting}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmDeleteCategory}
            disabled={categorySubmitting}
            startIcon={
              categorySubmitting ? <CircularProgress size={16} color="inherit" /> : null
            }
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* ------------------------------------------------------------------ */}
      {/* ADD / EDIT SUBCATEGORY DIALOG */}
      {/* ------------------------------------------------------------------ */}
      <Dialog
        open={openSubCategoryDialog}
        onClose={() => !subCategorySubmitting && setOpenSubCategoryDialog(false)}
        maxWidth="xs"
        fullWidth
      >
        <form onSubmit={handleSubmitSubCategory}>
          <DialogTitle sx={{ pb: 1 }}>
            <Typography variant="h5" component="span" fontWeight={700} display="block">
              {isEditingSubCategory ? 'Edit Subcategory' : 'Create Subcategory'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Parent Category:{' '}
              <strong>{parentCategoryNameForSub || parentCategoryForSub?.categoryName || 'Selected Category'}</strong>
            </Typography>
          </DialogTitle>

          <DialogContent dividers>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
              {/* Parent Category indicator badge */}
              <Paper
                variant="outlined"
                sx={{
                  p: 1.5,
                  borderRadius: 1,
                  bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.06),
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                }}
              >
                <Iconify icon="solar:folder-with-files-bold" color="primary.main" width={22} />
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Parent Category Association
                  </Typography>
                  <Typography variant="subtitle2" fontWeight={600}>
                    {parentCategoryNameForSub || parentCategoryForSub?.categoryName || 'Category'} (ID: #{parentCategoryIdForSub || getStoreCategoryId(parentCategoryForSub)})
                  </Typography>
                </Box>
              </Paper>

              {/* Subcategory Name */}
              <TextField
                label="Subcategory Name"
                required
                fullWidth
                value={subCategoryForm.subCategoryName}
                onChange={(e) => {
                  const name = e.target.value;
                  setSubCategoryForm((prev) => ({
                    ...prev,
                    subCategoryName: name,
                    slug: subSlugManuallyEdited ? prev.slug : generateSlug(name),
                  }));
                }}
                placeholder="e.g. Dairy Milk, Mobile Cases, Organic"
              />

              {/* Slug */}
              <TextField
                label="Subcategory Slug"
                required
                fullWidth
                value={subCategoryForm.slug}
                onChange={(e) => {
                  setSubSlugManuallyEdited(true);
                  setSubCategoryForm((prev) => ({ ...prev, slug: generateSlug(e.target.value) }));
                }}
                helperText="URL-friendly identifier for storefront navigation."
              />

              {/* Display Order */}
              <TextField
                label="Display Order"
                type="number"
                fullWidth
                value={subCategoryForm.displayOrder}
                onChange={(e) =>
                  setSubCategoryForm((prev) => ({
                    ...prev,
                    displayOrder: Math.max(0, parseInt(e.target.value, 10) || 0),
                  }))
                }
                helperText="Sorting order in the subcategory dropdown."
              />

              {/* Active Toggle */}
              <Paper
                variant="outlined"
                sx={{
                  p: 1.5,
                  borderRadius: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  bgcolor: varAlpha(theme.vars.palette.background.neutralChannel, 0.5),
                }}
              >
                <Box>
                  <Typography variant="subtitle2">Active Status</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {subCategoryForm.isActive ? 'Active on store' : 'Hidden / Inactive'}
                  </Typography>
                </Box>
                <Switch
                  checked={subCategoryForm.isActive}
                  onChange={(e) =>
                    setSubCategoryForm((prev) => ({ ...prev, isActive: e.target.checked }))
                  }
                  color="success"
                />
              </Paper>
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button
              variant="outlined"
              color="inherit"
              onClick={() => setOpenSubCategoryDialog(false)}
              disabled={subCategorySubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={subCategorySubmitting}
              startIcon={
                subCategorySubmitting ? <CircularProgress size={16} color="inherit" /> : null
              }
            >
              {isEditingSubCategory ? 'Save Changes' : 'Create Subcategory'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* ------------------------------------------------------------------ */}
      {/* DELETE SUBCATEGORY CONFIRMATION DIALOG */}
      {/* ------------------------------------------------------------------ */}
      <Dialog
        open={openDeleteSubCategoryDialog}
        onClose={() => !subCategorySubmitting && setOpenDeleteSubCategoryDialog(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1 }}>
          <Avatar sx={{ bgcolor: 'error.lighter', color: 'error.main', width: 40, height: 40 }}>
            <Iconify icon="solar:trash-bin-trash-bold" width={22} />
          </Avatar>
          <Typography variant="h6" fontWeight={700}>
            Delete Subcategory?
          </Typography>
        </DialogTitle>

        <DialogContent sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Are you sure you want to permanently delete the subcategory{' '}
            <strong>&quot;{deletingSubCategory?.subCategoryName}&quot;</strong>?
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant="outlined"
            color="inherit"
            onClick={() => setOpenDeleteSubCategoryDialog(false)}
            disabled={subCategorySubmitting}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmDeleteSubCategory}
            disabled={subCategorySubmitting}
            startIcon={
              subCategorySubmitting ? <CircularProgress size={16} color="inherit" /> : null
            }
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* ------------------------------------------------------------------ */}
      {/* DEDICATED SUBCATEGORIES MANAGEMENT DRAWER */}
      {/* ------------------------------------------------------------------ */}
      <Drawer
        anchor="right"
        open={openSubDrawer}
        onClose={() => setOpenSubDrawer(false)}
        PaperProps={{
          sx: {
            width: { xs: '100%', sm: 520, md: 620 },
            p: 3,
            boxSizing: 'border-box',
          },
        }}
      >
        {drawerCategory && (
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            {/* Drawer Header */}
            <Box
              sx={{
                pb: 2.5,
                mb: 2.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: `1px solid ${theme.vars.palette.divider}`,
              }}
            >
              <Box>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Avatar
                    src={getAppImageUrl(drawerCategory.imageUrl)}
                    sx={{ width: 36, height: 36, bgcolor: 'primary.lighter', color: 'primary.main' }}
                  >
                    <Iconify icon="solar:folder-with-files-bold" width={20} />
                  </Avatar>
                  <Box>
                    <Typography variant="h6" fontWeight={700}>
                      {drawerCategory.categoryName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Subcategories Hierarchy (Slug: /{drawerCategory.slug})
                    </Typography>
                  </Box>
                </Stack>
              </Box>

              <IconButton onClick={() => setOpenSubDrawer(false)} size="small">
                <Iconify icon="solar:close-circle-bold" width={22} />
              </IconButton>
            </Box>

            {/* Subcategory List Action Bar */}
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ mb: 2 }}
            >
              <Typography variant="subtitle2" color="text.secondary">
                {(subcategoriesMap[Number(drawerCategory.id ?? drawerCategory.categoryId)] || []).length} Subcategories
              </Typography>

              {canManage && (
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<Iconify icon="mingcute:add-line" />}
                  onClick={() => handleOpenAddSubCategory(drawerCategory)}
                >
                  + Add Subcategory
                </Button>
              )}
            </Stack>

            {/* Subcategories List Table */}
            <Box sx={{ flex: 1, overflow: 'auto' }}>
              <SubcategoriesTable
                subList={subcategoriesMap[getStoreCategoryId(drawerCategory)] || []}
                loading={subcategoriesLoadingMap[getStoreCategoryId(drawerCategory)] || false}
                canManage={canManage}
                onAdd={() => handleOpenAddSubCategory(drawerCategory)}
                onEdit={(sub) => handleOpenEditSubCategory(sub, drawerCategory)}
                onDelete={(sub) => handleOpenDeleteSubCategory(sub, getStoreCategoryId(drawerCategory))}
              />
            </Box>
          </Box>
        )}
      </Drawer>

      {/* ------------------------------------------------------------------ */}
      {/* GLOBAL FEEDBACK NOTIFICATIONS */}
      {/* ------------------------------------------------------------------ */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: '100%', boxShadow: theme.customShadows?.z8 || '0 4px 12px rgba(0,0,0,0.15)' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardContent>
  );
}

// ----------------------------------------------------------------------
// Category Table Row Component with Nested Subcategories Expandable Area
// ----------------------------------------------------------------------

interface CategoryTableRowProps {
  category: StoreCategory;
  catId: number;
  isExpanded: boolean;
  subList: StoreSubCategory[];
  subLoading: boolean;
  canManage: boolean;
  currentStore: Store | null;
  onToggleExpand: () => void;
  onOpenMenu: (e: React.MouseEvent<HTMLElement>) => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddSubCategory: () => void;
  onOpenDrawer: () => void;
  onEditSubCategory: (sub: StoreSubCategory) => void;
  onDeleteSubCategory: (sub: StoreSubCategory) => void;
}

function CategoryTableRow({
  category,
  catId,
  isExpanded,
  subList,
  subLoading,
  canManage,
  currentStore,
  onToggleExpand,
  onOpenMenu,
  onEdit,
  onDelete,
  onAddSubCategory,
  onOpenDrawer,
  onEditSubCategory,
  onDeleteSubCategory,
}: CategoryTableRowProps) {
  const theme = useTheme();

  return (
    <>
      <TableRow
        hover
        selected={isExpanded}
        sx={{
          transition: theme.transitions.create('background-color'),
          ...(isExpanded && {
            bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.04),
          }),
        }}
      >
        {/* Expand/Collapse Toggle Button */}
        <TableCell sx={{ pr: 0 }}>
          <IconButton size="small" onClick={onToggleExpand} color={isExpanded ? 'primary' : 'default'}>
            <Iconify
              icon={isExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
              width={18}
            />
          </IconButton>
        </TableCell>

        {/* Thumbnail Image */}
        <TableCell>
          <Avatar
            src={getAppImageUrl(category.imageUrl)}
            alt={category.categoryName}
            variant="rounded"
            sx={{
              width: 44,
              height: 44,
              bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.1),
              color: 'primary.main',
              border: `1px solid ${theme.vars.palette.divider}`,
            }}
          >
            <Iconify icon="solar:folder-with-files-bold" width={22} />
          </Avatar>
        </TableCell>

        {/* Category Name & Slug */}
        <TableCell>
          <Typography variant="subtitle2" fontWeight={600}>
            {category.categoryName}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Iconify icon="solar:link-linear" width={12} />
            /{category.slug || generateSlug(category.categoryName)}
          </Typography>
        </TableCell>

        {/* Store Association */}
        <TableCell>
          <Label color="default" variant="soft">
            {currentStore?.storeName || `Store #${category.storeId}`}
          </Label>
        </TableCell>

        {/* Display Order */}
        <TableCell align="center">
          <Typography variant="body2" fontWeight={600}>
            {category.displayOrder ?? 0}
          </Typography>
        </TableCell>

        {/* Status */}
        <TableCell align="center">
          <Label color={category.isActive ? 'success' : 'default'} variant="soft">
            {category.isActive ? 'Active' : 'Inactive'}
          </Label>
        </TableCell>

        {/* Subcategories Badge */}
        <TableCell align="center">
          <Tooltip title="Click to view & manage subcategories" arrow>
            <Button
              size="small"
              variant="outlined"
              color={subList.length > 0 ? 'primary' : 'inherit'}
              onClick={onOpenDrawer}
              startIcon={<Iconify icon="solar:diagram-up-bold" width={14} />}
              sx={{
                borderRadius: 1,
                fontSize: '0.75rem',
                py: 0.25,
                px: 1,
                textTransform: 'none',
              }}
            >
              {subList.length > 0 ? `${subList.length} Subcategories` : 'Manage (0)'}
            </Button>
          </Tooltip>
        </TableCell>

        {/* Actions */}
        <TableCell align="right">
          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
            <Tooltip title="Add Subcategory">
              <IconButton size="small" color="primary" onClick={onAddSubCategory}>
                <Iconify icon="solar:add-circle-bold" width={18} />
              </IconButton>
            </Tooltip>

            <Tooltip title="Edit Category">
              <IconButton size="small" onClick={onEdit}>
                <Iconify icon="solar:pen-bold" width={18} />
              </IconButton>
            </Tooltip>

            <Tooltip title="More Actions">
              <IconButton size="small" onClick={onOpenMenu}>
                <Iconify icon="solar:menu-dots-bold" width={18} />
              </IconButton>
            </Tooltip>
          </Stack>
        </TableCell>
      </TableRow>

      {/* ------------------------------------------------------------------ */}
      {/* EXPANDABLE INLINE SUBCATEGORIES TABLE */}
      {/* ------------------------------------------------------------------ */}
      <TableRow>
        <TableCell colSpan={8} sx={{ py: 0, borderBottom: isExpanded ? undefined : 'none' }}>
          <Collapse in={isExpanded} timeout="auto" unmountOnExit>
            <Box
              sx={{
                py: 2.5,
                px: 3,
                my: 1,
                borderRadius: 1.5,
                bgcolor: varAlpha(theme.vars.palette.background.neutralChannel, 0.6),
                border: `1px solid ${varAlpha(theme.vars.palette.dividerChannel || theme.vars.palette.grey['500Channel'], 0.16)}`,
              }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mb: 2 }}
              >
                <Stack direction="row" spacing={1} alignItems="center">
                  <Iconify icon="solar:diagram-up-bold-duotone" width={20} color="primary.main" />
                  <Typography variant="subtitle2" fontWeight={700}>
                    Subcategories of &quot;{category.categoryName}&quot;
                  </Typography>
                  <Label color="info" variant="soft">
                    {subList.length} items
                  </Label>
                </Stack>

                {canManage && (
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<Iconify icon="mingcute:add-line" />}
                    onClick={onAddSubCategory}
                  >
                    + Add Subcategory
                  </Button>
                )}
              </Stack>

              <SubcategoriesTable
                subList={subList}
                loading={subLoading}
                canManage={canManage}
                onAdd={onAddSubCategory}
                onEdit={onEditSubCategory}
                onDelete={onDeleteSubCategory}
              />
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
}

// ----------------------------------------------------------------------
// Nested Subcategories Table Component
// ----------------------------------------------------------------------

interface SubcategoriesTableProps {
  subList: StoreSubCategory[];
  loading: boolean;
  canManage: boolean;
  onAdd: () => void;
  onEdit: (sub: StoreSubCategory) => void;
  onDelete: (sub: StoreSubCategory) => void;
}

function SubcategoriesTable({
  subList,
  loading,
  canManage,
  onAdd,
  onEdit,
  onDelete,
}: SubcategoriesTableProps) {
  const theme = useTheme();

  if (loading) {
    return (
      <Box sx={{ py: 2 }}>
        <Skeleton height={32} sx={{ mb: 1 }} />
        <Skeleton height={32} sx={{ mb: 1 }} />
        <Skeleton height={32} />
      </Box>
    );
  }

  if (subList.length === 0) {
    return (
      <Paper
        variant="outlined"
        sx={{
          py: 4,
          px: 2,
          textAlign: 'center',
          borderRadius: 1,
          bgcolor: theme.vars.palette.background.paper,
        }}
      >
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          No subcategories configured for this category yet.
        </Typography>
        {canManage && (
          <Button
            variant="outlined"
            size="small"
            color="primary"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={onAdd}
          >
            + Add First Subcategory
          </Button>
        )}
      </Paper>
    );
  }

  return (
    <TableContainer
      component={Paper}
      variant="outlined"
      sx={{
        borderRadius: 1,
        bgcolor: theme.vars.palette.background.paper,
      }}
    >
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Subcategory Name</TableCell>
            <TableCell>Slug</TableCell>
            <TableCell align="center">Display Order</TableCell>
            <TableCell align="center">Status</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {subList.map((sub) => {
            const subId = getStoreSubCategoryId(sub);
            return (
              <TableRow key={subId} hover>
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>
                    {sub.subCategoryName}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="caption" color="text.secondary">
                    /{sub.slug || generateSlug(sub.subCategoryName)}
                  </Typography>
                </TableCell>
                <TableCell align="center">
                  <Typography variant="caption" fontWeight={600}>
                    {sub.displayOrder ?? 0}
                  </Typography>
                </TableCell>
                <TableCell align="center">
                  <Label color={sub.isActive ? 'success' : 'default'} variant="soft">
                    {sub.isActive ? 'Active' : 'Inactive'}
                  </Label>
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                    <Tooltip title="Edit Subcategory">
                      <IconButton size="small" onClick={() => onEdit(sub)}>
                        <Iconify icon="solar:pen-bold" width={16} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete Subcategory">
                      <IconButton size="small" color="error" onClick={() => onDelete(sub)}>
                        <Iconify icon="solar:trash-bin-trash-bold" width={16} />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
