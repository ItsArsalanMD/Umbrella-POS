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
import type { SupplierItem, SupplierPayload } from 'src/sections/supplier/supplier-types';

import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';

export type { SupplierItem, SupplierPayload };

// ----------------------------------------------------------------------

export const supplierService = {
  getSuppliers: async (companyId?: string | number | null): Promise<SupplierItem[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.SUPPLIER.LIST(currentCompId));
    const data = (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  getSupplierById: async (
    id: number | string,
    companyId?: string | number | null
  ): Promise<SupplierItem> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.SUPPLIER.DETAILS(id, currentCompId));
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },

  createSupplier: async (payload: SupplierPayload): Promise<SupplierItem> => {
    const currentCompId = payload.companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? Number(currentCompId) : payload.companyId,
    };
    const response = await axiosInstance.post(
      ENDPOINTS.SUPPLIER.CREATE(currentCompId),
      finalPayload
    );
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },

  updateSupplier: async (
    id: number | string,
    payload: SupplierPayload
  ): Promise<SupplierItem> => {
    const currentCompId = payload.companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? Number(currentCompId) : payload.companyId,
    };
    const response = await axiosInstance.put(
      ENDPOINTS.SUPPLIER.UPDATE(id, currentCompId),
      finalPayload
    );
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },

  deleteSupplier: async (
    id: number | string,
    companyId?: string | number | null
  ): Promise<void> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    await axiosInstance.delete(ENDPOINTS.SUPPLIER.DELETE(id, currentCompId));
  },
};

export default supplierService;
