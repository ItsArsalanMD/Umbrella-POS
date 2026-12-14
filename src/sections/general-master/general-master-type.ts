export interface GeneralMaster {
  id: number;
  code: string;
  name: string;
  description: string;
  parentId: number;
  usedFor: string;
  isActive: boolean;
}

export interface GeneralMasterRequest {
  code: string;
  name: string;
  description: string;
  parentId: number;
  usedFor: string;
  isActive: boolean;
}
