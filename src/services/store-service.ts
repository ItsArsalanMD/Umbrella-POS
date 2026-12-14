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

export interface CreateStoreDto {
  companyId?: number | null;
  storeName: string;
  subdomain: string;
  tagline?: string | null;
  description?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  address?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
}

export interface UpdateStoreBrandingDto {
  companyId?: number | null;
  storeName: string;
  tagline?: string | null;
  description?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  address?: string | null;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  isPublished?: boolean;
}

export interface Store {
  id?: number | string;
  companyId?: number | string | null;
  storeName: string;
  subdomain: string;
  tagline?: string | null;
  description?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  address?: string | null;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  isPublished: boolean;
  publishedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  [key: string]: any;
}

export interface CheckSubdomainResult {
  isAvailable: boolean;
  message?: string;
}

// ----------------------------------------------------------------------

export const storeService = {
  /**
   * Fetch store details for a company
   * GET /api/Stores/{companyId}
   */
  getStore: async (companyId?: string | number | null): Promise<Store | null> => {
    const currentCompId = companyId ?? (typeof window !== 'undefined' ? localStorage.getItem('companyId') : null);
    if (!currentCompId || String(currentCompId) === '0') return null;

    try {
      const response = await axiosInstance.get(ENDPOINTS.STORE.GET(currentCompId));
      const payload = response.data?.data ?? response.data?.result ?? response.data;
      if (!payload) return null;
      if (Array.isArray(payload)) {
        return payload.length > 0 ? payload[0] : null;
      }
      return payload;
    } catch (error: any) {
      if (error?.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },

  /**
   * Fetch stores list (if multiple stores supported for company)
   * GET /api/Stores/{companyId}
   */
  getStoresList: async (companyId?: string | number | null): Promise<Store[]> => {
    const currentCompId = companyId ?? (typeof window !== 'undefined' ? localStorage.getItem('companyId') : null);
    if (!currentCompId || String(currentCompId) === '0') return [];

    try {
      const response = await axiosInstance.get(ENDPOINTS.STORE.GET(currentCompId));
      const payload = response.data?.data ?? response.data?.result ?? response.data;
      if (!payload) return [];
      if (Array.isArray(payload)) return payload;
      return [payload];
    } catch (error: any) {
      if (error?.response?.status === 404) {
        return [];
      }
      throw error;
    }
  },

  /**
   * Create a new store
   * POST /api/Stores
   */
  createStore: async (payload: CreateStoreDto): Promise<Store> => {
    const currentCompId = payload.companyId ?? (typeof window !== 'undefined' ? Number(localStorage.getItem('companyId')) : null);
    
    // Exact fields matching CreateStoreDto Swagger schema
    const cleanPayload: Record<string, any> = {
      storeName: payload.storeName.trim(),
      subdomain: payload.subdomain.trim().toLowerCase(),
    };

    if (currentCompId !== null && currentCompId !== undefined && !Number.isNaN(Number(currentCompId))) {
      cleanPayload.companyId = Number(currentCompId);
    }
    if (payload.tagline !== undefined && payload.tagline !== null) {
      cleanPayload.tagline = payload.tagline.trim() || null;
    }
    if (payload.description !== undefined && payload.description !== null) {
      cleanPayload.description = payload.description.trim() || null;
    }
    if (payload.contactPhone !== undefined && payload.contactPhone !== null) {
      cleanPayload.contactPhone = payload.contactPhone.trim() || null;
    }
    if (payload.contactEmail !== undefined && payload.contactEmail !== null) {
      cleanPayload.contactEmail = payload.contactEmail.trim() || null;
    }
    if (payload.address !== undefined && payload.address !== null) {
      cleanPayload.address = payload.address.trim() || null;
    }
    if (payload.primaryColor !== undefined && payload.primaryColor !== null) {
      cleanPayload.primaryColor = payload.primaryColor.trim() || null;
    }
    if (payload.secondaryColor !== undefined && payload.secondaryColor !== null) {
      cleanPayload.secondaryColor = payload.secondaryColor.trim() || null;
    }

    const response = await axiosInstance.post(ENDPOINTS.STORE.CREATE, cleanPayload);
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  /**
   * Update store branding & details
   * PUT /api/Stores
   */
  updateStore: async (payload: UpdateStoreBrandingDto): Promise<Store> => {
    const currentCompId = payload.companyId ?? (typeof window !== 'undefined' ? Number(localStorage.getItem('companyId')) : null);

    // Exact fields matching UpdateStoreBrandingDto Swagger schema
    const cleanPayload: Record<string, any> = {
      storeName: payload.storeName.trim(),
      isPublished: Boolean(payload.isPublished),
    };

    if (currentCompId !== null && currentCompId !== undefined && !Number.isNaN(Number(currentCompId))) {
      cleanPayload.companyId = Number(currentCompId);
    }
    if (payload.tagline !== undefined) {
      cleanPayload.tagline = payload.tagline ? payload.tagline.trim() : null;
    }
    if (payload.description !== undefined) {
      cleanPayload.description = payload.description ? payload.description.trim() : null;
    }
    if (payload.contactPhone !== undefined) {
      cleanPayload.contactPhone = payload.contactPhone ? payload.contactPhone.trim() : null;
    }
    if (payload.contactEmail !== undefined) {
      cleanPayload.contactEmail = payload.contactEmail ? payload.contactEmail.trim() : null;
    }
    if (payload.address !== undefined) {
      cleanPayload.address = payload.address ? payload.address.trim() : null;
    }
    if (payload.logoUrl !== undefined) {
      cleanPayload.logoUrl = payload.logoUrl ? payload.logoUrl.trim() : null;
    }
    if (payload.bannerUrl !== undefined) {
      cleanPayload.bannerUrl = payload.bannerUrl ? payload.bannerUrl.trim() : null;
    }
    if (payload.primaryColor !== undefined) {
      cleanPayload.primaryColor = payload.primaryColor ? payload.primaryColor.trim() : null;
    }
    if (payload.secondaryColor !== undefined) {
      cleanPayload.secondaryColor = payload.secondaryColor ? payload.secondaryColor.trim() : null;
    }

    const response = await axiosInstance.put(ENDPOINTS.STORE.UPDATE, cleanPayload);
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  /**
   * Delete store for a company
   * DELETE /api/Stores/{companyId}
   */
  deleteStore: async (companyId: string | number): Promise<void> => {
    await axiosInstance.delete(ENDPOINTS.STORE.DELETE(companyId));
  },

  /**
   * Check if a subdomain is available
   * GET /api/Stores/check-subdomain
   */
  checkSubdomain: async (
    subdomain: string,
    companyId?: string | number | null
  ): Promise<CheckSubdomainResult> => {
    const currentCompId = companyId ?? (typeof window !== 'undefined' ? localStorage.getItem('companyId') : null);
    const cleanSubdomain = subdomain.trim().toLowerCase();
    
    if (!cleanSubdomain) {
      return { isAvailable: false, message: 'Subdomain is required' };
    }

    const params: Record<string, any> = { subdomain: cleanSubdomain };
    if (currentCompId && !Number.isNaN(Number(currentCompId))) {
      params.companyId = Number(currentCompId);
    }

    try {
      const response = await axiosInstance.get(ENDPOINTS.STORE.CHECK_SUBDOMAIN, { params });
      const data = response.data;
      if (typeof data === 'boolean') {
        return { isAvailable: data };
      }
      if (typeof data?.isAvailable === 'boolean') {
        return { isAvailable: data.isAvailable, message: data.message };
      }
      if (typeof data?.available === 'boolean') {
        return { isAvailable: data.available, message: data.message };
      }
      if (typeof data?.data === 'boolean') {
        return { isAvailable: data.data, message: data?.message };
      }
      return { isAvailable: true };
    } catch {
      // In case of check error, fallback to available
      return { isAvailable: true };
    }
  },

  /**
   * Get store information by subdomain
   * GET /api/Stores/subdomain/{subdomain}
   */
  getBySubdomain: async (subdomain: string): Promise<Store> => {
    const response = await axiosInstance.get(
      ENDPOINTS.STORE.BY_SUBDOMAIN(subdomain.trim().toLowerCase())
    );
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  /**
   * Publish or unpublish a store
   * PATCH /api/Stores/{companyId}/publish?isPublished=...
   */
  publishStore: async (companyId: string | number, isPublished: boolean): Promise<any> => {
    const response = await axiosInstance.patch(
      ENDPOINTS.STORE.PUBLISH(companyId),
      null,
      {
        params: { isPublished },
      }
    );
    return response.data?.data ?? response.data?.result ?? response.data;
  },
};

export default storeService;
