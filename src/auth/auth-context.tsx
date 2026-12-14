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
import { Navigate, useLocation } from 'react-router-dom';
import { useMemo, useState, useEffect, useContext, useCallback, createContext } from 'react';

import {
  authService,
  normalizeRole,
  isSuperAdminRole,
  normalizePermissions,
} from './auth-service';

// ----------------------------------------------------------------------

export type AuthUser = {
  id?: string | number;
  firstName?: string;
  lastName?: string;
  name?: string;
  email?: string;
  role?: string;
  permissions?: string[];
  companyId?: string | number;
  [key: string]: any;
};

export type StorageVariables = {
  role: string;
  permissions: string[];
  companyId: string | null;
  token: string | null;
  user: AuthUser | null;
  company: any | null;
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
  clear: () => void;
};

export type AuthContextValue = {
  // Direct variable names accessible on every page
  role: string;
  permissions: string[];
  isSuperAdmin: boolean;
  hasPermission: (key: string) => boolean;
  hasAnyPermission: (keys: string[]) => boolean;
  refreshPermissions: () => Promise<string[]>;
  companyId: string | null;
  company: any | null;
  currentUser: AuthUser | null;
  user: AuthUser | null;
  token: string | null;

  // LocalStorage helper & variable mirror
  localStorage: StorageVariables;
  storage: StorageVariables;

  // Setters for reactive updates
  setCompanyId: (id: string | number | null) => void;
  setRole: (role: string) => void;
  setCompany: (company: any) => void;

  // Status & Auth methods
  isAuthenticated: boolean;
  isHydrated: boolean;
  login: (credentials: { email: string; password: string }) => Promise<{
    accessToken?: string | null;
    refreshToken?: string | null;
    user: AuthUser | null;
    company?: any;
    permissions?: string[];
  }>;
  logout: () => void;
  refreshSession: () => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() =>
    authService.getStoredUser()
  );
  const [token, setToken] = useState<string | null>(() => authService.getToken());
  const [role, setRoleState] = useState<string>(() => {
    const user = authService.getStoredUser();
    return normalizeRole(user?.role);
  });
  const [permissions, setPermissionsState] = useState<string[]>(() =>
    authService.getStoredPermissions()
  );
  const [companyId, setCompanyIdState] = useState<string | null>(
    () =>
      authService.getStoredCompanyId() ||
      (authService.getStoredUser()?.companyId
        ? String(authService.getStoredUser()?.companyId)
        : null)
  );
  const [company, setCompanyState] = useState<any | null>(() => authService.getStoredCompany());
  const isHydrated = true;

  const isSuperAdmin = useMemo(() => isSuperAdminRole(role), [role]);

  const refreshPermissions = useCallback(async (): Promise<string[]> => {
    const me = await authService.fetchMe();
    if (!me) {
      return authService.getStoredPermissions();
    }

    const nextPerms = normalizePermissions(me.permissions);
    setPermissionsState(nextPerms);
    authService.setStoredPermissions(nextPerms);

    if (me.role) {
      setRoleState(me.role);
    }
    if (me.user) {
      setCurrentUser((prev) => {
        const merged = { ...(prev ?? {}), ...me.user, permissions: nextPerms };
        localStorage.setItem('user', JSON.stringify(merged));
        return merged;
      });
    }
    if (me.company) {
      authService.setStoredCompany(me.company);
      setCompanyState(me.company);
    }

    return nextPerms;
  }, []);

  // Hydrate fresh role/permissions from /api/Auth/me when authenticated
  useEffect(() => {
    if (token && currentUser) {
      refreshPermissions().catch(() => {
        // Ignore silent background hydration errors
      });
    }
  }, [token, refreshPermissions]); // eslint-disable-line react-hooks/exhaustive-deps

  // Synchronize state when localStorage changes across tabs or externally
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'companyId') {
        setCompanyIdState(e.newValue);
      } else if (e.key === 'user') {
        const user = authService.getStoredUser();
        setCurrentUser(user);
        setRoleState(normalizeRole(user?.role));
        if (user?.permissions) {
          setPermissionsState(normalizePermissions(user.permissions));
        }
        if (!localStorage.getItem('companyId') && user?.companyId) {
          setCompanyIdState(String(user.companyId));
        }
      } else if (e.key === 'permissions') {
        setPermissionsState(authService.getStoredPermissions());
      } else if (e.key === 'accessToken') {
        setToken(e.newValue);
      } else if (e.key === 'company') {
        try {
          setCompanyState(e.newValue ? JSON.parse(e.newValue) : null);
        } catch {
          setCompanyState(null);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const hasPermission = useCallback(
    (key: string): boolean => {
      if (!key || !key.trim()) return true;
      if (isSuperAdmin) return true;
      const target = key.trim().toLowerCase();
      return permissions.some((p) => {
        const clean = p.trim().toLowerCase();
        return clean === '*' || clean === target;
      });
    },
    [isSuperAdmin, permissions]
  );

  const hasAnyPermission = useCallback(
    (keys: string[]): boolean => {
      if (!keys || keys.length === 0) return true;
      if (isSuperAdmin) return true;
      return keys.some((k) => hasPermission(k));
    },
    [isSuperAdmin, hasPermission]
  );

  const setCompanyId = useCallback((id: string | number | null) => {
    authService.setStoredCompanyId(id);
    setCompanyIdState(id !== null && id !== undefined && id !== '' ? String(id) : null);
  }, []);

  const setRole = useCallback((newRole: string) => {
    const normRole = normalizeRole(newRole);
    setRoleState(normRole);
    setCurrentUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, role: normRole };
      localStorage.setItem('user', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const setCompany = useCallback((newCompany: any) => {
    authService.setStoredCompany(newCompany);
    setCompanyState(newCompany);
    if (newCompany) {
      const id = newCompany.id ?? newCompany.companyId ?? newCompany.CompanyId;
      if (id !== undefined && id !== null) {
        setCompanyIdState(String(id));
      }
    }
  }, []);

  const login = useCallback(async (credentials: { email: string; password: string }) => {
    const result = await authService.login(credentials);
    const user = result.user;
    setCurrentUser(user);
    setToken(result.accessToken ?? null);
    const normRole = normalizeRole(user?.role);
    setRoleState(normRole);

    const nextPerms = normalizePermissions(result.permissions ?? user?.permissions);
    setPermissionsState(nextPerms);

    const activeCompanyId =
      result.company?.id ??
      result.company?.companyId ??
      result.company?.CompanyId ??
      user?.companyId ??
      authService.getStoredCompanyId();

    setCompanyIdState(activeCompanyId ? String(activeCompanyId) : null);
    setCompanyState(result.company ?? authService.getStoredCompany());
    return result;
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setCurrentUser(null);
    setToken(null);
    setRoleState('');
    setPermissionsState([]);
    setCompanyIdState(null);
    setCompanyState(null);
  }, []);

  const refreshSession = useCallback(async () => {
    const refreshedToken = await authService.refreshAccessToken();
    setToken(refreshedToken);
    return refreshedToken;
  }, []);

  const storageHelper = useMemo<StorageVariables>(
    () => ({
      role,
      permissions,
      companyId,
      token,
      user: currentUser,
      company,
      getItem: (key: string) => localStorage.getItem(key),
      setItem: (key: string, value: string) => localStorage.setItem(key, value),
      removeItem: (key: string) => localStorage.removeItem(key),
      clear: () => localStorage.clear(),
    }),
    [role, permissions, companyId, token, currentUser, company]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      currentUser,
      user: currentUser,
      token,
      role,
      permissions,
      isSuperAdmin,
      hasPermission,
      hasAnyPermission,
      refreshPermissions,
      companyId,
      company,
      localStorage: storageHelper,
      storage: storageHelper,
      setCompanyId,
      setRole,
      setCompany,
      isAuthenticated: Boolean(token && currentUser),
      isHydrated,
      login,
      logout,
      refreshSession,
    }),
    [
      currentUser,
      token,
      role,
      permissions,
      isSuperAdmin,
      hasPermission,
      hasAnyPermission,
      refreshPermissions,
      companyId,
      company,
      storageHelper,
      setCompanyId,
      setRole,
      setCompany,
      isHydrated,
      login,
      logout,
      refreshSession,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}

// Convenience aliases for use across all pages
export const useAppContext = useAuth;
export const useApp = useAuth;

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isHydrated } = useAuth();
  const location = useLocation();

  if (!isHydrated) {
    return null;
  }

  if (!isAuthenticated) {
    return <Navigate to="/sign-in" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}

export function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isHydrated } = useAuth();

  if (!isHydrated) {
    return null;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
