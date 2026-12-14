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
import * as yup from 'yup';

export const categorySchema = yup.object().shape({
  categoryName: yup
    .string()
    .transform((value) => (typeof value === 'string' ? value.trim() : value))
    .required('Category Name is required')
    .min(2, 'Category Name must be at least 2 characters')
    .max(100, 'Category Name cannot exceed 100 characters'),
  imageUrl: yup.string().optional().nullable().default(''),
  isActive: yup.boolean().required().default(true),
});

export type CategoryFormData = yup.InferType<typeof categorySchema>;
