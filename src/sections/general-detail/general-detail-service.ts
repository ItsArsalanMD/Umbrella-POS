import axiosInstance from 'src/utils/axios';

import type {
  GeneralDetail,
  GeneralDetailFormData,
} from './general-detail-type';

export const getGeneralDetails = async (
  companyId: number,
  params?: {
    generalId?: number;
    parentId?: number;
    includeInactive?: boolean;
    search?: string;
  }
): Promise<GeneralDetail[]> => {
  const response = await axiosInstance.get(
    `/api/GeneralDetail/${companyId}`,
    {
      params,
    }
  );

  const data = response.data?.data ?? response.data?.result ?? response.data;
  return Array.isArray(data) ? data : [];
};

export const getGeneralDetailById = async (
  id: number,
  companyId: number
): Promise<GeneralDetail> => {
  const response = await axiosInstance.get(
    `/api/GeneralDetail/${id}/${companyId}`
  );

  return response.data;
};

export const createGeneralDetail = async (
  companyId: number,
  data: GeneralDetailFormData
): Promise<GeneralDetail> => {
  const response = await axiosInstance.post(
    `/api/GeneralDetail/${companyId}`,
    data
  );

  return response.data;
};

export const updateGeneralDetail = async (
  id: number,
  companyId: number,
  data: GeneralDetailFormData
): Promise<GeneralDetail> => {
  const response = await axiosInstance.put(
    `/api/GeneralDetail/${id}/${companyId}`,
    data
  );

  return response.data;
};

export const deleteGeneralDetail = async (
  id: number,
  companyId: number
): Promise<void> => {
  await axiosInstance.delete(
    `/api/GeneralDetail/${id}/${companyId}`
  );
};