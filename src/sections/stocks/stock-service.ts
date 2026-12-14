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
import type { SupplierItem } from 'src/sections/supplier/supplier-types';

import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';

import type {
  StockItem,
  StockPayload,
  StockCategory,
  StandardUnitsResponse,
} from './types';

export function formatSar(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return 'SAR 0.00';
  return `SAR ${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const stockService = {
  getStocks: async (companyId?: string | number | null): Promise<StockItem[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.STOCK.LIST(currentCompId));
    const data = response.data?.data ?? response.data?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  lookupStock: async (
    code: string,
    companyId?: string | number | null
  ): Promise<StockItem | null> => {
    const clean = code.trim();
    if (!clean) return null;
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.STOCK.LOOKUP, {
      params: {
        code: clean,
        ...(currentCompId ? { companyId: Number(currentCompId) } : {}),
      },
    });
    const data = response.data?.data ?? response.data?.result ?? response.data;
    return data && typeof data === 'object' ? data : null;
  },

  getStandardUnits: async (businessCategory?: string): Promise<StandardUnitsResponse> => {
    const response = await axiosInstance.get(ENDPOINTS.STOCK.STANDARD_UNITS, {
      params: businessCategory ? { businessCategory } : undefined,
    });
    const raw = response.data?.data ?? response.data?.result ?? response.data ?? {};
    return {
      categories: Array.isArray(raw.categories) ? raw.categories : [],
      units: Array.isArray(raw.units) ? raw.units : [],
      grouped: Array.isArray(raw.grouped) ? raw.grouped : [],
    };
  },

  getCategories: async (companyId?: string | number | null): Promise<StockCategory[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.CATEGORY.LIST(currentCompId));
    const data = response.data?.data ?? response.data?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  getSuppliers: async (companyId?: string | number | null): Promise<SupplierItem[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.SUPPLIER.LIST(currentCompId));
    const data = response.data?.data ?? response.data?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  createStock: async (payload: StockPayload): Promise<StockItem> => {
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

  updateStock: async (
    id: string,
    payload: StockPayload,
    companyId?: string | number | null
  ): Promise<StockItem> => {
    const currentCompId = payload.companyId ?? companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? Number(currentCompId) : payload.companyId,
    };
    const response = await axiosInstance.put(
      ENDPOINTS.STOCK.UPDATE(id, currentCompId),
      finalPayload
    );
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },

  deleteStock: async (id: string, companyId?: string | number | null): Promise<void> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    await axiosInstance.delete(ENDPOINTS.STOCK.DELETE(id, currentCompId));
  },
};
