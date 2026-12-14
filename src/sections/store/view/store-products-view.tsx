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
import { varAlpha } from 'minimal-shared/utils';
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
import Switch from '@mui/material/Switch';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import MenuItem from '@mui/material/MenuItem';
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
import Autocomplete from '@mui/material/Autocomplete';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import InputAdornment from '@mui/material/InputAdornment';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';

import { RouterLink } from 'src/routes/components';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Stock, stockService } from 'src/services/stockService';
import { type Store, storeService } from 'src/services/store-service';
import { uploadService, getAppImageUrl } from 'src/services/uploadService';
import { type Company, companyService } from 'src/services/company-service';
import {
  type StoreCategory,
  getStoreCategoryId,
  storeCategoryService,
  type StoreSubCategory,
  getStoreSubCategoryId,
} from 'src/services/store-category-service';
import {
  type StoreProduct,
  getStoreProductId,
  storeProductService,
  type StoreProductImage,
  getStoreProductImageId,
  type CreateStoreProductDto,
  type UpdateStoreProductDto,
} from 'src/services/store-product-service';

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

function formatCurrency(amount?: number | null): string {
  if (amount === undefined || amount === null || Number.isNaN(Number(amount))) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

interface ProductFormState {
  stockId: number | null;
  storeCategoryId: number | null;
  storeSubCategoryId: number | null;
  displayTitle: string;
  slug: string;
  onlineDescription: string;
  onlinePrice: string;
  compareAtPrice: string;
  isPublished: boolean;
  isFeatured: boolean;
  imageUrl: string;
}

const INITIAL_PRODUCT_FORM: ProductFormState = {
  stockId: null,
  storeCategoryId: null,
  storeSubCategoryId: null,
  displayTitle: '',
  slug: '',
  onlineDescription: '',
  onlinePrice: '',
  compareAtPrice: '',
  isPublished: true,
  isFeatured: false,
  imageUrl: '',
};

// ----------------------------------------------------------------------

export function StoreProductsView() {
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

  // Store categories & subcategories cache
  const [storeCategories, setStoreCategories] = useState<StoreCategory[]>([]);
  const [formSubcategories, setFormSubcategories] = useState<StoreSubCategory[]>([]);
  const [subcategoriesLoading, setSubcategoriesLoading] = useState(false);

  // Stocks list for company
  const [stocksList, setStocksList] = useState<Stock[]>([]);
  const [stocksLoading, setStocksLoading] = useState(false);

  // Products data
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(false);

  // Filter & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [publishedFilter, setPublishedFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [featuredFilter, setFeaturedFilter] = useState<'all' | 'featured' | 'standard'>('all');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Action Menu
  const [actionMenuAnchor, setActionMenuAnchor] = useState<null | HTMLElement>(null);
  const [menuTargetProduct, setMenuTargetProduct] = useState<StoreProduct | null>(null);

  // Product Dialog (Add / Edit)
  const [openProductDialog, setOpenProductDialog] = useState(false);
  const [isEditingProduct, setIsEditingProduct] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [productForm, setProductForm] = useState<ProductFormState>(INITIAL_PRODUCT_FORM);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [submittingProduct, setSubmittingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Delete Dialog
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState<StoreProduct | null>(null);

  // Image Management Modal
  const [openImageModal, setOpenImageModal] = useState(false);
  const [imageModalProduct, setImageModalProduct] = useState<StoreProduct | null>(null);
  const [imageModalList, setImageModalList] = useState<StoreProductImage[]>([]);
  const [imageUploading, setImageUploading] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [addingImageUrl, setAddingImageUrl] = useState(false);

  // Notification Snackbar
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
        setProducts([]);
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

  // 3. Fetch Stocks for active company
  const loadStocks = useCallback(async () => {
    if (!activeCompanyId || String(activeCompanyId) === '0') {
      setStocksList([]);
      return;
    }
    try {
      setStocksLoading(true);
      const data = await stockService.getStocks(activeCompanyId);
      setStocksList(data);
    } catch (err: any) {
      console.error('Error loading stocks:', err);
      setStocksList([]);
    } finally {
      setStocksLoading(false);
    }
  }, [activeCompanyId]);

  useEffect(() => {
    loadStocks();
  }, [loadStocks]);

  // 4. Fetch Categories for selected store
  const loadCategories = useCallback(async () => {
    if (!selectedStoreId || String(selectedStoreId) === '0') {
      setStoreCategories([]);
      return;
    }
    try {
      const data = await storeCategoryService.getCategoriesByStore(selectedStoreId);
      setStoreCategories(data);
    } catch (err: any) {
      console.error('Error loading categories:', err);
      setStoreCategories([]);
    }
  }, [selectedStoreId]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // 5. Fetch Products for selected store
  const loadProducts = useCallback(async () => {
    if (!selectedStoreId || String(selectedStoreId) === '0') {
      setProducts([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await storeProductService.getProductsByStore(selectedStoreId);
      setProducts(data);
    } catch (err: any) {
      console.error('Error loading store products:', err);
      showSnackbar(err?.response?.data?.message || err?.message || 'Failed to fetch products for this store.', 'error');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [selectedStoreId, showSnackbar]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Load Subcategories when Category changes in form
  const handleCategoryFormChange = useCallback(async (catId: number | null) => {
    setProductForm((prev) => ({
      ...prev,
      storeCategoryId: catId,
      storeSubCategoryId: null,
    }));
    if (!catId) {
      setFormSubcategories([]);
      return;
    }
    try {
      setSubcategoriesLoading(true);
      const subs = await storeCategoryService.getSubcategories(catId);
      setFormSubcategories(subs);
    } catch (err: any) {
      console.error('Error loading subcategories:', err);
      setFormSubcategories([]);
    } finally {
      setSubcategoriesLoading(false);
    }
  }, []);

  // Selected Store Object
  const currentStore = useMemo(
    () => storesList.find((s) => String(s.id ?? s.storeId) === String(selectedStoreId)) || null,
    [storesList, selectedStoreId]
  );

  // Metrics calculation
  const metrics = useMemo(() => {
    const totalProducts = products.length;
    const publishedCount = products.filter((p) => p.isPublished).length;
    const featuredCount = products.filter((p) => p.isFeatured).length;
    const totalCatalogValue = products.reduce((sum, p) => sum + (Number(p.onlinePrice) || 0), 0);
    return {
      totalProducts,
      publishedCount,
      featuredCount,
      totalCatalogValue,
    };
  }, [products]);

  // Filtered Products
  const filteredProducts = useMemo(
    () =>
      products.filter((prod) => {
        const titleMatch = prod.displayTitle?.toLowerCase() || '';
        const slugMatch = prod.slug?.toLowerCase() || '';
        const stockNameMatch = prod.stock?.productName?.toLowerCase() || '';
        const stockBarcodeMatch = prod.stock?.productId?.toLowerCase() || '';
        const q = searchQuery.toLowerCase();

        const matchSearch =
          !q ||
          titleMatch.includes(q) ||
          slugMatch.includes(q) ||
          stockNameMatch.includes(q) ||
          stockBarcodeMatch.includes(q);

        const matchCategory =
          categoryFilter === 'all' ||
          String(prod.storeCategoryId) === categoryFilter ||
          String(prod.storeCategory?.id ?? prod.storeCategory?.categoryId ?? prod.storeCategory?.storeCategoryId) === categoryFilter;

        const matchPublished =
          publishedFilter === 'all' ||
          (publishedFilter === 'published' && prod.isPublished) ||
          (publishedFilter === 'draft' && !prod.isPublished);

        const matchFeatured =
          featuredFilter === 'all' ||
          (featuredFilter === 'featured' && prod.isFeatured) ||
          (featuredFilter === 'standard' && !prod.isFeatured);

        return matchSearch && matchCategory && matchPublished && matchFeatured;
      }),
    [products, searchQuery, categoryFilter, publishedFilter, featuredFilter]
  );

  const paginatedProducts = useMemo(
    () => filteredProducts.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filteredProducts, page, rowsPerPage]
  );

  // ----------------------------------------------------------------------
  // Product CRUD Handlers
  // ----------------------------------------------------------------------

  const handleOpenAddProduct = () => {
    if (!selectedStoreId) {
      showSnackbar('Please select or create an active Store first.', 'warning');
      return;
    }
    setIsEditingProduct(false);
    setEditingProductId(null);
    setProductForm(INITIAL_PRODUCT_FORM);
    setFormSubcategories([]);
    setSlugManuallyEdited(false);
    setOpenProductDialog(true);
  };

  const handleOpenEditProduct = async (prod: StoreProduct) => {
    const prodId = getStoreProductId(prod);
    setIsEditingProduct(true);
    setEditingProductId(prodId);

    const catId = prod.storeCategoryId ? Number(prod.storeCategoryId) : null;
    const subId = prod.storeSubCategoryId ? Number(prod.storeSubCategoryId) : null;

    setProductForm({
      stockId: prod.stockId ? Number(prod.stockId) : null,
      storeCategoryId: catId,
      storeSubCategoryId: subId,
      displayTitle: prod.displayTitle || '',
      slug: prod.slug || generateSlug(prod.displayTitle || ''),
      onlineDescription: prod.onlineDescription || '',
      onlinePrice: prod.onlinePrice !== null && prod.onlinePrice !== undefined ? String(prod.onlinePrice) : '',
      compareAtPrice: prod.compareAtPrice !== null && prod.compareAtPrice !== undefined ? String(prod.compareAtPrice) : '',
      isPublished: prod.isPublished ?? true,
      isFeatured: prod.isFeatured ?? false,
      imageUrl: prod.images?.[0]?.imageUrl || '',
    });

    if (catId) {
      try {
        setSubcategoriesLoading(true);
        const subs = await storeCategoryService.getSubcategories(catId);
        setFormSubcategories(subs);
      } catch {
        setFormSubcategories([]);
      } finally {
        setSubcategoriesLoading(false);
      }
    } else {
      setFormSubcategories([]);
    }

    setSlugManuallyEdited(true);
    setOpenProductDialog(true);
    handleCloseActionMenu();
  };

  const handleSelectStock = (selectedStock: Stock | null) => {
    if (!selectedStock) {
      setProductForm((prev) => ({
        ...prev,
        stockId: null,
      }));
      return;
    }

    const title = selectedStock.productName || '';
    const suggestedSlug = generateSlug(title);
    const retailPrice = selectedStock.retailPrice ? String(selectedStock.retailPrice) : '';
    const desc = selectedStock.description || '';
    const img = selectedStock.imageUrl || '';

    setProductForm((prev) => ({
      ...prev,
      stockId: Number(selectedStock.id),
      displayTitle: prev.displayTitle ? prev.displayTitle : title,
      slug: slugManuallyEdited && prev.slug ? prev.slug : suggestedSlug,
      onlinePrice: prev.onlinePrice ? prev.onlinePrice : retailPrice,
      onlineDescription: prev.onlineDescription ? prev.onlineDescription : desc,
      imageUrl: prev.imageUrl ? prev.imageUrl : img,
    }));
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
      const url = await uploadService.uploadImage(file, 'products', activeCompanyId);
      setProductForm((prev) => ({ ...prev, imageUrl: url }));
      showSnackbar('Product image uploaded successfully!', 'success');
    } catch (err: any) {
      console.error('Image upload failed:', err);
      showSnackbar(err?.response?.data?.message || 'Failed to upload image.', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isEditingProduct && (!productForm.stockId || productForm.stockId <= 0)) {
      showSnackbar('Please select an associated stock item.', 'error');
      return;
    }

    if (!productForm.displayTitle.trim()) {
      showSnackbar('Display Title is required.', 'error');
      return;
    }

    if (!selectedStoreId) {
      showSnackbar('Active storeId is required.', 'error');
      return;
    }

    const finalSlug = productForm.slug.trim() || generateSlug(productForm.displayTitle);
    const parsedOnlinePrice = productForm.onlinePrice.trim() !== '' ? Number(productForm.onlinePrice) : null;
    const parsedComparePrice = productForm.compareAtPrice.trim() !== '' ? Number(productForm.compareAtPrice) : null;

    if (parsedOnlinePrice !== null && (Number.isNaN(parsedOnlinePrice) || parsedOnlinePrice < 0)) {
      showSnackbar('Please enter a valid numeric Online Price.', 'error');
      return;
    }

    if (parsedComparePrice !== null && (Number.isNaN(parsedComparePrice) || parsedComparePrice < 0)) {
      showSnackbar('Please enter a valid numeric Compare-at Price.', 'error');
      return;
    }

    setSubmittingProduct(true);
    try {
      if (isEditingProduct && editingProductId) {
        const dto: UpdateStoreProductDto = {
          storeCategoryId: productForm.storeCategoryId ? Number(productForm.storeCategoryId) : null,
          storeSubCategoryId: productForm.storeSubCategoryId ? Number(productForm.storeSubCategoryId) : null,
          displayTitle: productForm.displayTitle.trim(),
          slug: finalSlug,
          onlineDescription: productForm.onlineDescription.trim() || null,
          onlinePrice: parsedOnlinePrice,
          compareAtPrice: parsedComparePrice,
          isPublished: productForm.isPublished,
          isFeatured: productForm.isFeatured,
        };
        await storeProductService.updateProduct(editingProductId, dto);
        showSnackbar('Product updated successfully!', 'success');
      } else {
        const imagesList = productForm.imageUrl.trim()
          ? [
              {
                imageUrl: productForm.imageUrl.trim(),
                displayOrder: 0,
                isPrimary: true,
              },
            ]
          : [];

        const dto: CreateStoreProductDto = {
          storeId: Number(selectedStoreId),
          stockId: Number(productForm.stockId),
          storeCategoryId: productForm.storeCategoryId ? Number(productForm.storeCategoryId) : null,
          storeSubCategoryId: productForm.storeSubCategoryId ? Number(productForm.storeSubCategoryId) : null,
          displayTitle: productForm.displayTitle.trim(),
          slug: finalSlug,
          onlineDescription: productForm.onlineDescription.trim() || null,
          onlinePrice: parsedOnlinePrice,
          compareAtPrice: parsedComparePrice,
          isPublished: productForm.isPublished,
          isFeatured: productForm.isFeatured,
          images: imagesList,
        };
        await storeProductService.createProduct(dto);
        showSnackbar('Product created successfully!', 'success');
      }

      setOpenProductDialog(false);
      setProductForm(INITIAL_PRODUCT_FORM);
      await loadProducts();
    } catch (err: any) {
      console.error('Product submit error:', err);
      const data = err?.response?.data;
      let errMsg = data?.message || data?.title || err?.message || 'Failed to save product.';
      if (data?.errors && typeof data.errors === 'object') {
        const flat = Object.values(data.errors).flat().filter(Boolean);
        if (flat.length > 0) errMsg = flat.join(' ');
      }
      showSnackbar(errMsg, 'error');
    } finally {
      setSubmittingProduct(false);
    }
  };

  const handleOpenDeleteProduct = (prod: StoreProduct) => {
    setDeletingProduct(prod);
    setOpenDeleteDialog(true);
    handleCloseActionMenu();
  };

  const handleConfirmDeleteProduct = async () => {
    if (!deletingProduct) return;
    const prodId = getStoreProductId(deletingProduct);

    setSubmittingProduct(true);
    try {
      await storeProductService.deleteProduct(prodId);
      showSnackbar(`Product "${deletingProduct.displayTitle}" deleted successfully!`, 'success');
      setOpenDeleteDialog(false);
      setDeletingProduct(null);
      await loadProducts();
    } catch (err: any) {
      console.error('Error deleting product:', err);
      showSnackbar(err?.response?.data?.message || err?.message || 'Failed to delete product.', 'error');
    } finally {
      setSubmittingProduct(false);
    }
  };

  // Quick Toggle Publish
  const handleTogglePublish = async (prod: StoreProduct) => {
    const prodId = getStoreProductId(prod);
    try {
      await storeProductService.togglePublish(prodId);
      setProducts((prev) =>
        prev.map((p) => (getStoreProductId(p) === prodId ? { ...p, isPublished: !p.isPublished } : p))
      );
      showSnackbar(`Product ${prod.isPublished ? 'unpublished' : 'published'} successfully!`, 'success');
    } catch (err: any) {
      console.error('Error toggling publish:', err);
      showSnackbar(err?.response?.data?.message || 'Failed to toggle published status.', 'error');
    }
  };

  // Quick Toggle Featured
  const handleToggleFeatured = async (prod: StoreProduct) => {
    const prodId = getStoreProductId(prod);
    try {
      await storeProductService.toggleFeatured(prodId);
      setProducts((prev) =>
        prev.map((p) => (getStoreProductId(p) === prodId ? { ...p, isFeatured: !p.isFeatured } : p))
      );
      showSnackbar(`Product ${prod.isFeatured ? 'removed from featured' : 'marked as featured'}!`, 'success');
    } catch (err: any) {
      console.error('Error toggling featured:', err);
      showSnackbar(err?.response?.data?.message || 'Failed to toggle featured status.', 'error');
    }
  };

  // ----------------------------------------------------------------------
  // Image Management Modal Handlers
  // ----------------------------------------------------------------------

  const handleOpenImageModal = async (prod: StoreProduct) => {
    const prodId = getStoreProductId(prod);
    setImageModalProduct(prod);
    setOpenImageModal(true);
    setNewImageUrl('');
    handleCloseActionMenu();

    try {
      const details = await storeProductService.getProductDetails(prodId);
      if (details?.images) {
        setImageModalList(details.images);
      } else {
        setImageModalList(prod.images || []);
      }
    } catch {
      setImageModalList(prod.images || []);
    }
  };

  const handleUploadModalImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !imageModalProduct) return;
    const prodId = getStoreProductId(imageModalProduct);

    if (!file.type.startsWith('image/')) {
      showSnackbar('Please upload a valid image file (PNG, JPG, WEBP).', 'error');
      return;
    }

    try {
      setImageUploading(true);
      const isFirst = imageModalList.length === 0;
      const uploaded = await storeProductService.uploadProductImage(prodId, file, isFirst);
      setImageModalList((prev) => [...prev, uploaded]);
      showSnackbar('Image uploaded successfully!', 'success');
      await loadProducts();
    } catch (err: any) {
      console.error('Image upload failed:', err);
      showSnackbar(err?.response?.data?.message || 'Failed to upload product image.', 'error');
    } finally {
      setImageUploading(false);
    }
  };

  const handleAddImageUrl = async () => {
    if (!newImageUrl.trim() || !imageModalProduct) return;
    const prodId = getStoreProductId(imageModalProduct);

    try {
      setAddingImageUrl(true);
      const isFirst = imageModalList.length === 0;
      const added = await storeProductService.addProductImage(prodId, {
        imageUrl: newImageUrl.trim(),
        displayOrder: imageModalList.length,
        isPrimary: isFirst,
      });
      setImageModalList((prev) => [...prev, added]);
      setNewImageUrl('');
      showSnackbar('Image URL added successfully!', 'success');
      await loadProducts();
    } catch (err: any) {
      console.error('Add image URL failed:', err);
      showSnackbar(err?.response?.data?.message || 'Failed to add image URL.', 'error');
    } finally {
      setAddingImageUrl(false);
    }
  };

  const handleDeleteImage = async (imageId: number) => {
    if (!imageModalProduct) return;
    const prodId = getStoreProductId(imageModalProduct);

    try {
      await storeProductService.deleteProductImage(prodId, imageId);
      setImageModalList((prev) => prev.filter((img) => getStoreProductImageId(img) !== imageId));
      showSnackbar('Image removed successfully!', 'success');
      await loadProducts();
    } catch (err: any) {
      console.error('Delete image failed:', err);
      showSnackbar(err?.response?.data?.message || 'Failed to delete image.', 'error');
    }
  };

  const handleSetPrimaryImage = async (targetImg: StoreProductImage) => {
    if (!imageModalProduct) return;
    const prodId = getStoreProductId(imageModalProduct);
    const targetImgId = getStoreProductImageId(targetImg);

    try {
      const reorderList = imageModalList.map((img, idx) => ({
        imageId: getStoreProductImageId(img),
        displayOrder: idx,
        isPrimary: getStoreProductImageId(img) === targetImgId,
      }));
      await storeProductService.reorderProductImages(prodId, reorderList);
      setImageModalList((prev) =>
        prev.map((img) => ({
          ...img,
          isPrimary: getStoreProductImageId(img) === targetImgId,
        }))
      );
      showSnackbar('Primary image updated!', 'success');
      await loadProducts();
    } catch (err: any) {
      console.error('Set primary failed:', err);
      showSnackbar(err?.response?.data?.message || 'Failed to set primary image.', 'error');
    }
  };

  // Action Menu Handlers
  const handleOpenActionMenu = (event: React.MouseEvent<HTMLElement>, prod: StoreProduct) => {
    setActionMenuAnchor(event.currentTarget);
    setMenuTargetProduct(prod);
  };

  const handleCloseActionMenu = () => {
    setActionMenuAnchor(null);
    setMenuTargetProduct(null);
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
              Store Products
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Dashboard &gt; Store &gt; Store Products &amp; Catalog Management
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<Iconify icon="solar:refresh-bold" />}
              onClick={() => {
                loadStores();
                loadStocks();
                loadCategories();
                loadProducts();
              }}
              disabled={loading || storesLoading}
            >
              Refresh
            </Button>

            {canManage && (
              <Button
                variant="contained"
                startIcon={<Iconify icon="mingcute:add-line" />}
                onClick={handleOpenAddProduct}
                disabled={!selectedStoreId || loading || storesLoading}
              >
                Add Product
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
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            sx={{
              p: 2.5,
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              borderRadius: 2,
              border: `1px solid ${theme.vars.palette.divider}`,
              bgcolor: 'background.paper',
            }}
          >
            <Avatar
              variant="rounded"
              sx={{
                width: 48,
                height: 48,
                bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.12),
                color: 'primary.main',
              }}
            >
              <Iconify icon="solar:box-minimalistic-bold-duotone" width={28} />
            </Avatar>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Total Catalog Products
              </Typography>
              <Typography variant="h5" fontWeight={700}>
                {loading ? <Skeleton width={40} /> : metrics.totalProducts}
              </Typography>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            sx={{
              p: 2.5,
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              borderRadius: 2,
              border: `1px solid ${theme.vars.palette.divider}`,
              bgcolor: 'background.paper',
            }}
          >
            <Avatar
              variant="rounded"
              sx={{
                width: 48,
                height: 48,
                bgcolor: varAlpha(theme.vars.palette.success.mainChannel, 0.12),
                color: 'success.main',
              }}
            >
              <Iconify icon="solar:check-circle-bold-duotone" width={28} />
            </Avatar>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Published Online
              </Typography>
              <Typography variant="h5" fontWeight={700} color="success.main">
                {loading ? <Skeleton width={40} /> : metrics.publishedCount}
              </Typography>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            sx={{
              p: 2.5,
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              borderRadius: 2,
              border: `1px solid ${theme.vars.palette.divider}`,
              bgcolor: 'background.paper',
            }}
          >
            <Avatar
              variant="rounded"
              sx={{
                width: 48,
                height: 48,
                bgcolor: varAlpha(theme.vars.palette.warning.mainChannel, 0.12),
                color: 'warning.main',
              }}
            >
              <Iconify icon="solar:star-bold-duotone" width={28} />
            </Avatar>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Featured Showcase
              </Typography>
              <Typography variant="h5" fontWeight={700} color="warning.main">
                {loading ? <Skeleton width={40} /> : metrics.featuredCount}
              </Typography>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            sx={{
              p: 2.5,
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              borderRadius: 2,
              border: `1px solid ${theme.vars.palette.divider}`,
              bgcolor: 'background.paper',
            }}
          >
            <Avatar
              variant="rounded"
              sx={{
                width: 48,
                height: 48,
                bgcolor: varAlpha(theme.vars.palette.info.mainChannel, 0.12),
                color: 'info.main',
              }}
            >
              <Iconify icon="solar:tag-price-bold-duotone" width={28} />
            </Avatar>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Catalog Price Value
              </Typography>
              <Typography variant="h6" fontWeight={700}>
                {loading ? <Skeleton width={80} /> : formatCurrency(metrics.totalCatalogValue)}
              </Typography>
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* ------------------------------------------------------------------ */}
      {/* FILTER & SEARCH BAR */}
      {/* ------------------------------------------------------------------ */}
      <Card sx={{ mb: 3, p: 2, borderRadius: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search products by title, slug, or barcode..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(0);
              }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
                    </InputAdornment>
                  ),
                  endAdornment: searchQuery ? (
                    <InputAdornment position="end">
                      <IconButton size="small" onClick={() => setSearchQuery('')}>
                        <Iconify icon="eva:close-fill" />
                      </IconButton>
                    </InputAdornment>
                  ) : null,
                },
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 4, md: 3 }}>
            <SearchableAutocomplete
              fullWidth
              size="small"
              label="Filter Category"
              options={[
                { id: 'all', name: 'All Categories' },
                ...storeCategories.map((cat) => {
                  const cid = getStoreCategoryId(cat);
                  return { id: String(cid), name: `${cat.categoryName} (#${cid})` };
                }),
              ]}
              value={categoryFilter}
              getOptionLabel={(o) => o.name}
              getOptionValue={(o) => o.id}
              onChange={(val) => {
                setCategoryFilter(String(val || 'all'));
                setPage(0);
              }}
              disableClearable
            />
          </Grid>

          <Grid size={{ xs: 6, sm: 4, md: 2.5 }}>
            <SearchableAutocomplete
              fullWidth
              size="small"
              label="Publish Status"
              options={[
                { value: 'all', label: 'All Statuses' },
                { value: 'published', label: 'Published Online' },
                { value: 'draft', label: 'Draft / Offline' },
              ]}
              value={publishedFilter}
              getOptionLabel={(o) => o.label}
              getOptionValue={(o) => o.value}
              onChange={(val) => {
                setPublishedFilter((val as any) || 'all');
                setPage(0);
              }}
              disableClearable
            />
          </Grid>

          <Grid size={{ xs: 6, sm: 4, md: 2.5 }}>
            <SearchableAutocomplete
              fullWidth
              size="small"
              label="Featured"
              options={[
                { value: 'all', label: 'All Products' },
                { value: 'featured', label: 'Featured Only' },
                { value: 'standard', label: 'Standard Only' },
              ]}
              value={featuredFilter}
              getOptionLabel={(o) => o.label}
              getOptionValue={(o) => o.value}
              onChange={(val) => {
                setFeaturedFilter((val as any) || 'all');
                setPage(0);
              }}
              disableClearable
            />
          </Grid>
        </Grid>
      </Card>

      {/* ------------------------------------------------------------------ */}
      {/* PRODUCTS TABLE */}
      {/* ------------------------------------------------------------------ */}
      <Card sx={{ borderRadius: 2, border: `1px solid ${theme.vars.palette.divider}` }}>
        <TableContainer sx={{ position: 'relative', minHeight: 280 }}>
          <Scrollbar>
            <Table size="medium">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ minWidth: 280 }}>Product &amp; Title</TableCell>
                  <TableCell sx={{ minWidth: 160 }}>Category / Subcategory</TableCell>
                  <TableCell sx={{ minWidth: 150 }}>Stock Reference</TableCell>
                  <TableCell sx={{ minWidth: 140 }}>Online Price</TableCell>
                  <TableCell sx={{ minWidth: 120 }}>Compare At</TableCell>
                  <TableCell sx={{ minWidth: 110 }} align="center">
                    Published
                  </TableCell>
                  <TableCell sx={{ minWidth: 110 }} align="center">
                    Featured
                  </TableCell>
                  <TableCell sx={{ minWidth: 100 }} align="right">
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Stack direction="row" spacing={2} alignItems="center">
                          <Skeleton variant="rounded" width={48} height={48} />
                          <Box sx={{ width: 180 }}>
                            <Skeleton width="100%" height={20} />
                            <Skeleton width="60%" height={16} />
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Skeleton width={100} />
                      </TableCell>
                      <TableCell>
                        <Skeleton width={90} />
                      </TableCell>
                      <TableCell>
                        <Skeleton width={70} />
                      </TableCell>
                      <TableCell>
                        <Skeleton width={70} />
                      </TableCell>
                      <TableCell align="center">
                        <Skeleton variant="circular" width={28} height={28} sx={{ mx: 'auto' }} />
                      </TableCell>
                      <TableCell align="center">
                        <Skeleton variant="circular" width={28} height={28} sx={{ mx: 'auto' }} />
                      </TableCell>
                      <TableCell align="right">
                        <Skeleton variant="circular" width={28} height={28} sx={{ ml: 'auto' }} />
                      </TableCell>
                    </TableRow>
                  ))
                ) : paginatedProducts.length > 0 ? (
                  paginatedProducts.map((product) => {
                    const prodId = getStoreProductId(product);
                    const primaryImage =
                      product.images?.find((img) => img.isPrimary)?.imageUrl ||
                      product.images?.[0]?.imageUrl ||
                      product.stock?.imageUrl;

                    const catName = product.storeCategory?.categoryName || (
                      storeCategories.find(
                        (c) => getStoreCategoryId(c) === Number(product.storeCategoryId)
                      )?.categoryName
                    );

                    const subName = product.storeSubCategory?.subCategoryName;

                    const hasDiscount =
                      product.compareAtPrice &&
                      product.onlinePrice &&
                      Number(product.compareAtPrice) > Number(product.onlinePrice);

                    return (
                      <TableRow hover key={prodId}>
                        {/* Product Title & Thumbnail */}
                        <TableCell>
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            <Avatar
                              src={primaryImage ? getAppImageUrl(primaryImage) : undefined}
                              alt={product.displayTitle}
                              variant="rounded"
                              sx={{
                                width: 48,
                                height: 48,
                                bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.08),
                                color: 'primary.main',
                                border: `1px solid ${theme.vars.palette.divider}`,
                              }}
                            >
                              <Iconify icon="solar:box-minimalistic-bold-duotone" width={24} />
                            </Avatar>

                            <Box sx={{ minWidth: 0 }}>
                              <Typography variant="subtitle2" fontWeight={600} noWrap>
                                {product.displayTitle}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                                slug: <code>/{product.slug}</code>
                              </Typography>
                            </Box>
                          </Stack>
                        </TableCell>

                        {/* Category & Subcategory */}
                        <TableCell>
                          <Stack spacing={0.5} alignItems="flex-start">
                            {catName ? (
                              <Label color="primary" variant="soft">
                                {catName}
                              </Label>
                            ) : (
                              <Typography variant="caption" color="text.disabled">
                                Uncategorized
                              </Typography>
                            )}
                            {subName && (
                              <Label color="default" variant="outlined">
                                {subName}
                              </Label>
                            )}
                          </Stack>
                        </TableCell>

                        {/* Stock Link & Code */}
                        <TableCell>
                          {product.stock ? (
                            <Box>
                              <Typography variant="body2" fontWeight={500} noWrap>
                                {product.stock.productName}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                ID: #{product.stockId} {product.stock.productId ? `• ${product.stock.productId}` : ''}
                              </Typography>
                            </Box>
                          ) : (
                            <Typography variant="body2" color="text.secondary">
                              Stock ID: #{product.stockId}
                            </Typography>
                          )}
                        </TableCell>

                        {/* Online Price */}
                        <TableCell>
                          <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                            {formatCurrency(product.onlinePrice)}
                          </Typography>
                        </TableCell>

                        {/* Compare At Price */}
                        <TableCell>
                          {product.compareAtPrice ? (
                            <Stack spacing={0.5}>
                              <Typography
                                variant="body2"
                                sx={{
                                  textDecoration: 'line-through',
                                  color: 'text.secondary',
                                }}
                              >
                                {formatCurrency(product.compareAtPrice)}
                              </Typography>
                              {hasDiscount && (
                                <Label color="error" variant="soft">
                                  Sale
                                </Label>
                              )}
                            </Stack>
                          ) : (
                            <Typography variant="body2" color="text.disabled">
                              —
                            </Typography>
                          )}
                        </TableCell>

                        {/* Published Toggle */}
                        <TableCell align="center">
                          <Tooltip title={product.isPublished ? 'Published online. Click to unpublish.' : 'Draft. Click to publish.'}>
                            <Switch
                              size="small"
                              checked={Boolean(product.isPublished)}
                              onChange={() => handleTogglePublish(product)}
                              color="success"
                              disabled={!canManage}
                            />
                          </Tooltip>
                        </TableCell>

                        {/* Featured Toggle */}
                        <TableCell align="center">
                          <Tooltip title={product.isFeatured ? 'Featured item. Click to unfeature.' : 'Click to feature on store home.'}>
                            <IconButton
                              size="small"
                              onClick={() => handleToggleFeatured(product)}
                              disabled={!canManage}
                              sx={{
                                color: product.isFeatured ? 'warning.main' : 'text.disabled',
                              }}
                            >
                              <Iconify
                                icon={product.isFeatured ? 'solar:star-bold' : 'solar:star-outline'}
                                width={22}
                              />
                            </IconButton>
                          </Tooltip>
                        </TableCell>

                        {/* Actions */}
                        <TableCell align="right">
                          <IconButton size="small" onClick={(e) => handleOpenActionMenu(e, product)}>
                            <Iconify icon="eva:more-vertical-fill" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <Box sx={{ maxWidth: 360, mx: 'auto', textAlign: 'center' }}>
                        <Avatar
                          sx={{
                            width: 64,
                            height: 64,
                            mx: 'auto',
                            mb: 2,
                            bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.08),
                            color: 'primary.main',
                          }}
                        >
                          <Iconify icon="solar:box-minimalistic-bold-duotone" width={32} />
                        </Avatar>
                        <Typography variant="h6" fontWeight={600}>
                          No Store Products Found
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
                          {searchQuery || categoryFilter !== 'all' || publishedFilter !== 'all' || featuredFilter !== 'all'
                            ? 'No products match your search or filter criteria.'
                            : 'Start by adding products from your warehouse stocks into this store catalog.'}
                        </Typography>
                        {canManage && (
                          <Button
                            variant="contained"
                            startIcon={<Iconify icon="mingcute:add-line" />}
                            onClick={handleOpenAddProduct}
                            disabled={!selectedStoreId}
                          >
                            Add First Product
                          </Button>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Scrollbar>
        </TableContainer>

        <TablePagination
          component="div"
          count={filteredProducts.length}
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
      {/* ACTION MENU */}
      {/* ------------------------------------------------------------------ */}
      <Menu
        anchorEl={actionMenuAnchor}
        open={Boolean(actionMenuAnchor)}
        onClose={handleCloseActionMenu}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <MenuItem
          onClick={() => {
            if (menuTargetProduct) handleOpenEditProduct(menuTargetProduct);
          }}
        >
          <Iconify icon="solar:pen-bold" sx={{ mr: 1.5 }} />
          Edit Product
        </MenuItem>

        <MenuItem
          onClick={() => {
            if (menuTargetProduct) handleOpenImageModal(menuTargetProduct);
          }}
        >
          <Iconify icon="solar:gallery-bold" sx={{ mr: 1.5 }} />
          Manage Images
        </MenuItem>

        <MenuItem
          onClick={() => {
            if (menuTargetProduct) {
              handleTogglePublish(menuTargetProduct);
              handleCloseActionMenu();
            }
          }}
        >
          <Iconify
            icon={menuTargetProduct?.isPublished ? 'solar:eye-closed-bold' : 'solar:eye-bold'}
            sx={{ mr: 1.5 }}
          />
          {menuTargetProduct?.isPublished ? 'Unpublish' : 'Publish'}
        </MenuItem>

        <MenuItem
          onClick={() => {
            if (menuTargetProduct) {
              handleToggleFeatured(menuTargetProduct);
              handleCloseActionMenu();
            }
          }}
        >
          <Iconify
            icon={menuTargetProduct?.isFeatured ? 'solar:star-outline' : 'solar:star-bold'}
            sx={{ mr: 1.5, color: menuTargetProduct?.isFeatured ? 'text.secondary' : 'warning.main' }}
          />
          {menuTargetProduct?.isFeatured ? 'Remove Featured' : 'Mark as Featured'}
        </MenuItem>

        <MenuItem
          onClick={() => {
            if (menuTargetProduct) handleOpenDeleteProduct(menuTargetProduct);
          }}
          sx={{ color: 'error.main' }}
        >
          <Iconify icon="solar:trash-bin-trash-bold" sx={{ mr: 1.5 }} />
          Delete Product
        </MenuItem>
      </Menu>

      {/* ------------------------------------------------------------------ */}
      {/* CREATE / EDIT PRODUCT DIALOG */}
      {/* ------------------------------------------------------------------ */}
      <Dialog
        open={openProductDialog}
        onClose={() => !submittingProduct && setOpenProductDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <form onSubmit={handleSubmitProduct}>
          <DialogTitle sx={{ pb: 1 }}>
            <Typography variant="h6" component="span" fontWeight={700} display="block">
              {isEditingProduct ? 'Edit Store Product' : 'Add Store Product'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Configure product details, categorization, online pricing, and presentation for your store.
            </Typography>
          </DialogTitle>

          <DialogContent dividers sx={{ pt: 2.5 }}>
            <Grid container spacing={2.5}>
              {/* Linked Stock Item */}
              <Grid size={{ xs: 12 }}>
                {!isEditingProduct ? (
                  <Autocomplete
                    options={stocksList}
                    loading={stocksLoading}
                    getOptionLabel={(option) =>
                      `${option.productName} (Code: ${option.productId || option.id}, Qty: ${option.quantity}, ₹${option.retailPrice})`
                    }
                    value={stocksList.find((s) => Number(s.id) === Number(productForm.stockId)) || null}
                    onChange={(_, newValue) => handleSelectStock(newValue)}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Select Stock / Inventory Item *"
                        placeholder="Type to search stock item..."
                        helperText="Selecting an item auto-fills title, retail price, description and slug."
                      />
                    )}
                  />
                ) : (
                  <Alert severity="info" variant="outlined" sx={{ py: 0.5 }}>
                    <Typography variant="body2">
                      Linked Stock Item: <strong>#{productForm.stockId}</strong>
                    </Typography>
                  </Alert>
                )}
              </Grid>

              {/* Display Title */}
              <Grid size={{ xs: 12, sm: 8 }}>
                <TextField
                  fullWidth
                  label="Display Title *"
                  value={productForm.displayTitle}
                  onChange={(e) => {
                    const title = e.target.value;
                    setProductForm((prev) => ({
                      ...prev,
                      displayTitle: title,
                      slug: slugManuallyEdited ? prev.slug : generateSlug(title),
                    }));
                  }}
                  placeholder="e.g., Wireless Ergonomic Keyboard Pro"
                  required
                />
              </Grid>

              {/* URL Slug */}
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  label="URL Slug *"
                  value={productForm.slug}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    setProductForm((prev) => ({
                      ...prev,
                      slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                    }));
                  }}
                  placeholder="e.g., wireless-keyboard-pro"
                  helperText="URL path segment for this product"
                  required
                />
              </Grid>

              {/* Store Category */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <SearchableAutocomplete
                  fullWidth
                  label="Store Category"
                  options={[
                    { id: '', name: 'None (Uncategorized)' },
                    ...storeCategories.map((cat) => {
                      const cid = getStoreCategoryId(cat);
                      return { id: String(cid), name: `${cat.categoryName} (#${cid})` };
                    }),
                  ]}
                  value={productForm.storeCategoryId ? String(productForm.storeCategoryId) : ''}
                  getOptionLabel={(o) => o.name}
                  getOptionValue={(o) => o.id}
                  onChange={(val) => {
                    const parsed = val ? Number(val) : null;
                    handleCategoryFormChange(parsed);
                  }}
                  clearable
                />
              </Grid>

              {/* Store Subcategory */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <SearchableAutocomplete
                  fullWidth
                  disabled={!productForm.storeCategoryId || subcategoriesLoading}
                  loading={subcategoriesLoading}
                  label={subcategoriesLoading ? 'Loading Subcategories...' : 'Store Subcategory'}
                  options={[
                    { id: '', name: 'None' },
                    ...formSubcategories.map((sub) => {
                      const sid = getStoreSubCategoryId(sub);
                      return { id: String(sid), name: `${sub.subCategoryName} (#${sid})` };
                    }),
                  ]}
                  value={productForm.storeSubCategoryId ? String(productForm.storeSubCategoryId) : ''}
                  getOptionLabel={(o) => o.name}
                  getOptionValue={(o) => o.id}
                  onChange={(val) => {
                    const parsed = val ? Number(val) : null;
                    setProductForm((prev) => ({ ...prev, storeSubCategoryId: parsed }));
                  }}
                  clearable
                />
              </Grid>

              {/* Online Price */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  type="number"
                  label="Online Selling Price (₹)"
                  placeholder="0.00"
                  value={productForm.onlinePrice}
                  onChange={(e) => setProductForm((prev) => ({ ...prev, onlinePrice: e.target.value }))}
                  slotProps={{
                    input: {
                      startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                    },
                  }}
                  helperText="Selling price displayed to online customers"
                />
              </Grid>

              {/* Compare At Price */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  type="number"
                  label="Compare-at Price / MRP (₹)"
                  placeholder="0.00"
                  value={productForm.compareAtPrice}
                  onChange={(e) => setProductForm((prev) => ({ ...prev, compareAtPrice: e.target.value }))}
                  slotProps={{
                    input: {
                      startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                    },
                  }}
                  helperText="Original price (shown as strikethrough if higher)"
                />
              </Grid>

              {/* Online Description */}
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Online Description"
                  value={productForm.onlineDescription}
                  onChange={(e) => setProductForm((prev) => ({ ...prev, onlineDescription: e.target.value }))}
                  placeholder="Detailed product features, specifications, and warranty info..."
                />
              </Grid>

              {/* Primary Image Upload / URL (When Creating) */}
              {!isEditingProduct && (
                <Grid size={{ xs: 12 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>
                    Primary Image
                  </Typography>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
                    {productForm.imageUrl && (
                      <Avatar
                        src={getAppImageUrl(productForm.imageUrl)}
                        variant="rounded"
                        sx={{
                          width: 64,
                          height: 64,
                          border: `1px solid ${theme.vars.palette.divider}`,
                        }}
                      />
                    )}
                    <TextField
                      fullWidth
                      size="small"
                      label="Image URL"
                      placeholder="https://... or upload a local file"
                      value={productForm.imageUrl}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                    />
                    <Button
                      variant="outlined"
                      component="label"
                      startIcon={<Iconify icon="solar:upload-minimalistic-bold" />}
                      disabled={uploadingImage}
                      sx={{ minWidth: 140 }}
                    >
                      {uploadingImage ? 'Uploading...' : 'Upload'}
                      <input type="file" hidden accept="image/*" onChange={handleImageUpload} />
                    </Button>
                  </Stack>
                </Grid>
              )}

              {/* Switches: Published & Featured */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={productForm.isPublished}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, isPublished: e.target.checked }))}
                      color="success"
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2" fontWeight={600}>
                        Published Online
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Make this product visible in your storefront.
                      </Typography>
                    </Box>
                  }
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={productForm.isFeatured}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, isFeatured: e.target.checked }))}
                      color="warning"
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2" fontWeight={600}>
                        Featured Showcase
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Highlight on home banners and featured sections.
                      </Typography>
                    </Box>
                  }
                />
              </Grid>
            </Grid>
          </DialogContent>

          <DialogActions sx={{ p: 2 }}>
            <Button color="inherit" onClick={() => setOpenProductDialog(false)} disabled={submittingProduct}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={submittingProduct}>
              {submittingProduct ? (
                <CircularProgress size={20} color="inherit" />
              ) : isEditingProduct ? (
                'Save Changes'
              ) : (
                'Create Product'
              )}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* ------------------------------------------------------------------ */}
      {/* MANAGE PRODUCT IMAGES MODAL */}
      {/* ------------------------------------------------------------------ */}
      <Dialog
        open={openImageModal}
        onClose={() => setOpenImageModal(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Typography variant="h6" fontWeight={700}>
            Product Images Gallery
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Manage photo gallery for: <strong>{imageModalProduct?.displayTitle}</strong>
          </Typography>
        </DialogTitle>

        <DialogContent dividers sx={{ pt: 2.5 }}>
          {/* Add Image Actions */}
          <Paper
            elevation={0}
            sx={{
              p: 2,
              mb: 3,
              borderRadius: 1.5,
              border: `1px solid ${theme.vars.palette.divider}`,
              bgcolor: varAlpha(theme.vars.palette.background.neutralChannel, 0.4),
            }}
          >
            <Grid container spacing={2} alignItems="center">
              <Grid size={{ xs: 12, sm: 7 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Add Image by URL"
                  placeholder="https://example.com/image.jpg"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 6, sm: 2.5 }}>
                <Button
                  fullWidth
                  variant="contained"
                  onClick={handleAddImageUrl}
                  disabled={!newImageUrl.trim() || addingImageUrl}
                >
                  {addingImageUrl ? <CircularProgress size={18} color="inherit" /> : 'Add URL'}
                </Button>
              </Grid>
              <Grid size={{ xs: 6, sm: 2.5 }}>
                <Button
                  fullWidth
                  variant="outlined"
                  component="label"
                  startIcon={<Iconify icon="solar:upload-minimalistic-bold" />}
                  disabled={imageUploading}
                >
                  {imageUploading ? 'Uploading...' : 'Upload File'}
                  <input type="file" hidden accept="image/*" onChange={handleUploadModalImage} />
                </Button>
              </Grid>
            </Grid>
          </Paper>

          {/* Current Gallery Grid */}
          {imageModalList.length > 0 ? (
            <Grid container spacing={2}>
              {imageModalList.map((img, index) => {
                const imgId = getStoreProductImageId(img);
                return (
                  <Grid size={{ xs: 12, sm: 6, md: 4 }} key={imgId || index}>
                    <Card
                      sx={{
                        p: 1.5,
                        borderRadius: 1.5,
                        border: `1px solid ${img.isPrimary ? theme.vars.palette.primary.main : theme.vars.palette.divider}`,
                        position: 'relative',
                        bgcolor: 'background.paper',
                      }}
                    >
                      <Box
                        component="img"
                        src={getAppImageUrl(img.imageUrl)}
                        alt={`Product photo ${index + 1}`}
                        sx={{
                          width: '100%',
                          height: 160,
                          objectFit: 'cover',
                          borderRadius: 1,
                          mb: 1.5,
                          bgcolor: 'background.neutral',
                        }}
                      />

                      <Stack direction="row" alignItems="center" justifyContent="space-between">
                        {img.isPrimary ? (
                          <Label color="primary" variant="filled">
                            Primary
                          </Label>
                        ) : (
                          <Button
                            size="small"
                            variant="text"
                            onClick={() => handleSetPrimaryImage(img)}
                          >
                            Set Primary
                          </Button>
                        )}

                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDeleteImage(imgId)}
                        >
                          <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                        </IconButton>
                      </Stack>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          ) : (
            <Box sx={{ py: 6, textAlign: 'center' }}>
              <Avatar
                sx={{
                  width: 56,
                  height: 56,
                  mx: 'auto',
                  mb: 1.5,
                  bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.08),
                  color: 'primary.main',
                }}
              >
                <Iconify icon="solar:gallery-bold" width={28} />
              </Avatar>
              <Typography variant="subtitle1" fontWeight={600}>
                No Images Uploaded
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Upload image files or provide external URLs to showcase this product.
              </Typography>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button variant="contained" onClick={() => setOpenImageModal(false)}>
            Done
          </Button>
        </DialogActions>
      </Dialog>

      {/* ------------------------------------------------------------------ */}
      {/* DELETE CONFIRMATION DIALOG */}
      {/* ------------------------------------------------------------------ */}
      <Dialog
        open={openDeleteDialog}
        onClose={() => !submittingProduct && setOpenDeleteDialog(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Avatar sx={{ bgcolor: varAlpha(theme.vars.palette.error.mainChannel, 0.12), color: 'error.main' }}>
              <Iconify icon="solar:trash-bin-trash-bold" />
            </Avatar>
            <Typography variant="h6" fontWeight={700}>
              Delete Product?
            </Typography>
          </Stack>
        </DialogTitle>

        <DialogContent sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Are you sure you want to delete <strong>{deletingProduct?.displayTitle}</strong>?
            This action will remove the product from your online store catalog.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button color="inherit" onClick={() => setOpenDeleteDialog(false)} disabled={submittingProduct}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmDeleteProduct}
            disabled={submittingProduct}
          >
            {submittingProduct ? <CircularProgress size={20} color="inherit" /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ------------------------------------------------------------------ */}
      {/* SNACKBAR NOTIFICATIONS */}
      {/* ------------------------------------------------------------------ */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} variant="filled" sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardContent>
  );
}
