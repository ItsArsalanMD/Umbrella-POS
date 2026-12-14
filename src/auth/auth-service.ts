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
import axios from 'axios';

import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';

import { CONFIG } from 'src/config-global';

// ----------------------------------------------------------------------

export const PERMISSION_KEYS = {
  POS_SELL: 'pos.sell',
  POS_REFUND: 'pos.refund',
  INVENTORY_MANAGE: 'inventory.manage',
  PURCHASE_MANAGE: 'purchase.manage',
  SUPPLIER_MANAGE: 'supplier.manage',
  EXPENSE_MANAGE: 'expense.manage',
  CUSTOMER_MANAGE: 'customer.manage',
  ACCOUNTING_MANAGE: 'accounting.manage',
  STORE_MANAGE: 'store.manage',
  ADMIN_USERS: 'admin.users',
  ADMIN_ROLES: 'admin.roles',
  ADMIN_ORG: 'admin.org',
  ADMIN_LICENSE: 'admin.license',
} as const;

export type PermissionKey = (typeof PERMISSION_KEYS)[keyof typeof PERMISSION_KEYS];

const PERMISSIONS_STORAGE_KEY = 'permissions';

/**
 * Preserves exact custom role names (e.g., "StoreSupervisor", "ShiftManager", "Cashier")
 * without ever collapsing custom roles to 'User'.
 */
export function normalizeRole(role: unknown): string {
  if (typeof role === 'string') {
    const trimmed = role.trim();
    if (trimmed) return trimmed;
  } else if (role && typeof role === 'object') {
    const obj = role as Record<string, unknown>;
    const candidate = obj.roleName ?? obj.RoleName ?? obj.name ?? obj.Name;
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
  }

  return '';
}

export function isSuperAdminRole(role: unknown): boolean {
  return normalizeRole(role).toLowerCase() === 'superadmin';
}

export function normalizePermissions(raw: unknown): string[] {
  let list: unknown[] = [];

  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string') {
    list = raw.split(',');
  }

  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of list) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      result.push(trimmed);
    }
  }

  return result;
}

function extractPermissionsFromPayload(data: any, user?: any): string[] {
  const candidates = [
    data?.permissions,
    data?.Permissions,
    data?.permissionKeys,
    data?.PermissionKeys,
    data?.result?.permissions,
    data?.result?.Permissions,
    user?.permissions,
    user?.Permissions,
    user?.permissionKeys,
    user?.PermissionKeys,
  ];

  for (const candidate of candidates) {
    if (candidate !== undefined && candidate !== null) {
      const normalized = normalizePermissions(candidate);
      if (normalized.length > 0 || Array.isArray(candidate)) {
        return normalized;
      }
    }
  }

  return [];
}

function normalizeUser(user: any) {
  if (!user || typeof user !== 'object') {
    return null;
  }

  const firstName = user.firstName ?? user.FirstName ?? user.first_name ?? '';
  const lastName = user.lastName ?? user.LastName ?? user.last_name ?? '';
  const fallbackName = `${firstName} ${lastName}`.trim();
  const name =
    user.name ??
    user.fullName ??
    user.displayName ??
    (fallbackName || user.email || user.Email || 'User');

  const rawCompanyId = user.companyId ?? user.CompanyId ?? user.shopId ?? user.ShopId;
  const companyId =
    rawCompanyId !== null && rawCompanyId !== undefined && rawCompanyId !== ''
      ? String(rawCompanyId)
      : localStorage.getItem('companyId') || '';

  const resolvedRole = normalizeRole(
    user.role ?? user.Role ?? user.roleName ?? user.RoleName ?? user.roles?.[0]
  );

  const permissions = extractPermissionsFromPayload(null, user);

  return {
    ...user,
    id: user.id ?? user.Id ?? user.userId ?? user._id ?? '',
    firstName,
    lastName,
    name,
    email: user.email ?? user.Email ?? user.username ?? '',
    role: resolvedRole,
    permissions,
    companyId,
    avatarUrl:
      user.avatarUrl ?? user.AvatarUrl ?? user.avatar ?? user.profileUrl ?? user.photoURL ?? '',
  };
}

function persistSession(
  accessToken: string | null,
  refreshToken: string | null,
  user: any,
  company?: any,
  permissions?: string[]
) {
  if (accessToken) {
    localStorage.setItem('accessToken', accessToken);
  } else {
    localStorage.removeItem('accessToken');
  }

  if (refreshToken) {
    localStorage.setItem('refreshToken', refreshToken);
  } else {
    localStorage.removeItem('refreshToken');
  }

  if (user) {
    localStorage.setItem('user', JSON.stringify(user));
  } else {
    localStorage.removeItem('user');
  }

  if (permissions !== undefined) {
    localStorage.setItem(PERMISSIONS_STORAGE_KEY, JSON.stringify(permissions));
  } else if (!user) {
    localStorage.removeItem(PERMISSIONS_STORAGE_KEY);
  }

  if (company) {
    localStorage.setItem('company', JSON.stringify(company));
  } else if (!user) {
    localStorage.removeItem('company');
  }

  const resolvedCompanyId =
    company?.id ??
    company?.companyId ??
    company?.CompanyId ??
    user?.companyId ??
    user?.CompanyId ??
    user?.shopId ??
    user?.ShopId;

  if (resolvedCompanyId !== null && resolvedCompanyId !== undefined && resolvedCompanyId !== '') {
    localStorage.setItem('companyId', String(resolvedCompanyId));
    localStorage.removeItem('id');
  } else if (!user) {
    localStorage.removeItem('companyId');
    localStorage.removeItem('id');
  }
}

export const authService = {
  login: async (credentials: { email: string; password: string }) => {
    const payloads = [
      {
        email: credentials.email,
        password: credentials.password,
        Email: credentials.email,
        PasswordHash: credentials.password,
        passwordHash: credentials.password,
      },
      {
        Email: credentials.email,
        PasswordHash: credentials.password,
      },
    ];

    let lastError: unknown;

    for (const payload of payloads) {
      try {
        const response = await axiosInstance.post(ENDPOINTS.AUTH.LOGIN, payload);
        const data = response.data ?? {};
        const accessToken =
          data.accessToken ??
          data.AccessToken ??
          data.token ??
          data.access_token ??
          data.jwt ??
          data.result?.token ??
          data.result?.AccessToken;
        const refreshToken =
          data.refreshToken ??
          data.RefreshToken ??
          data.refresh_token ??
          data.result?.refreshToken ??
          data.result?.RefreshToken;

        const rawUser =
          data.user ??
          data.User ??
          data.data ??
          data.result?.user ??
          data.result?.User ??
          data.result ??
          data;
        const user = normalizeUser(rawUser);

        let permissions = extractPermissionsFromPayload(data, rawUser);
        if (user && permissions.length > 0) {
          user.permissions = permissions;
        }

        let company = data.company ?? data.Company ?? data.result?.company ?? data.result?.Company;

        // Persist session initially to make tokens available
        persistSession(accessToken ?? null, refreshToken ?? null, user, company, permissions);

        // If login payload didn't carry permissions, hydrate from /api/Auth/me
        if (accessToken && permissions.length === 0) {
          const me = await authService.fetchMe(accessToken);
          if (me) {
            permissions = me.permissions;
            if (user) {
              user.permissions = permissions;
              if (me.role) user.role = me.role;
            }
            if (!company && me.company) {
              company = me.company;
            }
            persistSession(accessToken, refreshToken ?? null, user, company, permissions);
          }
        }

        if (!company && isSuperAdminRole(user?.role) && accessToken) {
          try {
            const companyResp = await axios.get(
              `${CONFIG.serverUrl}${ENDPOINTS.COMPANY.LIST.replace(/^\//, '')}`,
              {
                headers: { Authorization: `Bearer ${accessToken}` },
              }
            );
            const companyPayload =
              companyResp.data?.data ?? companyResp.data?.result ?? companyResp.data ?? [];
            const list = Array.isArray(companyPayload)
              ? companyPayload
              : (companyPayload.items ?? []);
            if (list.length > 0) {
              company = list[0];
              persistSession(accessToken, refreshToken ?? null, user, company, permissions);
            }
          } catch (err) {
            console.error('Failed to resolve SuperAdmin company context', err);
          }
        }

        if (accessToken || user) {
          return { accessToken, refreshToken, user, company, permissions };
        }
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError ?? 'Failed to sign in';
  },

  fetchMe: async (explicitToken?: string | null) => {
    const token = explicitToken ?? authService.getToken();
    if (!token) return null;

    try {
      const response = await axiosInstance.get(ENDPOINTS.AUTH.ME, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = response.data?.data ?? response.data?.result ?? response.data ?? {};
      const rawUser = data.user ?? data.User ?? data;
      const role = normalizeRole(
        data.roleName ??
          data.RoleName ??
          data.role ??
          data.Role ??
          rawUser?.roleName ??
          rawUser?.RoleName ??
          rawUser?.role ??
          rawUser?.Role
      );
      const permissions = extractPermissionsFromPayload(data, rawUser);
      const company = data.company ?? data.Company ?? null;

      return {
        user: normalizeUser(rawUser),
        role,
        permissions,
        company,
      };
    } catch {
      return null;
    }
  },

  register: async (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => {
    const response = await axiosInstance.post(ENDPOINTS.AUTH.REGISTER, {
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email,
      password: payload.password,
      passwordHash: payload.password,
      role: 'User',
    });
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    localStorage.removeItem(PERMISSIONS_STORAGE_KEY);
    localStorage.removeItem('company');
    localStorage.removeItem('companyId');
    localStorage.removeItem('id');
    window.location.href = '/sign-in';
  },

  getToken: () => localStorage.getItem('accessToken'),

  getRefreshToken: () => localStorage.getItem('refreshToken'),

  getStoredUser: () => {
    const storedUser = localStorage.getItem('user');
    try {
      return storedUser ? normalizeUser(JSON.parse(storedUser)) : null;
    } catch {
      return null;
    }
  },

  getStoredPermissions: (): string[] => {
    const stored = localStorage.getItem(PERMISSIONS_STORAGE_KEY);
    try {
      if (stored) {
        return normalizePermissions(JSON.parse(stored));
      }
    } catch {
      // fallback to user.permissions
    }
    const user = authService.getStoredUser();
    return normalizePermissions(user?.permissions);
  },

  setStoredPermissions: (permissions: string[]) => {
    const normalized = normalizePermissions(permissions);
    localStorage.setItem(PERMISSIONS_STORAGE_KEY, JSON.stringify(normalized));
    const user = authService.getStoredUser();
    if (user) {
      localStorage.setItem('user', JSON.stringify({ ...user, permissions: normalized }));
    }
  },

  getStoredCompanyId: (): string | null => localStorage.getItem('companyId'),

  getStoredCompany: (): any | null => {
    const stored = localStorage.getItem('company');
    try {
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },

  setStoredCompanyId: (companyId: string | number | null) => {
    if (companyId !== null && companyId !== undefined && companyId !== '') {
      localStorage.setItem('companyId', String(companyId));
    } else {
      localStorage.removeItem('companyId');
    }
  },

  setStoredCompany: (company: any) => {
    if (company) {
      localStorage.setItem('company', JSON.stringify(company));
      const compId = company.id ?? company.companyId ?? company.CompanyId;
      if (compId !== null && compId !== undefined && compId !== '') {
        localStorage.setItem('companyId', String(compId));
      }
      const compCurrency = company.currency ?? company.Currency;
      if (typeof compCurrency === 'string' && compCurrency.trim()) {
        localStorage.setItem('app_currency', compCurrency.trim().toUpperCase());
      }
    } else {
      localStorage.removeItem('company');
    }
  },

  isAuthenticated: () => !!localStorage.getItem('accessToken'),

  forgotPasswordVerifyEmail: async (email: string): Promise<void> => {
    await axiosInstance.post(ENDPOINTS.AUTH.FORGOT_PASSWORD_VERIFY_EMAIL, { email });
  },

  forgotPasswordResetPassword: async (payload: {
    email: string;
    newPassword: string;
    confirmNewPassword: string;
  }): Promise<void> => {
    await axiosInstance.post(ENDPOINTS.AUTH.FORGOT_PASSWORD_RESET, payload);
  },

  refreshAccessToken: async () => {
    const refreshToken = authService.getRefreshToken();

    if (!refreshToken) {
      authService.logout();
      return null;
    }

    try {
      const endpointUrl = `${CONFIG.serverUrl}${ENDPOINTS.AUTH.REFRESH.replace(/^\//, '')}`;
      const response = await axios.post(
        `${endpointUrl}?refreshToken=${encodeURIComponent(refreshToken)}`,
        { refreshToken }
      );
      const nextToken =
        response.data?.accessToken ??
        response.data?.AccessToken ??
        response.data?.token ??
        response.data?.access_token;

      if (nextToken) {
        localStorage.setItem('accessToken', nextToken);
        return nextToken;
      }
    } catch {
      authService.logout();
    }

    return null;
  },
};
