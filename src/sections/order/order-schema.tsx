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

export interface OrderFormData {
  customerId: number;
  paymentType: string;
  paidAmount: number;
  totalDiscount: number;
  shippingFee: number;
  isIgst: boolean;
  comment: string;
  shippingAddress: string;
  orderStatus: string;
  paymentStatus: string;
  totalPayableInWord: string;
  items?: any[];
}

export const orderSchema: yup.ObjectSchema<OrderFormData> = yup.object({
  customerId: yup.number().typeError('Customer is required').required('Customer is required'),
  paymentType: yup.string().required('Payment type is required'),
  paidAmount: yup.number().typeError('Paid amount must be a number').min(0, 'Paid amount cannot be negative').default(0),
  totalDiscount: yup.number().typeError('Total discount must be a number').min(0).default(0),
  shippingFee: yup.number().typeError('Shipping fee must be a number').min(0).default(0),
  isIgst: yup.boolean().default(false),
  comment: yup.string().default(''),
  shippingAddress: yup.string().default(''),
  orderStatus: yup.string().required('Order status is required'),
  paymentStatus: yup.string().required('Payment status is required'),
  totalPayableInWord: yup.string().default(''),
  items: yup.array().optional(),
});

export type OrderSchemaType = OrderFormData;

