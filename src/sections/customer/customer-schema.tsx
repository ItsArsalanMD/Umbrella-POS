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

export const SAUDI_VAT_REGEX = /^3\d{13}3$/;

export const customerSchema = yup
  .object({
    customerType: yup
      .mixed<'WalkIn' | 'B2B'>()
      .oneOf(['WalkIn', 'B2B'])
      .required('Customer Type is required')
      .default('WalkIn'),

    name: yup
      .string()
      .trim()
      .required('Name is required')
      .max(200, 'Name cannot exceed 200 characters'),

    legalNameAr: yup
      .string()
      .trim()
      .max(250, 'Arabic Legal Name cannot exceed 250 characters')
      .default(''),

    emailAddress: yup.string().trim().email('Enter a valid email address').default(''),

    phone: yup
      .string()
      .trim()
      .required('Phone Number is required')
      .matches(/^[0-9]{7,15}$/, 'Phone Number must contain 7 to 15 digits'),

    address: yup
      .string()
      .trim()
      .required('Address is required')
      .max(250, 'Address cannot exceed 250 characters'),

    city: yup
      .string()
      .trim()
      .required('City is required')
      .max(100, 'City cannot exceed 100 characters'),

    vatNumber: yup
      .string()
      .trim()
      .test(
        'valid-saudi-vat',
        'VAT Number must be 15 digits starting and ending with 3 (e.g. 300000000000003)',
        (val) => {
          if (!val) return true;
          return SAUDI_VAT_REGEX.test(val);
        }
      )
      .test(
        'b2b-requires-vat-or-cr',
        'B2B customers require a valid 15-digit VAT Number or CR Number',
        function validateB2B(val) {
          const { customerType, crNumber } = this.parent as {
            customerType?: string;
            crNumber?: string;
          };
          if (customerType === 'B2B' && !val && !crNumber?.trim()) {
            return false;
          }
          return true;
        }
      )
      .default(''),

    crNumber: yup
      .string()
      .trim()
      .max(50, 'CR Number cannot exceed 50 characters')
      .test(
        'b2b-cr-or-vat',
        'Provide CR Number or VAT Number for B2B customers',
        function validateB2BCr(val) {
          const { customerType, vatNumber } = this.parent as {
            customerType?: string;
            vatNumber?: string;
          };
          if (customerType === 'B2B' && !val && !vatNumber?.trim()) {
            return false;
          }
          return true;
        }
      )
      .default(''),

    gstin: yup.string().trim().default(''),

    dateOfBirth: yup.string().trim().default(''),

    dateOfMarriage: yup.string().trim().default(''),

    status: yup
      .mixed<'Active' | 'Inactive'>()
      .oneOf(['Active', 'Inactive'])
      .required('Status is required'),
  })
  .required();

export type CustomerFormData = yup.InferType<typeof customerSchema>;
