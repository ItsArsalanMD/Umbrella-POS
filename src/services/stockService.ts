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
import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';

export interface Category {
  categoryId: number;
  categoryName: string;
  description?: string;
}

export interface Supplier {
  supplierId: number;
  name: string;
  phone?: string;
  email?: string;
}

export interface Stock {
  id: number;
  productId: string;
  productName: string;
  description?: string;
  imageUrl?: string;
  categoryId?: number;
  category?: Category;
  companyId?: number;
  supplierId?: number;
  supplier?: Supplier;
  quantity: number;
  units?: string;
  costPrice: number;
  retailPrice: number;
  discount: number;
  tax: number;
  cess: number;
  weight?: string;
  size?: string;
  mfgDate?: string;
  expiryDate?: string;
  rackNo?: string;
  position?: string;
  isActive: boolean;
  createdAt?: string;
  modifiedAt?: string;
}

export interface CreateStockPayload {
  productId?: string;
  productName: string;
  description?: string;
  imageUrl?: string;
  categoryId?: number;
  companyId: number;
  supplierId?: number;
  quantity: number;
  units?: string;
  costPrice: number;
  retailPrice: number;
  discount: number;
  tax: number;
  cess: number;
  weight?: string;
  size?: string;
  mfgDate?: string;
  expiryDate?: string;
  rackNo?: string;
  position?: string;
}

export interface UpdateStockPayload extends CreateStockPayload {
  isActive: boolean;
}

export interface BulkImportResult {
  totalProcessed: number;
  created: number;
  updated: number;
  errors: string[];
}

export const stockService = {
  getStocks: async (companyId?: string | number | null): Promise<Stock[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.STOCK.LIST(currentCompId));
    const data = (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  getStockByProductId: async (
    productId: string,
    companyId?: string | number | null
  ): Promise<Stock> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.STOCK.DETAILS(productId, currentCompId));
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },

  getLowStock: async (threshold = 10, companyId?: string | number | null): Promise<Stock[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.STOCK.LOW_STOCK(currentCompId), {
      params: { threshold },
    });
    const data = (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  getExpired: async (companyId?: string | number | null): Promise<Stock[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.STOCK.EXPIRED(currentCompId));
    const data = (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  getExpiring: async (companyId?: string | number | null): Promise<Stock[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.STOCK.EXPIRING(currentCompId));
    const data = (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  createStock: async (payload: CreateStockPayload): Promise<Stock> => {
    const currentCompId = payload.companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? Number(currentCompId) : payload.companyId,
    };
    const response = await axiosInstance.post(
      ENDPOINTS.STOCK.CREATE(currentCompId),
      finalPayload
    );
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },

  updateStock: async (productId: string, payload: UpdateStockPayload): Promise<Stock> => {
    const currentCompId = payload.companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? Number(currentCompId) : payload.companyId,
    };
    const response = await axiosInstance.put(
      ENDPOINTS.STOCK.UPDATE(productId, currentCompId),
      finalPayload
    );
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },

  deleteStock: async (
    productId: string,
    companyId?: string | number | null
  ): Promise<{ message: string }> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.delete(ENDPOINTS.STOCK.DELETE(productId, currentCompId));
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },

  bulkImport: async (
    items: CreateStockPayload[],
    companyId?: string | number | null
  ): Promise<BulkImportResult> => {
    const currentCompId = companyId ?? items[0]?.companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.post(ENDPOINTS.STOCK.BULK_IMPORT(currentCompId), items);
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },

  getCategories: async (companyId?: string | number | null): Promise<Category[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.CATEGORY.LIST(currentCompId));
    const data = (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  getSuppliers: async (companyId?: string | number | null): Promise<Supplier[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.SUPPLIER.LIST(currentCompId));
    const data = (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },
};
