import axiosInstance from 'src/utils/axios';

import type { GeneralMaster, GeneralMasterRequest } from './general-master-type';

const unwrapResponse = <T,>(response: any): T =>
  response?.data?.data ?? response?.data ?? response;

export const generalMasterService = {
  async getAll(params?: {
  includeInactive?: boolean;
  parentId?: number;
  code?: string;
  search?: string;
  includeDetails?: boolean;
  companyId?: number;
}): Promise<GeneralMaster[]> {
  const response = await axiosInstance.get('/api/GeneralMaster', {
    params: {
      includeInactive: params?.includeInactive ?? false,

      ...(params?.parentId !== undefined && {
        parentId: params.parentId,
      }),

      ...(params?.code && {
        code: params.code,
      }),

      ...(params?.search && {
        search: params.search,
      }),

      ...(params?.includeDetails !== undefined && {
        includeDetails: params.includeDetails,
      }),

      ...(params?.companyId !== undefined && {
        companyId: params.companyId,
      }),
    },
  });

  const data = unwrapResponse<any>(response);

  if (Array.isArray(data)) {
    return data;
  }

  return data?.items ?? data?.results ?? [];
},

  async getById(id: number): Promise<GeneralMaster> {
    const response = await axiosInstance.get(`/api/GeneralMaster/${id}`);

    return unwrapResponse<GeneralMaster>(response);
  },

  async create(data: GeneralMasterRequest): Promise<GeneralMaster> {
    const response = await axiosInstance.post('/api/GeneralMaster', data);

    return unwrapResponse<GeneralMaster>(response);
  },

  async update(
    id: number,
    data: GeneralMasterRequest
  ): Promise<GeneralMaster> {
    const response = await axiosInstance.put(
      `/api/GeneralMaster/${id}`,
      data
    );

    return unwrapResponse<GeneralMaster>(response);
  },

  async patch(
    id: number,
    data: Partial<GeneralMasterRequest>
  ): Promise<GeneralMaster> {
    const response = await axiosInstance.patch(
      `/api/GeneralMaster/${id}`,
      data
    );

    return unwrapResponse<GeneralMaster>(response);
  },

  async delete(id: number): Promise<void> {
    await axiosInstance.delete(`/api/GeneralMaster/${id}`);
  },
};