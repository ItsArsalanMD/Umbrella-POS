export type GeneralDetail = {
  id?: number;
  generalId: number;
  code: string;
  name: string;
  parentId: number;
  companyId: number;
  isActive: boolean;
};

export type GeneralDetailFormData = {
  generalId: number;
  code: string;
  name: string;
  parentId: number;
  companyId: number;
  isActive: boolean;
};