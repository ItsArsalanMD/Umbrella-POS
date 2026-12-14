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

export const stockSchema = yup.object().shape({
  productId: yup.string().required('Product ID is required'),
  productName: yup.string().required('Product Name is required'),
  barcode: yup.string().optional().nullable().default(''),
  description: yup.string().default(''),
  imageUrl: yup.string().optional().nullable().default(''),
  categoryId: yup.number().required('Category is required').min(1, 'Category is required'),
  supplierId: yup.number().required('Supplier is required').min(1, 'Supplier is required'),
  quantity: yup
    .number()
    .typeError('Quantity must be a number')
    .required('Quantity is required')
    .min(0, 'Quantity cannot be negative'),
  reorderLevel: yup
    .number()
    .typeError('Reorder Level must be a number')
    .min(0, 'Reorder Level cannot be negative')
    .default(5),
  units: yup.string().required('Units is required'),
  costPrice: yup
    .number()
    .typeError('Cost Price must be a number')
    .required('Cost Price is required')
    .min(0, 'Cost Price cannot be negative'),
  standardCost: yup
    .number()
    .transform((value, originalValue) => (originalValue === '' || originalValue === null ? undefined : value))
    .typeError('Standard Cost must be a number')
    .min(0, 'Standard Cost cannot be negative')
    .optional(),
  retailPrice: yup
    .number()
    .typeError('Retail Price must be a number')
    .required('Retail Price is required')
    .min(0, 'Retail Price cannot be negative'),
  discount: yup
    .number()
    .typeError('Discount must be a number')
    .min(0, 'Discount cannot be less than 0')
    .max(100, 'Discount cannot exceed 100')
    .default(0),
  taxType: yup.string().oneOf(['VAT', 'GST']).default('VAT'),
  vatRate: yup
    .number()
    .typeError('VAT Rate must be a number')
    .min(0, 'VAT Rate cannot be less than 0')
    .max(100, 'VAT Rate cannot exceed 100')
    .default(15),
  isTaxExempt: yup.boolean().default(false),
  tax: yup
    .number()
    .typeError('Tax must be a number')
    .min(0, 'Tax cannot be less than 0')
    .max(100, 'Tax cannot exceed 100')
    .default(15),
  rackNo: yup.string().default(''),
  position: yup.string().default(''),
});

export type StockFormData = yup.InferType<typeof stockSchema>;
