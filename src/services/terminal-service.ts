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

export interface TerminalLocation {
  id?: number | string;
  companyId?: number;
  shopId?: string;
  companyName?: string;
  branchName: string;
  address: string;
  phone: string;
  fax?: string;
  email?: string;
  web?: string;
  vatregino?: string;
  tax1Name?: string;
  tax2Name?: string;
  tax3Name?: string;
  currencySign?: string;
  footerMsg?: string;
  status?: string;
}

export const terminalService = {
  getTerminalLocation: async (
    id?: string | number,
    companyId?: number | string | null
  ): Promise<TerminalLocation | null> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.TERMINAL.GET_ALL(currentCompId));
    const data = response.data;
    if (!data) return null;

    let items: TerminalLocation[] = [];
    if (Array.isArray(data)) {
      items = data;
    } else if (typeof data === 'object') {
      if (Array.isArray(data.items)) items = data.items;
      else if (Array.isArray(data.data)) items = data.data;
      else if (Array.isArray(data.result)) items = data.result;
      else items = [data];
    }

    if (items.length === 0) return null;

    if (id) {
      const targetId = String(id);
      return (
        items.find((item) => String(item.id) === targetId || String(item.shopId) === targetId) ||
        null
      );
    }

    return items[0] || null;
  },

  getTerminals: async (companyId?: number | string | null): Promise<TerminalLocation[]> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    const response = await axiosInstance.get(ENDPOINTS.TERMINAL.GET_ALL(currentCompId));
    const data = response.data;
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (typeof data === 'object') {
      if (Array.isArray(data.items)) return data.items;
      if (Array.isArray(data.data)) return data.data;
      if (Array.isArray(data.result)) return data.result;
      return [data];
    }
    return [];
  },

  saveTerminalLocation: async (payload: TerminalLocation): Promise<TerminalLocation> => {
    const currentCompId = payload.companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? Number(currentCompId) : undefined,
    };
    const response = await axiosInstance.post(
      ENDPOINTS.TERMINAL.CREATE_OR_UPDATE(currentCompId),
      finalPayload
    );
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  updateTerminalLocation: async (
    id: string | number,
    payload: TerminalLocation
  ): Promise<TerminalLocation> => {
    const currentCompId = payload.companyId ?? localStorage.getItem('companyId');
    const finalPayload = {
      ...payload,
      companyId: currentCompId ? Number(currentCompId) : undefined,
    };
    const response = await axiosInstance.put(
      ENDPOINTS.TERMINAL.UPDATE(id, currentCompId),
      finalPayload
    );
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  getTerminalById: async (
    id: string | number,
    companyId?: number | string | null
  ): Promise<TerminalLocation | null> => terminalService.getTerminalLocation(id, companyId),

  createTerminal: async (payload: TerminalLocation): Promise<TerminalLocation> =>
    terminalService.saveTerminalLocation(payload),

  updateTerminal: async (
    id: string | number,
    payload: TerminalLocation
  ): Promise<TerminalLocation> => terminalService.updateTerminalLocation(id, payload),

  deleteTerminal: async (
    id: string | number,
    companyId?: number | string | null
  ): Promise<void> => terminalService.deleteTerminalLocation(id, companyId),

  deleteTerminalLocation: async (
    id: string | number,
    companyId?: number | string | null
  ): Promise<void> => {
    const currentCompId = companyId ?? localStorage.getItem('companyId');
    await axiosInstance.delete(ENDPOINTS.TERMINAL.DELETE(id, currentCompId));
  },
};

export default terminalService;
