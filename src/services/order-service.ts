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
import type { StockItem } from 'src/sections/stocks/types';
import type { Customer } from 'src/sections/customer/customer-type';

import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';

export interface CreateOrderItemRequest {
  productId: string;
  quantity: number;
  discountRate: number;
  vatRate?: number;
  taxRate?: number;
  note?: string;
}

export interface CreateOrderPayload {
  customerId: number;
  paymentType: string;
  paidAmount: number;
  totalDiscount: number;
  shippingFee: number;
  isIgst: boolean;
  taxType?: string; // 'GST' | 'VAT'
  comment?: string;
  shippingAddress?: string;
  orderStatus: string;
  paymentStatus: string;
  totalPayableInWord?: string;
  items: CreateOrderItemRequest[];
  companyId?: number;
}

export interface OrderItemRecord {
  id?: string | number;
  productId: string;
  productName?: string;
  quantity: number;
  discountRate: number;
  tax1Rate?: number;
  tax1Amount?: number;
  tax2Rate?: number;
  tax2Amount?: number;
  tax3Rate?: number;
  tax3Amount?: number;
  vatRate?: number;
  vatAmount?: number;
  price?: number;
  total?: number;
  note?: string;
}

export interface OrderRecord {
  id: string | number;
  orderNumber?: string;
  orderDate?: string;
  customerId: number;
  customerName?: string;
  customer?: Customer;
  paymentType?: string;
  totalPayable?: number;
  paidAmount?: number;
  dueAmount?: number;
  totalDiscount?: number;
  totalTax?: number;
  taxType?: string;
  totalVatAmount?: number;
  comment?: string;
  shippingAddress?: string;
  shippingFee?: number;
  orderStatus?: string;
  paymentStatus?: string;
  totalPayableInWord?: string;
  isIgst?: boolean;
  createdBy?: string;
  createdOn?: string;
  modifiedBy?: string;
  modifiedOn?: string;
  shopId?: string;
  tenantId?: string;
  status?: string;
  items?: OrderItemRecord[];
}

export interface OrderFilterParams {
  companyId?: string | number;
  search?: string;
  customerId?: string | number;
  startDate?: string;
  endDate?: string;
  paymentStatus?: string;
  orderStatus?: string;
}

export const orderService = {
  getOrders: async (
    params?: OrderFilterParams | string | number | null
  ): Promise<OrderRecord[]> => {
    let currentCompId: string | number | null | undefined;
    let queryParams: Record<string, any> | undefined;

    if (params && typeof params === 'object') {
      const { companyId, ...rest } = params as OrderFilterParams;
      currentCompId = companyId ?? localStorage.getItem('companyId');
      if (Object.keys(rest).length > 0) {
        queryParams = rest;
      }
    } else {
      currentCompId = params ?? localStorage.getItem('companyId');
    }

    const response = await axiosInstance.get(ENDPOINTS.ORDER.LIST(currentCompId), {
      params: queryParams,
    });
    const data = response.data?.data ?? response.data?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  getOrderById: async (id: string | number, companyId?: string | number | null): Promise<OrderRecord> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.ORDER.DETAILS(id, currentCompId));
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  createOrder: async (payload: CreateOrderPayload, companyId?: string | number | null): Promise<OrderRecord> => {
    const currentCompId = (payload as any)?.companyId ?? companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? Number(currentCompId) : undefined,
    };
    const response = await axiosInstance.post(
      ENDPOINTS.ORDER.CREATE(currentCompId),
      finalPayload
    );
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  updateOrder: async (
    id: string | number,
    payload: Partial<CreateOrderPayload> | any,
    companyId?: string | number | null
  ): Promise<OrderRecord> => {
    const currentCompId = (payload as any)?.companyId ?? companyId ?? localStorage.getItem('companyId');
    const cleanId = typeof id === 'string' ? parseInt(id, 10) || id : id;
    const finalPayload = {
      ...payload,
      id: cleanId,
      orderId: cleanId,
      companyId: currentCompId ? Number(currentCompId) : undefined,
    };
    const response = await axiosInstance.put(
      ENDPOINTS.ORDER.UPDATE(cleanId, currentCompId),
      finalPayload
    );
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  deleteOrder: async (id: string | number, companyId?: string | number | null): Promise<void> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    await axiosInstance.delete(ENDPOINTS.ORDER.DELETE(id, currentCompId));
  },

  getCustomers: async (companyId?: string | number | null): Promise<Customer[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.CUSTOMER.LIST(currentCompId));
    const data = response.data?.data ?? response.data?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  getProducts: async (companyId?: string | number | null): Promise<StockItem[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    try {
      const response = await axiosInstance.get(ENDPOINTS.STOCK.LIST(currentCompId));
      const data = response.data?.data ?? response.data?.result ?? response.data;
      if (Array.isArray(data) && data.length > 0) return data;
    } catch {
      // Fallback if needed
    }
    const response = await axiosInstance.get('/api/products');
    const data = response.data?.data ?? response.data?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },
};
