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

export interface CreateReturnItemPayload {
  orderId: number;
  productId: string;
  qty: number;
  note?: string;
  companyId?: number;
}

export interface ReturnItemRecord {
  returnId: number;
  orderId: number;
  companyId?: number;
  saleItemId?: number;
  productId: string;
  productName: string;
  qty: number;
  unit?: string;
  retailPrice: number;
  total: number;
  returnDate?: string;
  discountRate?: number;
  discountAmount?: number;
  tax1Rate?: number;
  tax2Rate?: number;
  tax3Rate?: number;
  tax1Amount?: number;
  tax2Amount?: number;
  tax3Amount?: number;
  cessRate?: number;
  cessAmount?: number;
  note?: string;
  receivedBy?: string;
  custNo?: string;
  custName?: string;
  logDate?: string;
  status: number;
}

export const returnService = {
  getReturns: async (companyId?: string | number | null): Promise<ReturnItemRecord[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const res = await axiosInstance.get(ENDPOINTS.RETURN.LIST(currentCompId));
    const data = res.data?.data ?? res.data?.result ?? res.data;
    return Array.isArray(data) ? data : [];
  },

  getReturnById: async (id: number, companyId?: string | number | null): Promise<ReturnItemRecord> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const res = await axiosInstance.get(ENDPOINTS.RETURN.DETAILS(id, currentCompId));
    return res.data?.data ?? res.data?.result ?? res.data;
  },

  getReturnsByOrderId: async (orderId: number, companyId?: string | number | null): Promise<ReturnItemRecord[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const res = await axiosInstance.get(ENDPOINTS.RETURN.BY_ORDER(orderId, currentCompId));
    const data = res.data?.data ?? res.data?.result ?? res.data;
    return Array.isArray(data) ? data : [];
  },

  createReturn: async (payload: CreateReturnItemPayload, companyId?: string | number | null): Promise<ReturnItemRecord> => {
    const currentCompId = payload.companyId ?? companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? Number(currentCompId) : undefined,
    };
    const res = await axiosInstance.post(
      ENDPOINTS.RETURN.CREATE(currentCompId),
      finalPayload
    );
    return res.data?.data ?? res.data?.result ?? res.data;
  },

  deleteReturn: async (id: number, companyId?: string | number | null): Promise<void> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    await axiosInstance.delete(ENDPOINTS.RETURN.DELETE(id, currentCompId));
  },
};
