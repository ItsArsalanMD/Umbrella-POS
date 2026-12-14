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

import { CONFIG } from 'src/config-global';

export interface UploadResponse {
  message: string;
  fileName: string;
  url: string;
}

export const uploadService = {
  /**
   * Upload an image file to the backend API.
   * @param file The File object to upload
   * @param folder Optional subfolder name (e.g. 'stocks', 'categories', 'suppliers', 'users')
   * @param companyId Optional companyId
   * @returns Relative image URL string (e.g. '/uploads/stocks/guid.png')
   */
  uploadImage: async (
    file: File,
    folder: string = 'general',
    companyId?: string | number | null
  ): Promise<string> => {
    const currentCompId = companyId ?? (typeof window !== 'undefined' ? localStorage.getItem('companyId') : null);
    const formData = new FormData();
    formData.append('file', file);
    if (currentCompId) {
      formData.append('companyId', String(currentCompId));
    }

    const response = await axiosInstance.post<UploadResponse>('/api/Upload', formData, {
      params: { folder, ...(currentCompId ? { companyId: currentCompId } : {}) },
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data.url;
  },
};

/**
 * Utility function to convert relative image URLs to full absolute backend URLs if needed.
 */
export function getAppImageUrl(path?: string | null): string | undefined {
  const trimmed = path?.trim();
  if (
    !trimmed ||
    trimmed.toLowerCase() === 'string' ||
    trimmed.toLowerCase() === 'null' ||
    trimmed.toLowerCase() === 'undefined'
  ) {
    return undefined;
  }
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }
  if (!trimmed.includes('/') && !trimmed.includes('.')) {
    return undefined;
  }
  const baseURL = CONFIG.serverUrl;
  const cleanBase = baseURL.replace(/\/+$/, '');
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${cleanBase}${cleanPath}`;
}
