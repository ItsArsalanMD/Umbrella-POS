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

import { stockService } from './stock-service';

export interface LabelModel {
  LabelId?: number;
  BarcodeType: string;
  ProductCode: string;
  Barcode: string;
  CompanyName: string;
  TopTextDescription: string;
  Currency: string;
  Price: number;
  Weight: number;
  FontFamily: string;
  BorderType: string;
  ForeColor: string;
  FontSize: number;
  BarHeight: number;
  ShowCheckSum: boolean;
  ShowText: boolean;
  ShowBorder: boolean;
  IsActive?: boolean;
  CreatedBy?: string;
  CreatedOn?: string;
  ModifiedBy?: string;
  ModifiedOn?: string;
}

export interface LabelProduct {
  ProductCode: string;
  ProductName: string;
  Barcode: string;
  CompanyName: string;
  Description: string;
  Price: number;
  Weight: number;
  Unit?: string;
}

export interface BarcodeLabelDataResponse {
  companyId: number;
  companyName: string;
  productId: string;
  barcode: string;
  productName: string;
  categoryName: string;
  unit: string;
  retailPrice: number;
  currency: string;
  formattedPrice: string;
  vatRate: number;
  isTaxExempt: boolean;
}

export const DEFAULT_LABEL_CONFIG: LabelModel = {
  BarcodeType: 'CODE128',
  ProductCode: '',
  Barcode: '',
  CompanyName: '',
  TopTextDescription: '',
  Currency: 'SAR',
  Price: 0,
  Weight: 0,
  FontFamily: 'Verdana',
  BorderType: 'Solid',
  ForeColor: 'Black',
  FontSize: 12,
  BarHeight: 55,
  ShowCheckSum: false,
  ShowText: true,
  ShowBorder: true,
};

export const labelService = {
  getProducts: async (companyId?: string | number | null): Promise<LabelProduct[]> => {
    try {
      const stocks = await stockService.getStocks(companyId);
      if (Array.isArray(stocks)) {
        return stocks.map((item) => ({
          ProductCode: item.productId || String(item.id || ''),
          ProductName: item.productName || '',
          Barcode: item.barcode || item.productId || String(item.id || ''),
          CompanyName: item.supplierName || item.supplier?.companyName || item.supplier?.name || '',
          Description: `${item.productName || ''}${item.units ? ` (${item.units})` : ''}`,
          Price: Number(item.retailPrice ?? item.costPrice ?? 0),
          Weight: 0,
          Unit: item.units,
        }));
      }
    } catch (e) {
      console.error('Failed to fetch stocks for barcode label:', e);
    }
    return [];
  },

  getLabelData: async (
    code: string,
    companyId?: string | number | null
  ): Promise<BarcodeLabelDataResponse> => {
    const clean = code.trim();
    if (!clean) {
      throw new Error('Barcode or product code is required.');
    }
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.BARCODE.LABEL_DATA, {
      params: {
        code: clean,
        ...(currentCompId ? { companyId: Number(currentCompId) } : {}),
      },
    });
    return (response.data as any)?.data ?? (response.data as any)?.result ?? response.data;
  },
};
