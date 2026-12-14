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
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import Typography from '@mui/material/Typography';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';

import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';

import { CategoryForm } from '../category-form';
import { CategoryTable } from '../category-table';
import { categoryService } from '../category-service';
import { CategoryDeleteDialog } from '../category-delete-dialog';

import type { CategoryItem } from '../category-types';
import type { CategoryFormData } from '../category-form-schema';

export function CategoryManagerView() {
  const { companyId: defaultCompanyId, role: userRole } = useAuth();
  const isSuperAdmin = userRole === 'SuperAdmin';

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId || 1));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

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

  const [currentCategory, setCurrentCategory] = useState<CategoryItem | null>(null);
  const [deleteCategoryItem, setDeleteCategoryItem] = useState<CategoryItem | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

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

  const fetchCategories = useCallback(async () => {
    if (!activeCompanyId || isNaN(Number(activeCompanyId))) {
      setCategories([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const data = await categoryService.getCategories(activeCompanyId);
      setCategories(data);
    } catch (error: any) {
      showSnackbar(error.message || 'Failed to fetch categories.', 'error');
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId, showSnackbar]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleFormSubmit = async (data: CategoryFormData) => {
    setIsSubmitting(true);
    try {
      const targetCompanyId = activeCompanyId ? Number(activeCompanyId) : null;

      if (!targetCompanyId || isNaN(targetCompanyId)) {
        throw new Error('Invalid or missing company ID. Please log in again.');
      }

      if (currentCategory) {
        await categoryService.updateCategory(currentCategory.categoryId, {
          companyId: targetCompanyId,
          categoryName: data.categoryName,
          imageUrl: data.imageUrl ?? '',
          isActive: data.isActive,
        });
        showSnackbar('Category updated successfully.', 'success');
      } else {
        await categoryService.createCategory({
          companyId: targetCompanyId,
          categoryName: data.categoryName,
          imageUrl: data.imageUrl ?? '',
          isActive: data.isActive,
        });
        showSnackbar('Category created successfully.', 'success');
      }
      setCurrentCategory(null);
      await fetchCategories();
    } catch (error: any) {
      showSnackbar(error.message || 'Operation failed. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteCategoryItem) return;
    setIsSubmitting(true);
    try {
      await categoryService.deleteCategory(deleteCategoryItem.categoryId, activeCompanyId);
      showSnackbar('Category deleted successfully.', 'success');
      setDeleteDialogOpen(false);
      setDeleteCategoryItem(null);
      if (currentCategory?.categoryId === deleteCategoryItem.categoryId) {
        setCurrentCategory(null);
      }
      await fetchCategories();
    } catch (error: any) {
      showSnackbar(error.message || 'Failed to delete category.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardContent>
      <Box sx={{ mb: { xs: 2.5, md: 4 } }}>
        <Typography variant="h4" sx={{ mb: 0.5, fontSize: { xs: '1.5rem', md: '2rem' } }}>
          Category Management
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Manage product categories used in inventory.
        </Typography>
      </Box>

      {isSuperAdmin && (
        <Card sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <SearchableAutocomplete
                fullWidth
                size="small"
                label="Select Company (Tenant)"
                placeholder="Search company..."
                options={companiesList}
                value={selectedCompanyId}
                onChange={(val) => setSelectedCompanyId(String(val || ''))}
                getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
                getOptionValue={(comp) => String(comp.companyId)}
              />
            </Grid>
          </Grid>
        </Card>
      )}

      <Grid container spacing={{ xs: 2.5, md: 3 }}>
        {/* Left Side (30%) */}
        <Grid size={{ xs: 12, md: 4 }}>
          <CategoryForm
            currentCategory={currentCategory}
            onSubmit={handleFormSubmit}
            onResetEdit={() => setCurrentCategory(null)}
            isSubmitting={isSubmitting}
          />
        </Grid>

        {/* Right Side (70%) */}
        <Grid size={{ xs: 12, md: 8 }}>
          <CategoryTable
            categories={categories}
            loading={loading}
            onEdit={(cat) => setCurrentCategory(cat)}
            onDelete={(cat) => {
              setDeleteCategoryItem(cat);
              setDeleteDialogOpen(true);
            }}
            onRefresh={fetchCategories}
          />
        </Grid>
      </Grid>

      <CategoryDeleteDialog
        open={deleteDialogOpen}
        categoryName={deleteCategoryItem?.categoryName}
        onClose={() => {
          setDeleteDialogOpen(false);
          setDeleteCategoryItem(null);
        }}
        onConfirm={handleDeleteConfirm}
        isSubmitting={isSubmitting}
      />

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
