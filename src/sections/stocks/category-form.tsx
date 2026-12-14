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
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CardHeader from '@mui/material/CardHeader';
import CardContent from '@mui/material/CardContent';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';

import { uploadService, getAppImageUrl } from 'src/services/uploadService';

import { categorySchema, type CategoryFormData } from './category-form-schema';

import type { CategoryItem } from './category-types';

interface CategoryFormProps {
  currentCategory: CategoryItem | null;
  onSubmit: (data: CategoryFormData) => Promise<void>;
  onResetEdit: () => void;
  isSubmitting: boolean;
}

export function CategoryForm({
  currentCategory,
  onSubmit,
  onResetEdit,
  isSubmitting,
}: CategoryFormProps) {
  const isEdit = Boolean(currentCategory);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isValid },
  } = useForm<CategoryFormData>({
    resolver: yupResolver(categorySchema),
    mode: 'onChange',
    defaultValues: {
      categoryName: '',
      imageUrl: '',
      isActive: true,
    },
  });

  const categoryNameValue = watch('categoryName');

  useEffect(() => {
    if (currentCategory) {
      reset({
        categoryName: currentCategory.categoryName,
        imageUrl: currentCategory.imageUrl ?? '',
        isActive: currentCategory.isActive,
      });
      setPreview(
        currentCategory.imageUrl ? getAppImageUrl(currentCategory.imageUrl) || null : null
      );
    } else {
      reset({
        categoryName: '',
        imageUrl: '',
        isActive: true,
      });
      setPreview(null);
    }
  }, [currentCategory, reset]);

  const handleReset = () => {
    reset({
      categoryName: '',
      imageUrl: '',
      isActive: true,
    });
    setPreview(null);
    if (isEdit) {
      onResetEdit();
    }
  };

  const handleFormSubmit = async (data: CategoryFormData) => {
    await onSubmit(data);
  };

  const isSaveDisabled =
    isSubmitting || !categoryNameValue || !categoryNameValue.trim() || !isValid;

  return (
    <Card>
      <CardHeader
        title={isEdit ? 'Edit Category' : 'Add New Category'}
        titleTypographyProps={{ variant: 'h6' }}
      />
      <CardContent sx={{ pt: 2 }}>
        <form onSubmit={handleSubmit(handleFormSubmit)}>
          <Stack spacing={3}>
            <Controller
              name="categoryName"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Category Name *"
                  fullWidth
                  placeholder="e.g. Dairy Products"
                  error={!!errors.categoryName}
                  helperText={errors.categoryName?.message}
                />
              )}
            />

            <Box>
              <Typography variant="caption" color="text.secondary" display="block" mb={1}>
                Category Image (Optional)
              </Typography>
              <Stack direction="row" spacing={2} alignItems="center">
                {preview ? (
                  <Box
                    component="img"
                    src={preview}
                    alt="Category"
                    sx={{
                      width: 64,
                      height: 64,
                      borderRadius: 1,
                      objectFit: 'cover',
                      border: '1px solid #e0e0e0',
                    }}
                  />
                ) : null}
                <Button variant="outlined" component="label" disabled={uploading}>
                  {uploading ? 'Uploading...' : preview ? 'Change Image' : 'Upload Image'}
                  <input
                    type="file"
                    hidden
                    accept="image/png, image/jpeg, image/jpg, image/webp"
                    onClick={(e) => {
                      (e.target as HTMLInputElement).value = '';
                    }}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const localPreviewUrl = URL.createObjectURL(file);
                        setPreview(localPreviewUrl);
                        try {
                          setUploading(true);
                          const url = await uploadService.uploadImage(file, 'categories');
                          setValue('imageUrl', url, { shouldValidate: true, shouldDirty: true });
                          setPreview(getAppImageUrl(url) || localPreviewUrl);
                        } catch (err) {
                          console.error('Failed to upload category image:', err);
                          setPreview(null);
                          setValue('imageUrl', '', { shouldValidate: true, shouldDirty: true });
                        } finally {
                          setUploading(false);
                        }
                      }
                    }}
                  />
                </Button>
                {preview && (
                  <Button
                    type="button"
                    size="small"
                    color="error"
                    onClick={() => {
                      setValue('imageUrl', '', { shouldValidate: true, shouldDirty: true });
                      setPreview(null);
                    }}
                  >
                    Remove
                  </Button>
                )}
              </Stack>
            </Box>

            <Controller
              name="isActive"
              control={control}
              render={({ field }) => (
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    p: 1.5,
                    borderRadius: 1.5,
                    bgcolor: (theme) => theme.vars.palette.background.neutral,
                  }}
                >
                  <Typography variant="subtitle2">Status</Typography>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        color="success"
                      />
                    }
                    label={field.value ? 'Active' : 'Inactive'}
                    sx={{ mr: 0 }}
                  />
                </Box>
              )}
            />

            <Stack
              direction={{ xs: 'column-reverse', sm: 'row' }}
              spacing={1.5}
              justifyContent="flex-end"
              alignItems="stretch"
            >
              <Button
                variant="outlined"
                color="primary"
                onClick={handleReset}
                disabled={isSubmitting}
                sx={{ flex: { xs: 1, sm: 'initial' }, minHeight: 44 }}
              >
                Reset
              </Button>
              <Button
                variant="contained"
                color="primary"
                type="submit"
                disabled={isSaveDisabled}
                sx={{ flex: { xs: 1, sm: 'initial' }, minHeight: 44 }}
              >
                {isSubmitting ? (
                  <CircularProgress size={24} color="inherit" />
                ) : isEdit ? (
                  'Update'
                ) : (
                  'Save'
                )}
              </Button>
            </Stack>
          </Stack>
        </form>
      </CardContent>
    </Card>
  );
}
