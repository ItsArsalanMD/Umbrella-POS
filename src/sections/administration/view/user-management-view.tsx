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
import * as yup from 'yup';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import TablePagination from '@mui/material/TablePagination';
import CircularProgress from '@mui/material/CircularProgress';

import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';

import { DashboardContent } from 'src/layouts/dashboard';
import { userService, isValidCompanyId } from 'src/services/user-service';
import { uploadService, getAppImageUrl } from 'src/services/uploadService';

import { Iconify } from 'src/components/iconify';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';
import { PERMISSION_KEYS } from 'src/auth/auth-service';
import { PermissionGuard } from 'src/auth/permission-guard';

// ----------------------------------------------------------------------

function getApiErrorMessage(err: any, fallback: string): string {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  const resData = err.response?.data;
  if (typeof resData === 'string' && resData.trim() !== '') {
    return resData;
  }
  if (resData && typeof resData === 'object') {
    if (resData.errors && typeof resData.errors === 'object') {
      const errorEntries = Object.entries(resData.errors);
      if (errorEntries.length > 0) {
        const errorStrings = errorEntries.map(([field, msgs]) => {
          const joinedMsgs = Array.isArray(msgs) ? msgs.join(', ') : String(msgs);
          return field ? `${field}: ${joinedMsgs}` : joinedMsgs;
        });
        return errorStrings.join('; ');
      }
    }
    if (resData.message) return resData.message;
    if (resData.title && resData.title !== 'One or more validation errors occurred.') {
      return resData.title;
    }
    if (resData.error) {
      return typeof resData.error === 'string' ? resData.error : JSON.stringify(resData.error);
    }
    if (resData.title) return resData.title;
  }
  if (err.message) return err.message;
  return fallback;
}

type UserRecord = {
  id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  email?: string;
  avatarUrl?: string;
  role?: string;
  roleId?: string;
  status?: string;
  createdAt?: string;
  companyId?: string;
};

type RoleOption = {
  id: string;
  roleName: string;
  description?: string;
  isActive?: boolean;
};

type CompanyOption = {
  companyId: string;
  companyName: string;
};

type FormValues = {
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl?: string;
  roleId: string;
  password?: string;
  confirmPassword?: string;
  companyId?: string;
};

function normalizeUserRecord(user: any): UserRecord {
  const firstName = user.firstName ?? user.FirstName ?? user.first_name ?? '';
  const lastName = user.lastName ?? user.LastName ?? user.last_name ?? '';
  const fallbackName = `${firstName} ${lastName}`.trim();
  const resolvedName = fallbackName || user.email || user.Email || user.username || 'User';
  const name = user.name ?? user.fullName ?? user.displayName ?? resolvedName;
  const rawRoleId = user.roleId ?? user.RoleId ?? user.role_id;
  const roleId =
    rawRoleId !== null && rawRoleId !== undefined && rawRoleId !== '' ? String(rawRoleId) : '';
  const rawCompanyId =
    user.companyId ?? user.CompanyId ?? user.company_id ?? user.shopId ?? user.ShopId;
  const companyId =
    rawCompanyId !== null && rawCompanyId !== undefined && rawCompanyId !== ''
      ? String(rawCompanyId)
      : '';

  const rawActive = user.isActive ?? user.IsActive ?? user.active ?? user.Active;
  const status = user.status ?? user.Status ?? (rawActive !== false ? 'Active' : 'Inactive');

  return {
    id: String(
      user.id ??
        user.userId ??
        user.Id ??
        user._id ??
        user.uuid ??
        `${user.email ?? 'user'}-${Math.random()}`
    ),
    firstName,
    lastName,
    name,
    email: user.email ?? user.Email ?? user.username ?? '',
    avatarUrl: user.avatarUrl ?? user.AvatarUrl ?? user.avatar ?? user.profileUrl ?? '',
    role: user.role ?? user.Role ?? user.roles?.[0] ?? user.roleName ?? user.RoleName ?? '',
    roleId,
    status,
    createdAt:
      user.createdAt ??
      user.created_at ??
      user.CreatedDate ??
      user.createdDate ??
      user.createdOn ??
      user.CreatedOn ??
      '',
    companyId,
  };
}

function normalizeCompanyOption(company: any): CompanyOption {
  const rawId =
    company.id ??
    company.Id ??
    company.companyId ??
    company.CompanyId ??
    company.code ??
    company.Code ??
    '';
  return {
    companyId: String(rawId),
    companyName:
      company.companyName ??
      company.CompanyName ??
      company.name ??
      company.Name ??
      (company.code ? `Company ${company.code}` : 'Company'),
  };
}

export function matchRole(
  userRole?: string,
  userRoleId?: string | number,
  availableRoles: RoleOption[] = []
): RoleOption | undefined {
  if (!availableRoles || availableRoles.length === 0) return undefined;

  if (userRoleId !== undefined && userRoleId !== null && String(userRoleId).trim() !== '') {
    const idStr = String(userRoleId).trim();
    const idMatch = availableRoles.find((r) => String(r.id) === idStr);
    if (idMatch) return idMatch;
  }

  if (userRole && userRole.trim()) {
    const cleanName = userRole.trim().toLowerCase();
    const exact = availableRoles.find((r) => r.roleName.toLowerCase() === cleanName);
    if (exact) return exact;
  }

  return undefined;
}

export function UserManagementView() {
  const {
    companyId,
    isSuperAdmin,
    hasPermission,
    hasAnyPermission,
    refreshPermissions,
  } = useAuth();

  const canManageUsers = isSuperAdmin || hasPermission(PERMISSION_KEYS.ADMIN_USERS);
  const canViewUsers =
    isSuperAdmin || hasAnyPermission([PERMISSION_KEYS.ADMIN_USERS, PERMISSION_KEYS.ADMIN_ORG]);
  const isTenantScoped = !isSuperAdmin;

  const [users, setUsers] = useState<UserRecord[]>([]);
  const [rolesList, setRolesList] = useState<RoleOption[]>([]);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [companyFilter, setCompanyFilter] = useState('All');
  const [openModal, setOpenModal] = useState(false);
  const [viewingUser, setViewingUser] = useState<UserRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editingUserOriginalRole, setEditingUserOriginalRole] = useState<string | null>(null);

  const getRoleDisplayName = useCallback(
    (user: UserRecord | null): string => {
      if (!user) return '—';
      const matched = matchRole(user.role, user.roleId, rolesList);
      if (matched?.roleName) return matched.roleName;
      if (user.role) return user.role;
      return '—';
    },
    [rolesList]
  );

  const availableFormRoles = useMemo(() => {
    if (isSuperAdmin) return rolesList;
    return rolesList.filter((r) => r.roleName.toLowerCase() !== 'superadmin');
  }, [isSuperAdmin, rolesList]);

  const availableFilterRoles = useMemo(() => {
    if (isSuperAdmin) return rolesList;
    return rolesList.filter((r) => r.roleName.toLowerCase() !== 'superadmin');
  }, [isSuperAdmin, rolesList]);

  const validationSchema = useMemo(
    () =>
      yup.object({
        firstName: yup.string().required('First name is required'),
        lastName: yup.string().required('Last name is required'),
        email: yup.string().email('Invalid email').required('Email is required'),
        roleId: yup.string().required('Role is required'),
        companyId: yup.string().when('roleId', {
          is: (roleVal: string) => {
            if (!isSuperAdmin) return false;
            const matchedRole = rolesList.find(
              (r) =>
                String(r.id) === String(roleVal) ||
                r.roleName.toLowerCase() === String(roleVal).toLowerCase()
            );
            return matchedRole?.roleName !== 'SuperAdmin';
          },
          then: (schema) => schema.optional(),
          otherwise: (schema) => schema.optional(),
        }),
        password: isEditMode
          ? yup.string().optional()
          : yup
              .string()
              .min(6, 'Password must be at least 6 characters')
              .required('Password is required'),
        confirmPassword: isEditMode
          ? yup.string().optional()
          : yup
              .string()
              .required('Please confirm your password')
              .oneOf([yup.ref('password')], 'Passwords must match'),
      }),
    [isEditMode, isSuperAdmin, rolesList]
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: yupResolver(validationSchema) as never,
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      roleId: '',
      companyId: '',
      password: '',
      confirmPassword: '',
    },
  });

  // Dynamically load assignable roles from /api/Users/assignable-roles (zero hardcoded 3-role arrays!)
  const fetchRoles = useCallback(async () => {
    try {
      const response = await axiosInstance.get(ENDPOINTS.USER.ASSIGNABLE_ROLES);
      const raw =
        response.data?.data ?? response.data?.result ?? response.data?.items ?? response.data ?? [];
      const normalizedRoles: RoleOption[] = (Array.isArray(raw) ? raw : [])
        .map((r: any) => ({
          id: String(r.id ?? r.Id ?? r.roleId ?? r.RoleId ?? ''),
          roleName: String(r.roleName ?? r.RoleName ?? r.name ?? r.Name ?? '').trim(),
          description: r.description ?? r.Description ?? '',
          isActive: r.isActive ?? r.IsActive ?? true,
        }))
        .filter((r: RoleOption) => r.id && r.roleName && r.isActive !== false);

      setRolesList(normalizedRoles);
    } catch (err: any) {
      setRolesList([]);
      setError(getApiErrorMessage(err, 'Failed to load assignable roles.'));
    }
  }, []);

  const fetchCompanies = useCallback(async () => {
    try {
      const list = await userService.getAssignableCompanies();
      const raw = Array.isArray(list)
        ? list
        : (list as any)?.data ?? (list as any)?.result ?? (list as any)?.items ?? [];
      const normalized = raw
        .map(normalizeCompanyOption)
        .filter((company: CompanyOption) => isValidCompanyId(company.companyId));
      setCompanies(normalized);
      return normalized;
    } catch {
      setCompanies([]);
      return [];
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const targetRoleId =
        roleFilter !== 'All' && !Number.isNaN(Number(roleFilter))
          ? Number(roleFilter)
          : undefined;

      if (isTenantScoped) {
        const targetCompId =
          companyId || (typeof window !== 'undefined' ? localStorage.getItem('companyId') : null);
        if (!isValidCompanyId(targetCompId)) {
          setUsers([]);
          return;
        }
        const response = await axiosInstance.get(ENDPOINTS.USER.LIST(Number(targetCompId)), {
          params: targetRoleId ? { roleId: targetRoleId } : undefined,
        });
        const raw =
          response.data?.data ?? response.data?.result ?? response.data?.items ?? response.data ?? [];
        const normalized = (Array.isArray(raw) ? raw : []).map(normalizeUserRecord);
        const scoped = normalized.filter(
          (u: UserRecord) => !u.companyId || String(u.companyId) === String(targetCompId)
        );
        setUsers(scoped);
        return;
      }

      if (companyFilter !== 'All' && isValidCompanyId(companyFilter)) {
        const response = await axiosInstance.get(ENDPOINTS.USER.LIST(Number(companyFilter)), {
          params: targetRoleId ? { roleId: targetRoleId } : undefined,
        });
        const raw =
          response.data?.data ?? response.data?.result ?? response.data?.items ?? response.data ?? [];
        setUsers((Array.isArray(raw) ? raw : []).map(normalizeUserRecord));
      } else {
        let currentCompanies = companies;
        if (currentCompanies.length === 0) {
          currentCompanies = await fetchCompanies();
        }

        if (currentCompanies.length > 0) {
          const results = await Promise.allSettled(
            currentCompanies.map((c) =>
              axiosInstance.get(ENDPOINTS.USER.LIST(Number(c.companyId)), {
                params: targetRoleId ? { roleId: targetRoleId } : undefined,
              })
            )
          );
          const allUsers: UserRecord[] = [];
          results.forEach((res, idx) => {
            if (res.status === 'fulfilled') {
              const rawData =
                res.value.data?.data ?? res.value.data?.result ?? res.value.data ?? [];
              if (Array.isArray(rawData)) {
                rawData.forEach((u: any) => {
                  const normalized = normalizeUserRecord(u);
                  if (!normalized.companyId) {
                    normalized.companyId = currentCompanies[idx].companyId;
                  }
                  allUsers.push(normalized);
                });
              }
            }
          });
          const seen = new Set<string>();
          const deduped: UserRecord[] = [];
          allUsers.forEach((u) => {
            if (!seen.has(u.id)) {
              seen.add(u.id);
              deduped.push(u);
            }
          });
          setUsers(deduped);
        } else {
          setUsers([]);
        }
      }
    } catch (err: any) {
      if (err?.status === 403 || err?.response?.status === 403) {
        setError('You do not have permission to view users.');
      } else {
        setError(getApiErrorMessage(err, 'Unable to load users'));
      }
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [isTenantScoped, companyId, companyFilter, roleFilter, companies, fetchCompanies]);

  useEffect(() => {
    if (canViewUsers) {
      void fetchRoles();
      void fetchCompanies();
    }
  }, [canViewUsers, companyId, fetchRoles, fetchCompanies]);

  useEffect(() => {
    if (canViewUsers) {
      void fetchUsers();
    } else {
      setLoading(false);
      setError('You do not have permission to view users.');
    }
  }, [canViewUsers, companyId, companyFilter, roleFilter, fetchUsers]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      const userRoleName = getRoleDisplayName(user);
      const matchesRole =
        roleFilter === 'All' ||
        String(user.roleId) === String(roleFilter) ||
        user.role?.toLowerCase() === roleFilter.toLowerCase() ||
        userRoleName.toLowerCase() === roleFilter.toLowerCase();

      let matchesCompany = true;
      if (isSuperAdmin) {
        matchesCompany =
          companyFilter === 'All' ||
          !companyFilter ||
          String(user.companyId) === String(companyFilter);
      } else if (isTenantScoped) {
        matchesCompany = !user.companyId || String(user.companyId) === String(companyId);
      }

      const matchesSearch =
        !query ||
        [user.name, user.firstName, user.lastName, user.email, userRoleName]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(query);

      return matchesRole && matchesCompany && matchesSearch;
    });
  }, [
    search,
    roleFilter,
    companyFilter,
    isSuperAdmin,
    isTenantScoped,
    companyId,
    users,
    getRoleDisplayName,
  ]);

  const pagedUsers = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredUsers.slice(start, start + rowsPerPage);
  }, [filteredUsers, page, rowsPerPage]);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<UserRecord | null>(null);

  const handleOpenAddModal = () => {
    setIsEditMode(false);
    setEditingUserId(null);
    setEditingUserOriginalRole(null);
    setAvatarPreview(null);
    const defaultRole = availableFormRoles[0] || rolesList[0];

    reset({
      firstName: '',
      lastName: '',
      email: '',
      avatarUrl: '',
      roleId: defaultRole?.id ? String(defaultRole.id) : '',
      companyId: isTenantScoped && companyId ? String(companyId) : '',
      password: '',
      confirmPassword: '',
    });
    setOpenModal(true);
  };

  const handleOpenEditModal = (user: UserRecord) => {
    if (
      isTenantScoped &&
      companyId &&
      user.companyId &&
      String(user.companyId) !== String(companyId)
    ) {
      setError('You cannot edit users from another company.');
      return;
    }

    const matched =
      matchRole(user.role, user.roleId, availableFormRoles) ||
      matchRole(user.role, user.roleId, rolesList);

    const matchedRoleId = matched
      ? String(matched.id)
      : availableFormRoles[0]?.id || user.roleId || '';

    setIsEditMode(true);
    setEditingUserId(user.id);
    setEditingUserOriginalRole(user.role ?? matched?.roleName ?? '');
    setAvatarPreview(user.avatarUrl ? getAppImageUrl(user.avatarUrl) || null : null);
    reset({
      firstName: user.firstName ?? '',
      lastName: user.lastName ?? '',
      email: user.email ?? '',
      avatarUrl: user.avatarUrl ?? '',
      roleId: matchedRoleId,
      companyId: user.companyId ?? (isTenantScoped && companyId ? String(companyId) : ''),
      password: '',
      confirmPassword: '',
    });
    setOpenModal(true);
  };

  const handleOpenViewModal = (user: UserRecord) => {
    if (
      isTenantScoped &&
      companyId &&
      user.companyId &&
      String(user.companyId) !== String(companyId)
    ) {
      setError('You cannot view users from another company.');
      return;
    }
    setViewingUser(user);
  };

  const onSubmit = async (values: FormValues) => {
    if (!canManageUsers) {
      setError('You do not have permission to manage users.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');

      const selectedRole = rolesList.find(
        (r) =>
          String(r.id) === String(values.roleId) ||
          r.roleName.toLowerCase() === values.roleId.toLowerCase()
      );
      const roleName = selectedRole?.roleName || values.roleId;
      const roleIdValue = selectedRole?.id || values.roleId;
      const parsedRoleId =
        roleIdValue && !Number.isNaN(Number(roleIdValue)) ? Number(roleIdValue) : roleIdValue;

      if (isEditMode && editingUserId) {
        const existingUser = users.find((u) => u.id === editingUserId);
        if (
          isTenantScoped &&
          companyId &&
          existingUser?.companyId &&
          String(existingUser.companyId) !== String(companyId)
        ) {
          setError('You do not have permission to edit users of another company.');
          return;
        }

        const resolvedCompanyId = isTenantScoped
          ? existingUser?.companyId || (companyId ? String(companyId) : undefined)
          : values.companyId ||
            existingUser?.companyId ||
            (companyId ? String(companyId) : undefined);

        const numCompanyId =
          resolvedCompanyId && !Number.isNaN(Number(resolvedCompanyId))
            ? Number(resolvedCompanyId)
            : resolvedCompanyId;

        const numUserId = !Number.isNaN(Number(editingUserId))
          ? Number(editingUserId)
          : editingUserId;

        const cleanAvatar = values.avatarUrl?.trim() || undefined;

        const updatePayload: any = {
          id: numUserId,
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          email: values.email.trim(),
          role: roleName,
          roleId: parsedRoleId ? Number(parsedRoleId) || parsedRoleId : undefined,
          companyId: numCompanyId ? Number(numCompanyId) : undefined,
        };

        if (cleanAvatar) {
          updatePayload.avatarUrl = cleanAvatar;
        }

        await userService.updateUser(editingUserId, updatePayload);

        if (roleName && editingUserOriginalRole && roleName !== editingUserOriginalRole) {
          try {
            await userService.assignRole({
              userId: editingUserId,
              roleId: parsedRoleId || undefined,
              roleName,
            });
          } catch {
            // Already updated
          }
        }

        setSuccess('User updated successfully.');
      } else {
        const resolvedCompanyId = isTenantScoped
          ? companyId
            ? String(companyId)
            : undefined
          : values.companyId || (companyId ? String(companyId) : undefined);

        const cleanAvatar = values.avatarUrl?.trim() || undefined;

        await userService.createUser({
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          email: values.email.trim(),
          avatarUrl: cleanAvatar,
          password: values.password,
          role: roleName,
          roleId: parsedRoleId || undefined,
          companyId: resolvedCompanyId
            ? Number.isNaN(Number(resolvedCompanyId))
              ? resolvedCompanyId
              : Number(resolvedCompanyId)
            : undefined,
        });
        setSuccess('User created successfully.');
      }

      reset();
      setOpenModal(false);
      setIsEditMode(false);
      setEditingUserId(null);
      setEditingUserOriginalRole(null);
      await fetchUsers();
      await refreshPermissions();
    } catch (err: any) {
      const serverMsg = getApiErrorMessage(err, 'Unable to save user');
      if (
        serverMsg.toLowerCase().includes('already exists') ||
        serverMsg.toLowerCase().includes('duplicate')
      ) {
        setError('Email already exists.');
      } else {
        setError(serverMsg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (userId: string) => {
    if (!canManageUsers) {
      setError('You do not have permission to delete users.');
      return;
    }

    const targetUser = users.find((u) => u.id === userId);
    if (
      isTenantScoped &&
      companyId &&
      targetUser?.companyId &&
      String(targetUser.companyId) !== String(companyId)
    ) {
      setError('You do not have permission to delete users of another company.');
      return;
    }

    try {
      setDeletingId(userId);
      setError('');
      await userService.deleteUser(
        userId,
        isTenantScoped ? companyId : targetUser?.companyId || companyId
      );
      setSuccess('User deleted successfully.');
      await fetchUsers();
    } catch (err: any) {
      setError(getApiErrorMessage(err, 'Unable to delete user'));
    } finally {
      setDeletingId(null);
    }
  };

  const handlePageChange = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  return (
    <PermissionGuard
      anyOf={[PERMISSION_KEYS.ADMIN_USERS, PERMISSION_KEYS.ADMIN_ORG]}
      showAccessDenied
    >
      <DashboardContent>
        <Stack spacing={3}>
          <Box
            display="flex"
            flexWrap="wrap"
            alignItems="center"
            justifyContent="space-between"
            gap={2}
          >
            <Box>
              <Typography variant="h4" fontWeight={700}>
                User Management
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Manage staff accounts and assign dynamic system or custom RBAC roles
              </Typography>
            </Box>

            {canManageUsers ? (
              <Button
                variant="contained"
                startIcon={<Iconify icon="mingcute:add-line" />}
                onClick={handleOpenAddModal}
              >
                Add User
              </Button>
            ) : null}
          </Box>

          {error ? <Alert severity="error">{error}</Alert> : null}
          {success ? <Alert severity="success">{success}</Alert> : null}

          <Card sx={{ p: { xs: 2, md: 3 }, borderRadius: '16px', border: '1px solid #E5E8EB' }}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={2}
              alignItems={{ xs: 'stretch', md: 'center' }}
              sx={{ mb: 3 }}
            >
              <Box sx={{ minWidth: { xs: '100%', md: 200 } }}>
                <SearchableAutocomplete
                  size="small"
                  label="Role"
                  placeholder="Search role..."
                  options={[{ id: 'All', roleName: 'All Roles' }, ...availableFilterRoles]}
                  value={roleFilter}
                  onChange={(val) => {
                    setRoleFilter(String(val || 'All'));
                    setPage(0);
                  }}
                  getOptionLabel={(r: any) => r.roleName}
                  getOptionValue={(r: any) => r.id}
                  sx={{ minWidth: { xs: '100%', md: 200 } }}
                />
              </Box>

              {isSuperAdmin ? (
                <Box sx={{ minWidth: { xs: '100%', md: 240 }, flex: 1 }}>
                  <SearchableAutocomplete
                    size="small"
                    label="Company ID"
                    placeholder="Search company..."
                    options={[{ companyId: 'All', companyName: 'All Companies' }, ...companies]}
                    value={companyFilter}
                    onChange={(val) => {
                      setCompanyFilter(String(val || 'All'));
                      setPage(0);
                    }}
                    getOptionLabel={(comp: any) =>
                      comp.companyId === 'All'
                        ? 'All Companies'
                        : `${comp.companyName} (ID: ${comp.companyId})`
                    }
                    getOptionValue={(comp: any) => String(comp.companyId)}
                  />
                </Box>
              ) : (
                <TextField
                  size="small"
                  label="Company ID"
                  value={
                    companies.find((c) => String(c.companyId) === String(companyId))?.companyName
                      ? `${companies.find((c) => String(c.companyId) === String(companyId))?.companyName} (ID: ${companyId})`
                      : companyId
                        ? `Company ID: ${companyId}`
                        : 'Assigned Company'
                  }
                  disabled
                  sx={{ minWidth: { xs: '100%', md: 240 }, flex: 1 }}
                  InputProps={{
                    startAdornment: (
                      <Iconify
                        icon="solar:buildings-bold"
                        width={18}
                        sx={{ mr: 1, color: 'text.secondary' }}
                      />
                    ),
                  }}
                />
              )}

              <TextField
                size="small"
                placeholder="Search by name, email or role..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(0);
                }}
                sx={{ minWidth: { xs: '100%', md: 260 }, flex: 1 }}
                InputProps={{
                  startAdornment: (
                    <Iconify
                      icon="solar:magnifer-linear"
                      width={18}
                      sx={{ mr: 1, color: 'text.secondary' }}
                    />
                  ),
                }}
              />
            </Stack>

            {loading ? (
              <Box display="flex" justifyContent="center" py={6}>
                <CircularProgress />
              </Box>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>User</TableCell>
                      <TableCell>Email</TableCell>
                      <TableCell>Company</TableCell>
                      <TableCell>Role</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Created Date</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pagedUsers.length ? (
                      pagedUsers.map((user) => (
                        <TableRow hover key={user.id}>
                          <TableCell>
                            <Stack direction="row" spacing={1.5} alignItems="center">
                              <Avatar src={getAppImageUrl(user.avatarUrl)} alt={user.name}>
                                {user.name?.charAt(0).toUpperCase()}
                              </Avatar>
                              <Typography variant="subtitle2">{user.name}</Typography>
                            </Stack>
                          </TableCell>
                          <TableCell>{user.email}</TableCell>
                          <TableCell>
                            {companies.find(
                              (company) => String(company.companyId) === String(user.companyId)
                            )?.companyName || (user.companyId ? `ID: ${user.companyId}` : '—')}
                          </TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              label={getRoleDisplayName(user)}
                              color="primary"
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              color={(user.status || 'Active') === 'Active' ? 'success' : 'default'}
                              label={user.status || 'Active'}
                            />
                          </TableCell>
                          <TableCell>
                            {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
                          </TableCell>
                          <TableCell align="right">
                            <Stack direction="row" spacing={1} justifyContent="flex-end">
                              <Tooltip title="View User" arrow>
                                <IconButton
                                  size="small"
                                  color="info"
                                  onClick={() => handleOpenViewModal(user)}
                                >
                                  <Iconify icon="solar:eye-bold" width={18} />
                                </IconButton>
                              </Tooltip>
                              {canManageUsers ? (
                                <>
                                  <Tooltip title="Edit User" arrow>
                                    <IconButton
                                      size="small"
                                      onClick={() => handleOpenEditModal(user)}
                                    >
                                      <Iconify icon="solar:pen-bold" width={18} />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="Delete User" arrow>
                                    <IconButton
                                      size="small"
                                      color="error"
                                      disabled={deletingId === user.id}
                                      onClick={() => setConfirmDeleteUser(user)}
                                    >
                                      <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                                    </IconButton>
                                  </Tooltip>
                                </>
                              ) : null}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                          No users found.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}

            <TablePagination
              component="div"
              count={filteredUsers.length}
              page={page}
              rowsPerPage={rowsPerPage}
              onPageChange={handlePageChange}
              onRowsPerPageChange={handleRowsPerPageChange}
              rowsPerPageOptions={[5, 10, 25]}
            />
          </Card>
        </Stack>

        <Dialog
          open={openModal}
          onClose={() => {
            setOpenModal(false);
            setIsEditMode(false);
            setEditingUserId(null);
          }}
          fullWidth
          maxWidth="sm"
        >
          <DialogTitle>{isEditMode ? 'Edit User' : 'Add User'}</DialogTitle>
          <DialogContent>
            <Box
              component="form"
              id="add-user-form"
              onSubmit={handleSubmit(onSubmit as never)}
              sx={{ mt: 1 }}
            >
              <Stack spacing={2} sx={{ mt: 1 }}>
                {isSuperAdmin ? (
                  <Controller
                    name="companyId"
                    control={control}
                    render={({ field }) => (
                      <SearchableAutocomplete
                        fullWidth
                        label="Company Name"
                        placeholder="Search company..."
                        options={[{ companyId: 0, companyName: 'None' }, ...companies]}
                        value={field.value ?? ''}
                        onChange={(val) => field.onChange(val ? Number(val) : '')}
                        getOptionLabel={(company) =>
                          company.companyId === 0
                            ? 'None'
                            : `${company.companyName} (ID: ${company.companyId})`
                        }
                        getOptionValue={(company) => company.companyId}
                        error={!!errors.companyId}
                        helperText={errors.companyId?.message}
                      />
                    )}
                  />
                ) : null}

                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar src={avatarPreview || undefined} sx={{ width: 56, height: 56 }} />
                  <Button
                    variant="outlined"
                    component="label"
                    size="small"
                    disabled={uploadingAvatar}
                  >
                    {uploadingAvatar
                      ? 'Uploading...'
                      : avatarPreview
                        ? 'Change Avatar'
                        : 'Upload Avatar'}
                    <input
                      type="file"
                      hidden
                      accept="image/png, image/jpeg, image/jpg, image/webp"
                      onClick={(e) => {
                        (e.target as HTMLInputElement).value = '';
                      }}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          if (file.size > 5 * 1024 * 1024) {
                            setError('Avatar image exceeds maximum file size limit of 5 MB.');
                            return;
                          }
                          const localUrl = URL.createObjectURL(file);
                          setAvatarPreview(localUrl);
                          try {
                            setUploadingAvatar(true);
                            const resolvedCompId = isTenantScoped
                              ? companyId
                              : (isEditMode && editingUserId
                                  ? users.find((u) => u.id === editingUserId)?.companyId
                                  : null) || companyId;
                            const url = await uploadService.uploadImage(file, 'users', resolvedCompId);
                            setValue('avatarUrl', url, { shouldValidate: true, shouldDirty: true });
                            setAvatarPreview(getAppImageUrl(url) || localUrl);
                          } catch (err: any) {
                            setError(getApiErrorMessage(err, 'Failed to upload avatar'));
                            setAvatarPreview(null);
                          } finally {
                            setUploadingAvatar(false);
                          }
                        }
                      }}
                    />
                  </Button>
                  {avatarPreview && (
                    <Button
                      size="small"
                      color="error"
                      onClick={() => {
                        setValue('avatarUrl', '', { shouldValidate: true, shouldDirty: true });
                        setAvatarPreview(null);
                      }}
                    >
                      Remove
                    </Button>
                  )}
                </Box>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    fullWidth
                    label="First Name"
                    {...register('firstName')}
                    error={!!errors.firstName}
                    helperText={errors.firstName?.message}
                  />
                  <TextField
                    fullWidth
                    label="Last Name"
                    {...register('lastName')}
                    error={!!errors.lastName}
                    helperText={errors.lastName?.message}
                  />
                </Stack>
                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  {...register('email')}
                  error={!!errors.email}
                  helperText={errors.email?.message}
                />

                <Controller
                  name="roleId"
                  control={control}
                  render={({ field }) => (
                    <SearchableAutocomplete
                      fullWidth
                      label="Role"
                      placeholder="Search and select role..."
                      options={availableFormRoles}
                      value={field.value ?? ''}
                      onChange={(val) => field.onChange(val ? String(val) : '')}
                      getOptionLabel={(r) => r.roleName}
                      getOptionValue={(r) => r.id}
                      error={!!errors.roleId}
                      helperText={errors.roleId?.message}
                    />
                  )}
                />

                {!isEditMode && (
                  <>
                    <TextField
                      fullWidth
                      label="Password"
                      type="password"
                      {...register('password')}
                      error={!!errors.password}
                      helperText={errors.password?.message}
                    />
                    <TextField
                      fullWidth
                      label="Confirm Password"
                      type="password"
                      {...register('confirmPassword')}
                      error={!!errors.confirmPassword}
                      helperText={errors.confirmPassword?.message}
                    />
                  </>
                )}
              </Stack>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button
              onClick={() => {
                setOpenModal(false);
                setIsEditMode(false);
                setEditingUserId(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" form="add-user-form" variant="contained" disabled={submitting}>
              {submitting ? <CircularProgress size={24} color="inherit" /> : 'Save'}
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog open={!!viewingUser} onClose={() => setViewingUser(null)} fullWidth maxWidth="sm">
          <DialogTitle>User Information</DialogTitle>
          <DialogContent dividers>
            {viewingUser ? (
              <Stack spacing={2}>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar src={getAppImageUrl(viewingUser.avatarUrl)} alt={viewingUser.name}>
                    {viewingUser.name?.charAt(0).toUpperCase()}
                  </Avatar>
                  <Typography variant="h6">{viewingUser.name || '—'}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Email
                  </Typography>
                  <Typography>{viewingUser.email || '—'}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Role
                  </Typography>
                  <Chip
                    label={getRoleDisplayName(viewingUser)}
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Company
                  </Typography>
                  <Typography>
                    {companies.find((c) => String(c.companyId) === String(viewingUser.companyId))
                      ?.companyName ||
                      (viewingUser.companyId ? `ID: ${viewingUser.companyId}` : '—')}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Status
                  </Typography>
                  <Chip
                    label={viewingUser.status || 'Active'}
                    size="small"
                    color={viewingUser.status === 'Inactive' ? 'default' : 'success'}
                  />
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    Created Date
                  </Typography>
                  <Typography>
                    {viewingUser.createdAt
                      ? new Date(viewingUser.createdAt).toLocaleDateString()
                      : '—'}
                  </Typography>
                </Box>
              </Stack>
            ) : null}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setViewingUser(null)}>Close</Button>
          </DialogActions>
        </Dialog>

        <Dialog
          open={Boolean(confirmDeleteUser)}
          onClose={() => (deletingId ? undefined : setConfirmDeleteUser(null))}
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle>Confirm Delete User</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary">
              Are you sure you want to delete user{' '}
              <strong>{confirmDeleteUser?.name || confirmDeleteUser?.email}</strong>? This action
              cannot be undone.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button
              color="inherit"
              disabled={Boolean(deletingId)}
              onClick={() => setConfirmDeleteUser(null)}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              color="error"
              disabled={Boolean(deletingId)}
              onClick={async () => {
                if (!confirmDeleteUser) return;
                const targetId = confirmDeleteUser.id;
                setConfirmDeleteUser(null);
                await handleDelete(targetId);
              }}
            >
              Delete User
            </Button>
          </DialogActions>
        </Dialog>
      </DashboardContent>
    </PermissionGuard>
  );
}
