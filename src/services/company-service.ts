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

// ----------------------------------------------------------------------

export interface Company {
  id: string;
  name?: string;
  companyId?: string;
  companyName: string;
  branchName?: string;
  code: string;
  address?: string;
  phone?: string;
  email?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  gstNumber?: string;
  taxType?: string;
  currency?: string;
  logoUrl?: string;
  plan?: string;
  isActive: boolean;
  status?: string;
  createdBy?: string;
  createdOn?: string;
  modifiedBy?: string;
  modifiedOn?: string;
  createdAt?: string;
  [key: string]: any;
}

export interface CompanyPayload {
  companyName: string;
  branchName?: string;
  code?: string;
  address?: string;
  phone?: string;
  email?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  gstNumber?: string;
  taxType?: string;
  currency?: string;
  logoUrl?: string;
  plan?: string;
  isActive?: boolean;
  companyId?: string | number;
  [key: string]: any;
}

// ----------------------------------------------------------------------

export const companyService = {
  getCompanies: async (companyId?: string | number | null): Promise<Company[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const params = currentCompId ? { companyId: currentCompId } : undefined;
    const response = await axiosInstance.get(ENDPOINTS.COMPANY.LIST, { params });
    const payload = response.data?.data ?? response.data?.result ?? response.data ?? [];
    return Array.isArray(payload) ? payload : (payload.items ?? []);
  },

  getCompanyById: async (
    id: string | number,
    companyId?: string | number | null
  ): Promise<Company> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const params = currentCompId ? { companyId: currentCompId } : undefined;
    const response = await axiosInstance.get(ENDPOINTS.COMPANY.DETAILS(id), { params });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  createCompany: async (payload: CompanyPayload): Promise<Company> => {
    const currentCompId = payload.companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? String(currentCompId) : payload.companyId,
    };
    const response = await axiosInstance.post(ENDPOINTS.COMPANY.CREATE, finalPayload);
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  updateCompany: async (
    id: string | number,
    payload: Partial<CompanyPayload>
  ): Promise<Company> => {
    const currentCompId = payload.companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? String(currentCompId) : payload.companyId,
    };
    const response = await axiosInstance.put(ENDPOINTS.COMPANY.UPDATE(id), finalPayload);
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  updateCurrency: async (
    id: string | number,
    currency: string
  ): Promise<{ companyId: number; currency: string }> => {
    const response = await axiosInstance.patch(ENDPOINTS.COMPANY.UPDATE_CURRENCY(id), {
      currency: currency.trim().toUpperCase(),
    });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  deleteCompany: async (
    id: string | number,
    companyId?: string | number | null
  ): Promise<void> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const params = currentCompId ? { companyId: currentCompId } : undefined;
    await axiosInstance.delete(ENDPOINTS.COMPANY.DELETE(id), { params });
  },
};

export default companyService;
