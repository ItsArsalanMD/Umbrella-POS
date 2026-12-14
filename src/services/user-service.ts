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

export interface UserRecord {
  id: string | number;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role?: string;
  roleId?: string | number;
  avatarUrl?: string;
  companyId?: string | number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password?: string;
  role?: string;
  roleId?: string | number;
  companyId?: string | number;
  avatarUrl?: string;
  isActive?: boolean;
}

export interface RoleRecord {
  id: string | number;
  roleName: string;
  description?: string;
  permissions?: string[];
  userCount?: number;
  isActive: boolean;
  createdOn?: string;
}

export interface RolePayload {
  roleName: string;
  description?: string;
  permissions?: string[];
  companyId?: string | number;
  isActive?: boolean;
}

export interface AssignRolePayload {
  userId: string | number;
  roleId?: string | number;
  roleName?: string;
}

export interface CompanyOption {
  id: string | number;
  companyName: string;
  code?: string;
  email?: string;
  phone?: string;
  city?: string;
  country?: string;
  address?: string;
  logoUrl?: string;
}

import { companyService } from './company-service';

// ----------------------------------------------------------------------

export function isValidCompanyId(id?: string | number | null): boolean {
  if (id === undefined || id === null) return false;
  const str = String(id).trim();
  if (
    !str ||
    str === '0' ||
    str === 'null' ||
    str === 'undefined' ||
    str === 'NaN' ||
    str === 'All'
  ) {
    return false;
  }
  const num = Number(str);
  return !Number.isNaN(num) && num > 0;
}

export function isValidRoleId(id?: string | number | null): boolean {
  if (id === undefined || id === null) return false;
  const str = String(id).trim();
  if (
    !str ||
    str === '0' ||
    str === 'null' ||
    str === 'undefined' ||
    str === 'NaN' ||
    str === 'All' ||
    str.toLowerCase() === 'all'
  ) {
    return false;
  }
  const num = Number(str);
  return !Number.isNaN(num) && num > 0;
}

export function unwrapData<T = any>(response: any, fallback: T): T {
  if (!response) return fallback;
  const body = response.data !== undefined ? response.data : response;
  if (body?.data !== undefined) return body.data;
  if (body?.result !== undefined) return body.result;
  if (body?.items !== undefined) return body.items;
  return body !== undefined ? body : fallback;
}

export const userService = {
  // --- User Operations ---

  getUsers: async (
    companyId?: string | number | null,
    roleId?: string | number | null
  ): Promise<UserRecord[]> => {
    let targetCompanyId = companyId;
    if (!isValidCompanyId(targetCompanyId)) {
      const stored = typeof window !== 'undefined' ? localStorage.getItem('companyId') : null;
      if (isValidCompanyId(stored)) {
        targetCompanyId = stored;
      } else {
        return [];
      }
    }

    const compIdNum = Number(targetCompanyId);
    if (!compIdNum || compIdNum <= 0) {
      return [];
    }

    // 1. Specific Role ID provided (numeric ID > 0)
    if (isValidRoleId(roleId)) {
      const numericRoleId = Number(roleId);
      const response = await axiosInstance.get(ENDPOINTS.USER.LIST(compIdNum), {
        params: { roleId: numericRoleId },
      });
      const raw = response.data?.data ?? response.data?.result ?? response.data ?? [];
      const items = Array.isArray(raw) ? raw : (raw?.items ?? raw?.data ?? raw?.result ?? []);
      if (!Array.isArray(items)) return [];
      return items.map((u: any) => ({
        ...u,
        companyId: u.companyId ?? compIdNum,
        roleId: u.roleId ?? numericRoleId,
      }));
    }

    // 2. If a role name was passed instead of numeric ID (e.g., 'EntityAdmin', 'Staff')
    if (typeof roleId === 'string' && roleId.trim() && roleId.trim().toLowerCase() !== 'all') {
      try {
        const roles = await userService.getRoles();
        const matched = roles.find(
          (r) => r.roleName.toLowerCase() === roleId.trim().toLowerCase()
        );
        if (matched && isValidRoleId(matched.id)) {
          const numericRoleId = Number(matched.id);
          const response = await axiosInstance.get(ENDPOINTS.USER.LIST(compIdNum), {
            params: { roleId: numericRoleId },
          });
          const raw = response.data?.data ?? response.data?.result ?? response.data ?? [];
          const items = Array.isArray(raw) ? raw : (raw?.items ?? raw?.data ?? raw?.result ?? []);
          if (!Array.isArray(items)) return [];
          return items.map((u: any) => ({
            ...u,
            companyId: u.companyId ?? compIdNum,
            roleId: u.roleId ?? numericRoleId,
          }));
        }
      } catch {
        // Fallback to querying all roles
      }
    }

    // 3. "All Roles" / unspecified roleId:
    // Backend requires roleId query parameter, so get available role IDs from GET /api/Users/assignable-roles
    // and query users for each roleId, then merge results without duplicates.
    let rolesToQuery: number[] = [];
    try {
      const assignableRoles = await userService.getRoles();
      rolesToQuery = assignableRoles
        .map((r) => r.id)
        .filter((id) => isValidRoleId(id))
        .map((id) => Number(id));
    } catch {
      rolesToQuery = [];
    }

    if (rolesToQuery.length === 0) {
      // Fallback default role IDs (1: SuperAdmin, 2: EntityAdmin, 3: Staff)
      rolesToQuery = [1, 2, 3];
    }

    const results = await Promise.allSettled(
      rolesToQuery.map((rId) =>
        axiosInstance.get(ENDPOINTS.USER.LIST(compIdNum), {
          params: { roleId: rId },
        })
      )
    );

    // If all requests failed, throw the first rejection to expose the real error message
    const rejected = results.filter((res): res is PromiseRejectedResult => res.status === 'rejected');
    if (rejected.length === results.length && results.length > 0) {
      throw rejected[0].reason;
    }

    const allItems: any[] = [];
    results.forEach((res, idx) => {
      if (res.status === 'fulfilled') {
        const currentRoleId = rolesToQuery[idx];
        const raw = res.value.data?.data ?? res.value.data?.result ?? res.value.data ?? [];
        const items = Array.isArray(raw) ? raw : (raw?.items ?? raw?.data ?? raw?.result ?? []);
        if (Array.isArray(items)) {
          items.forEach((item: any) => {
            allItems.push({
              ...item,
              companyId: item.companyId ?? compIdNum,
              roleId: item.roleId ?? currentRoleId,
            });
          });
        }
      }
    });

    // Deduplicate by user ID
    const seen = new Set<string>();
    const deduped: any[] = [];
    allItems.forEach((item) => {
      const id = String(
        item.id ??
          item.userId ??
          item.Id ??
          item._id ??
          item.uuid ??
          item.email ??
          item.Email ??
          Math.random()
      );
      if (!seen.has(id)) {
        seen.add(id);
        deduped.push(item);
      }
    });

    return deduped;
  },

  getUserById: async (
    id: string | number,
    companyId?: string | number | null
  ): Promise<UserRecord> => {
    let targetCompanyId = companyId;
    if (!isValidCompanyId(targetCompanyId)) {
      const stored = typeof window !== 'undefined' ? localStorage.getItem('companyId') : null;
      targetCompanyId = isValidCompanyId(stored) ? stored : 1;
    }
    const response = await axiosInstance.get(ENDPOINTS.USER.DETAILS(id, targetCompanyId!));
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  createUser: async (payload: UserPayload): Promise<UserRecord> => {
    let targetCompanyId: string | number = 1;
    if (isValidCompanyId(payload.companyId)) {
      targetCompanyId = payload.companyId!;
    } else {
      const stored = typeof window !== 'undefined' ? localStorage.getItem('companyId') : null;
      if (isValidCompanyId(stored)) {
        targetCompanyId = stored!;
      }
    }

    const numCompanyId = isValidCompanyId(targetCompanyId) ? Number(targetCompanyId) : targetCompanyId;

    const finalPayload: Record<string, any> = {
      ...payload,
      companyId: numCompanyId,
    };

    if (
      finalPayload.avatarUrl === undefined ||
      finalPayload.avatarUrl === null ||
      (typeof finalPayload.avatarUrl === 'string' && !finalPayload.avatarUrl.trim())
    ) {
      delete finalPayload.avatarUrl;
    }

    const response = await axiosInstance.post(
      ENDPOINTS.USER.CREATE(targetCompanyId),
      finalPayload
    );
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  updateUser: async (id: string | number, payload: Partial<UserPayload>): Promise<UserRecord> => {
    let targetCompanyId: string | number = 1;
    if (isValidCompanyId(payload.companyId)) {
      targetCompanyId = payload.companyId!;
    } else {
      const stored = typeof window !== 'undefined' ? localStorage.getItem('companyId') : null;
      if (isValidCompanyId(stored)) {
        targetCompanyId = stored!;
      }
    }

    const numCompanyId = isValidCompanyId(targetCompanyId) ? Number(targetCompanyId) : targetCompanyId;
    const numId = !Number.isNaN(Number(id)) ? Number(id) : id;

    const finalPayload: Record<string, any> = {
      id: numId,
      ...payload,
      companyId: numCompanyId,
    };

    if (
      finalPayload.avatarUrl === undefined ||
      finalPayload.avatarUrl === null ||
      (typeof finalPayload.avatarUrl === 'string' && !finalPayload.avatarUrl.trim())
    ) {
      delete finalPayload.avatarUrl;
    }

    const response = await axiosInstance.put(
      ENDPOINTS.USER.UPDATE(id, targetCompanyId),
      finalPayload
    );
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  deleteUser: async (
    id: string | number,
    companyId?: string | number | null
  ): Promise<void> => {
    let targetCompanyId = companyId;
    if (!isValidCompanyId(targetCompanyId)) {
      const stored = typeof window !== 'undefined' ? localStorage.getItem('companyId') : null;
      targetCompanyId = isValidCompanyId(stored) ? stored : 1;
    }
    await axiosInstance.delete(ENDPOINTS.USER.DELETE(id, targetCompanyId!));
  },

  assignRole: async (payload: AssignRolePayload): Promise<any> => {
    const response = await axiosInstance.post(ENDPOINTS.USER.ASSIGN_ROLE, payload);
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  getAssignableCompanies: async (): Promise<CompanyOption[]> => {
    try {
      const response = await axiosInstance.get(ENDPOINTS.USER.ASSIGNABLE_COMPANIES);
      const raw = response.data?.data ?? response.data?.result ?? response.data ?? [];
      const list = Array.isArray(raw) ? raw : (raw?.items ?? raw?.companies ?? []);
      if (Array.isArray(list) && list.length > 0) {
        return list.map((c: any) => ({
          id: c.companyId ?? c.CompanyId ?? c.id ?? c.Id ?? '',
          companyName: c.companyName ?? c.CompanyName ?? c.name ?? c.Name ?? '',
          code: c.code ?? c.Code,
          email: c.email ?? c.Email,
          phone: c.phone ?? c.Phone,
          city: c.city ?? c.City,
          country: c.country ?? c.Country,
          address: c.address ?? c.Address,
          logoUrl: c.logoUrl ?? c.LogoUrl,
        }));
      }
    } catch {
      // fallback to companyService
    }

    const list = await companyService.getCompanies();
    return (list || []).map((c: any) => ({
      id: c.companyId ?? c.CompanyId ?? c.id ?? c.Id ?? '',
      companyName: c.companyName ?? c.CompanyName ?? c.name ?? c.Name ?? '',
      code: c.code ?? c.Code,
      email: c.email ?? c.Email,
      phone: c.phone ?? c.Phone,
      city: c.city ?? c.City,
      country: c.country ?? c.Country,
      address: c.address ?? c.Address,
      logoUrl: c.logoUrl ?? c.LogoUrl,
    }));
  },

  getProfile: async (): Promise<any> => {
    const response = await axiosInstance.get(ENDPOINTS.USER.PROFILE);
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  updateProfile: async (payload: any): Promise<any> => {
    const response = await axiosInstance.put(ENDPOINTS.USER.UPDATE_PROFILE, payload);
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  // --- Role Operations (integrated into User Service) ---

  getRoles: async (): Promise<RoleRecord[]> => {
    const response = await axiosInstance.get(ENDPOINTS.USER.ASSIGNABLE_ROLES);
    const rawData = response.data?.data ?? response.data?.result ?? response.data ?? [];
    const items = Array.isArray(rawData)
      ? rawData
      : (rawData?.items ?? rawData?.roles ?? rawData?.data ?? rawData?.result ?? []);
    if (!Array.isArray(items)) return [];

    return items
      .map((r: any, idx: number) => {
        if (typeof r === 'string') {
          return {
            id: String(idx + 1),
            roleName: r.trim(),
            description: r.trim(),
            isActive: true,
          };
        }
        const id = String(r.id ?? r.Id ?? r.roleId ?? r.RoleId ?? r.value ?? r.key ?? idx + 1);
        const roleName = String(
          r.roleName ?? r.RoleName ?? r.name ?? r.Name ?? r.label ?? r.text ?? r.title ?? ''
        ).trim();
        const isActive =
          r.isActive !== undefined
            ? Boolean(r.isActive)
            : r.IsActive !== undefined
              ? Boolean(r.IsActive)
              : r.status
                ? r.status === 'Active'
                : true;

        return {
          id,
          roleName: roleName || `Role ${id}`,
          description: r.description ?? r.Description ?? '',
          isActive,
          permissions: r.permissions ?? r.Permissions,
          userCount: r.userCount ?? r.UserCount,
          createdOn: r.createdOn ?? r.CreatedOn,
        };
      })
      .filter((r) => r.isActive && r.roleName && r.id);
  },

  getRoleById: async (
    id: string | number,
    companyId?: string | number | null
  ): Promise<RoleRecord> => {
    const params = isValidCompanyId(companyId) ? { companyId: Number(companyId) } : undefined;
    const response = await axiosInstance.get(ENDPOINTS.ROLE.DETAILS(id), { params });
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  createRole: async (payload: RolePayload): Promise<RoleRecord> => {
    const currentCompId = isValidCompanyId(payload.companyId) ? Number(payload.companyId) : undefined;
    const finalPayload = {
      ...payload,
      companyId: currentCompId !== undefined ? currentCompId : payload.companyId,
    };
    try {
      const response = await axiosInstance.post(ENDPOINTS.ROLE.CREATE, finalPayload);
      return response.data?.data ?? response.data?.result ?? response.data;
    } catch (err: any) {
      if (err?.response?.status === 404) {
        const response = await axiosInstance.post(ENDPOINTS.ROLE.LIST, finalPayload);
        return response.data?.data ?? response.data?.result ?? response.data;
      }
      throw err;
    }
  },

  updateRole: async (id: string | number, payload: Partial<RolePayload>): Promise<RoleRecord> => {
    const currentCompId = isValidCompanyId(payload.companyId) ? Number(payload.companyId) : undefined;
    const finalPayload = {
      ...payload,
      companyId: currentCompId !== undefined ? currentCompId : payload.companyId,
    };
    const response = await axiosInstance.put(ENDPOINTS.ROLE.UPDATE(id), finalPayload);
    return response.data?.data ?? response.data?.result ?? response.data;
  },

  deleteRole: async (
    id: string | number,
    companyId?: string | number | null
  ): Promise<void> => {
    const params = isValidCompanyId(companyId) ? { companyId: Number(companyId) } : undefined;
    await axiosInstance.delete(ENDPOINTS.ROLE.DELETE(id), { params });
  },

  updateRolePermissions: async (
    id: string | number,
    permissions: any,
    companyId?: string | number | null
  ): Promise<any> => {
    const params = isValidCompanyId(companyId) ? { companyId: Number(companyId) } : undefined;
    const response = await axiosInstance.put(
      ENDPOINTS.ROLE.UPDATE_PERMISSIONS(id),
      { permissions },
      { params }
    );
    return response.data?.data ?? response.data?.result ?? response.data;
  },
};

// Also export as default and export roleService as alias
export const roleService = {
  getRoles: userService.getRoles,
  getRoleById: userService.getRoleById,
  createRole: userService.createRole,
  updateRole: userService.updateRole,
  deleteRole: userService.deleteRole,
  updateRolePermissions: userService.updateRolePermissions,
};

export default userService;
