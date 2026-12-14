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

export const supplierSchema = yup.object().shape({
  name: yup
    .string()
    .transform((value) => (typeof value === 'string' ? value.trim() : value))
    .required('Name is required'),
  companyName: yup
    .string()
    .transform((value) => (typeof value === 'string' ? value.trim() : value))
    .required('Company Name is required'),
  logoUrl: yup.string().optional().nullable().default(''),
  phone: yup
    .string()
    .transform((value) => (typeof value === 'string' ? value.trim() : value))
    .required('Phone is required')
    .matches(/^\d{7,15}$/, 'Phone number must be 7 to 15 digits.'),
  city: yup
    .string()
    .transform((value) => (typeof value === 'string' ? value.trim() : value))
    .required('City is required'),
  emailAddress: yup
    .string()
    .transform((value) => (typeof value === 'string' ? value.trim() : value))
    .test('is-valid-email', 'Email must be valid', (value) => {
      if (!value || value.trim() === '') return true;
      return yup.string().email().isValidSync(value);
    })
    .default(''),
  gstin: yup
    .string()
    .transform((value) => (typeof value === 'string' ? value.trim() : value))
    .default(''),
  status: yup
    .string()
    .required('Status is required')
    .oneOf(['Active', 'Inactive'], 'Invalid status')
    .default('Active'),
});

export type SupplierFormData = yup.InferType<typeof supplierSchema>;
