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
import type { SupplierItem } from 'src/sections/supplier/supplier-types';

import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';

export interface PurchaseRecordItem {
  id?: string | number;
  productId: string;
  productName?: string;
  quantity: number;
  unitPrice?: number;
  purchasePrice?: number;
  costPrice?: number;
  total?: number;
  taxRate?: number;
  taxAmount?: number;
  discount?: number;
  note?: string;
  batchNo?: string;
  expiryDate?: string;
}

export type PurchaseItemRequest = PurchaseRecordItem;

export interface PurchaseRecord {
  id: string | number;
  purchaseNumber?: string;
  poNumber?: string;
  purchaseDate?: string;
  supplierId: number;
  supplierName?: string;
  supplier?: SupplierItem;
  invoiceNumber?: string;
  paymentType?: string;
  totalAmount?: number;
  paidAmount?: number;
  dueAmount?: number;
  totalDiscount?: number;
  totalTax?: number;
  shippingFee?: number;
  purchaseStatus?: string;
  paymentStatus?: string;
  totalPayableInWord?: string;
  totalPayable?: number;
  grandTotal?: number;
  notes?: string;
  comment?: string;
  createdBy?: string;
  createdOn?: string;
  modifiedBy?: string;
  modifiedOn?: string;
  items?: PurchaseRecordItem[];
}

export interface PurchasePayload {
  supplierId: number;
  purchaseDate?: string;
  purchaseNumber?: string;
  poNumber?: string;
  invoiceNumber?: string;
  paymentType?: string;
  paidAmount?: number;
  totalDiscount?: number;
  shippingFee?: number;
  notes?: string;
  comment?: string;
  purchaseStatus?: string;
  paymentStatus?: string;
  totalPayableInWord?: string;
  totalAmount?: number;
  totalTax?: number;
  totalPayable?: number;
  grandTotal?: number;
  companyId?: number;
  items: PurchaseRecordItem[];
}

export interface PurchaseFilterParams {
  companyId?: string | number;
  search?: string;
  supplierId?: string | number;
  startDate?: string;
  endDate?: string;
  paymentStatus?: string;
  purchaseStatus?: string;
}

export const purchaseService = {
  getPurchases: async (params?: PurchaseFilterParams, companyId?: string | number | null): Promise<PurchaseRecord[]> => {
    const currentCompId = params?.companyId ?? companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.PURCHASE.LIST(currentCompId), {
      params,
    });
    const data = response.data?.data ?? response.data?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  getPurchaseById: async (id: string | number, companyId?: string | number | null): Promise<PurchaseRecord> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.PURCHASE.DETAILS(id, currentCompId));
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  createPurchase: async (payload: PurchasePayload, companyId?: string | number | null): Promise<PurchaseRecord> => {
    const currentCompId = payload.companyId ?? companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? Number(currentCompId) : undefined,
    };
    const response = await axiosInstance.post(
      ENDPOINTS.PURCHASE.CREATE(currentCompId),
      finalPayload
    );
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  updatePurchase: async (
    id: string | number,
    payload: PurchasePayload,
    companyId?: string | number | null
  ): Promise<PurchaseRecord> => {
    const currentCompId = payload.companyId ?? companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? Number(currentCompId) : undefined,
    };
    const response = await axiosInstance.put(
      ENDPOINTS.PURCHASE.UPDATE(id, currentCompId),
      finalPayload
    );
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  deletePurchase: async (id: string | number, companyId?: string | number | null): Promise<void> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    await axiosInstance.delete(ENDPOINTS.PURCHASE.DELETE(id, currentCompId));
  },

  getSuppliers: async (companyId?: string | number | null): Promise<SupplierItem[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.SUPPLIER.LIST(currentCompId));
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
      // Fallback
    }
    const response = await axiosInstance.get('/api/products');
    const data = response.data?.data ?? response.data?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  lookupProduct: async (productId: string | number, companyId?: string | number | null): Promise<StockItem | null> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    try {
      const response = await axiosInstance.get(
        ENDPOINTS.PURCHASE.PRODUCT_LOOKUP(productId, currentCompId)
      );
      return response.data?.data ?? response.data?.result ?? response.data;
    } catch {
      return null;
    }
  },
};
