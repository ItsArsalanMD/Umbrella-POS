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

export interface BarcodeGenerateParams {
  value: string;
  type: string;
  height?: number;
}

export const SUPPORTED_BARCODE_TYPES = ['CODE128', 'CODE39', 'EAN13', 'EAN8', 'UPC', 'QR'] as const;

export type SupportedBarcodeType = (typeof SUPPORTED_BARCODE_TYPES)[number];

export const barcodeService = {
  /**
   * Calls GET /api/Barcode/generate?value=...&type=...&height=...
   * Returns a blob Object URL string representing the generated barcode image.
   */
  generateBarcode: async (params: BarcodeGenerateParams): Promise<string> => {
    const { value, type, height = 50 } = params;

    if (!value || !value.trim()) {
      throw new Error('Barcode value cannot be empty.');
    }

    if (!type) {
      throw new Error('Please select a valid barcode type.');
    }

    const response = await axiosInstance.get('/api/Barcode/generate', {
      params: {
        value: value.trim(),
        type: type.trim(),
        height: Math.max(Number(height) || 50, 10),
      },
      responseType: 'blob',
    });

    const blob = response.data;
    if (!blob || blob.size === 0) {
      throw new Error('Received an empty barcode image from the server.');
    }

    return URL.createObjectURL(blob);
  },
};
