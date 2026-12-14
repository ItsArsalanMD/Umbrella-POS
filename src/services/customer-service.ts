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
import type { Customer, CustomerRequest } from 'src/sections/customer/customer-type';

import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';

export type { Customer, CustomerRequest };

// ----------------------------------------------------------------------

export const customerService = {
  // Get all customers
  getCustomers: async (companyId?: string | number | null): Promise<Customer[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.CUSTOMER.LIST(currentCompId));
    const data = response.data?.data ?? response.data?.result ?? response.data;
    return Array.isArray(data) ? data : [];
  },

  // Get customer by ID
  getCustomerById: async (
    id: number | string,
    companyId?: string | number | null
  ): Promise<Customer> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get<Customer>(
      ENDPOINTS.CUSTOMER.DETAILS(id, currentCompId)
    );
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },

  // Create customer
  createCustomer: async (payload: CustomerRequest): Promise<Customer> => {
    const currentCompId = payload.companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? Number(currentCompId) : payload.companyId,
    };
    const response = await axiosInstance.post<Customer>(
      ENDPOINTS.CUSTOMER.CREATE(currentCompId),
      finalPayload
    );
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },

  // Update customer
  updateCustomer: async (
    id: number | string,
    payload: CustomerRequest
  ): Promise<Customer> => {
    const currentCompId = payload.companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? Number(currentCompId) : payload.companyId,
    };
    const response = await axiosInstance.put<Customer>(
      ENDPOINTS.CUSTOMER.UPDATE(id, currentCompId),
      finalPayload
    );
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },

  // Delete customer
  deleteCustomer: async (
    id: number | string,
    companyId?: string | number | null
  ): Promise<void> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    await axiosInstance.delete(ENDPOINTS.CUSTOMER.DELETE(id, currentCompId));
  },
};

export default customerService;
