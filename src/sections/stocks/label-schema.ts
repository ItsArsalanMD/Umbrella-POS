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
import * as Yup from 'yup';

export const LabelSchema = Yup.object().shape({
  BarcodeType: Yup.string().required('Barcode Type is required').default('CODE128'),
  ProductCode: Yup.string().required('Product Code is required'),
  Barcode: Yup.string().required('Barcode is required'),
  CompanyName: Yup.string().default(''),
  TopTextDescription: Yup.string().default(''),
  Currency: Yup.string().required('Currency is required').default('SAR'),
  Price: Yup.number()
    .transform((value, originalValue) => (originalValue === '' ? undefined : value))
    .required('Price is required')
    .min(0, 'Price must be non-negative'),
  Weight: Yup.number()
    .transform((value, originalValue) => (originalValue === '' ? undefined : value))
    .min(0, 'Weight must be non-negative')
    .default(0),
  FontFamily: Yup.string().default('Verdana'),
  BorderType: Yup.string().default('Solid'),
  ForeColor: Yup.string().default('Black'),
  FontSize: Yup.number()
    .transform((value, originalValue) => (originalValue === '' ? undefined : value))
    .required('Font Size is required')
    .moreThan(0, 'Font Size must be greater than 0'),
  BarHeight: Yup.number()
    .transform((value, originalValue) => (originalValue === '' ? undefined : value))
    .required('Bar Height is required')
    .moreThan(0, 'Bar Height must be greater than 0'),
  ShowCheckSum: Yup.boolean().default(false),
  ShowText: Yup.boolean().default(true),
  ShowBorder: Yup.boolean().default(true),
});
