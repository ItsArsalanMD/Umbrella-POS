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
import { useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import List from '@mui/material/List';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Switch from '@mui/material/Switch';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Checkbox from '@mui/material/Checkbox';
import Snackbar from '@mui/material/Snackbar';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import ListItemButton from '@mui/material/ListItemButton';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';

import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';

import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';

import { useAuth } from 'src/auth/auth-context';
import { PERMISSION_KEYS } from 'src/auth/auth-service';
import { PermissionGuard } from 'src/auth/permission-guard';

// ----------------------------------------------------------------------

interface PermissionCatalogItem {
  key: string;
  label: string;
  category: string;
  description: string;
  isCompatOnly: boolean;
}

interface RoleRecord {
  id: number;
  roleName: string;
  description: string;
  permissions: string;
  permissionKeys: string[];
  isSystem: boolean;
  isActive: boolean;
  userCount: number;
  createdOn?: string | null;
  modifiedOn?: string | null;
}

function getApiError(err: any, fallback: string): string {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.title ||
    err?.message ||
    fallback
  );
}

function mapCatalogGroupTitle(category: string): string {
  switch (category) {
    case 'Point of Sale':
      return 'POS & Fiscal Documents';
    case 'Catalog':
    case 'Procurement':
    case 'Finance':
    case 'CRM':
    case 'Store':
      return `Inventory & Operations · ${category}`;
    case 'Administration':
    case 'Compatibility':
      return `Administration · ${category}`;
    default:
      return category || 'General';
  }
}

export function RoleManagementView() {
  const { refreshPermissions } = useAuth();

  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [catalog, setCatalog] = useState<PermissionCatalogItem[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingMatrix, setSavingMatrix] = useState(false);

  // Editable matrix state for currently selected role
  const [draftKeys, setDraftKeys] = useState<string[]>([]);
  const [draftDescription, setDraftDescription] = useState<string>('');
  const [draftName, setDraftName] = useState<string>('');
  const [draftIsActive, setDraftIsActive] = useState<boolean>(true);

  // Create Role Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [newRoleKeys, setNewRoleKeys] = useState<string[]>([
    PERMISSION_KEYS.POS_SELL,
    PERMISSION_KEYS.CUSTOMER_MANAGE,
  ]);
  const [creating, setCreating] = useState(false);

  // Delete Role Modal
  const [deleteTarget, setDeleteTarget] = useState<RoleRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Snackbar
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning' | 'info';
  }>({ open: false, message: '', severity: 'success' });

  const showToast = useCallback(
    (message: string, severity: 'success' | 'error' | 'warning' | 'info') => {
      setSnackbar({ open: true, message, severity });
    },
    []
  );

  const loadRolesAndCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [rolesRes, catalogRes] = await Promise.all([
        axiosInstance.get(ENDPOINTS.ROLE.LIST_ALL, { params: { includeInactive: true } }),
        axiosInstance.get(ENDPOINTS.ROLE.PERMISSIONS_CATALOG, {
          params: { includeCompatOnly: true },
        }),
      ]);

      const rawRoles = Array.isArray(rolesRes.data)
        ? rolesRes.data
        : (rolesRes.data?.data ?? rolesRes.data?.result ?? []);

      const normalizedRoles: RoleRecord[] = (Array.isArray(rawRoles) ? rawRoles : []).map(
        (r: any) => ({
          id: Number(r.id ?? r.Id),
          roleName: r.roleName ?? r.RoleName ?? '',
          description: r.description ?? r.Description ?? '',
          permissions: r.permissions ?? r.Permissions ?? '',
          permissionKeys: Array.isArray(r.permissionKeys ?? r.PermissionKeys)
            ? r.permissionKeys ?? r.PermissionKeys
            : String(r.permissions ?? r.Permissions ?? '')
                .split(',')
                .map((s: string) => s.trim())
                .filter(Boolean),
          isSystem: Boolean(r.isSystem ?? r.IsSystem),
          isActive: r.isActive !== undefined ? Boolean(r.isActive) : true,
          userCount: Number(r.userCount ?? r.UserCount ?? 0),
          createdOn: r.createdOn ?? r.CreatedOn ?? null,
          modifiedOn: r.modifiedOn ?? r.ModifiedOn ?? null,
        })
      );

      const rawCatalog = Array.isArray(catalogRes.data)
        ? catalogRes.data
        : (catalogRes.data?.data ?? catalogRes.data?.result ?? []);

      const normalizedCatalog: PermissionCatalogItem[] = (
        Array.isArray(rawCatalog) ? rawCatalog : []
      ).map((p: any) => ({
        key: p.key ?? p.Key ?? '',
        label: p.label ?? p.Label ?? '',
        category: p.category ?? p.Category ?? 'General',
        description: p.description ?? p.Description ?? '',
        isCompatOnly: Boolean(p.isCompatOnly ?? p.IsCompatOnly),
      }));

      setRoles(normalizedRoles);
      setCatalog(normalizedCatalog);

      setSelectedRoleId((prev) => {
        if (prev && normalizedRoles.some((r) => r.id === prev)) return prev;
        return normalizedRoles[0]?.id ?? null;
      });
    } catch (err: any) {
      showToast(getApiError(err, 'Failed to load roles and permission catalog.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadRolesAndCatalog();
  }, [loadRolesAndCatalog]);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) ?? null,
    [roles, selectedRoleId]
  );

  // Sync draft state whenever selectedRole changes
  useEffect(() => {
    if (selectedRole) {
      setDraftName(selectedRole.roleName);
      setDraftDescription(selectedRole.description || '');
      setDraftIsActive(selectedRole.isActive);
      setDraftKeys([...selectedRole.permissionKeys]);
    }
  }, [selectedRole]);

  // Group 12 permissions cleanly by category
  const groupedCatalog = useMemo(() => {
    const groups = new Map<string, PermissionCatalogItem[]>();
    catalog.forEach((item) => {
      const cat = item.category || 'General';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat)!.push(item);
    });
    return Array.from(groups.entries());
  }, [catalog]);

  const isSelectedSuperAdmin = selectedRole?.roleName.toLowerCase() === 'superadmin';

  const toggleDraftKey = (key: string) => {
    if (isSelectedSuperAdmin) return;
    setDraftKeys((prev) =>
      prev.some((k) => k.toLowerCase() === key.toLowerCase())
        ? prev.filter((k) => k.toLowerCase() !== key.toLowerCase())
        : [...prev, key]
    );
  };

  const handleSaveRoleAndPermissions = async () => {
    if (!selectedRole) return;
    setSavingMatrix(true);
    try {
      await axiosInstance.put(ENDPOINTS.ROLE.UPDATE(selectedRole.id), {
        roleName: selectedRole.isSystem ? selectedRole.roleName : draftName.trim(),
        description: draftDescription.trim(),
        isActive: draftIsActive,
      });

      if (!isSelectedSuperAdmin) {
        await axiosInstance.put(ENDPOINTS.ROLE.UPDATE_PERMISSIONS(selectedRole.id), {
          permissionKeys: draftKeys,
        });
      }

      showToast(`Saved role '${draftName.trim() || selectedRole.roleName}' and permissions.`, 'success');
      await loadRolesAndCatalog();
      await refreshPermissions();
    } catch (err: any) {
      showToast(getApiError(err, 'Failed to save role permissions.'), 'error');
    } finally {
      setSavingMatrix(false);
    }
  };

  const handleCreateRole = async () => {
    const cleanName = newRoleName.trim();
    if (!cleanName) {
      showToast('Role Name is required.', 'warning');
      return;
    }

    setCreating(true);
    try {
      const res = await axiosInstance.post(ENDPOINTS.ROLE.CREATE_V2, {
        roleName: cleanName,
        description: newRoleDesc.trim(),
        permissionKeys: newRoleKeys,
      });
      const created = res.data?.data ?? res.data?.result ?? res.data;
      showToast(`Role '${cleanName}' created successfully.`, 'success');
      setCreateOpen(false);
      setNewRoleName('');
      setNewRoleDesc('');
      setNewRoleKeys([PERMISSION_KEYS.POS_SELL, PERMISSION_KEYS.CUSTOMER_MANAGE]);
      await loadRolesAndCatalog();
      if (created?.id) {
        setSelectedRoleId(Number(created.id));
      }
    } catch (err: any) {
      showToast(getApiError(err, 'Failed to create custom role.'), 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteRole = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await axiosInstance.delete(ENDPOINTS.ROLE.DELETE(deleteTarget.id));
      showToast(`Role '${deleteTarget.roleName}' deleted.`, 'success');
      setDeleteTarget(null);
      await loadRolesAndCatalog();
    } catch (err: any) {
      showToast(getApiError(err, 'Failed to delete role.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const selectAllWebVisible = () => {
    if (isSelectedSuperAdmin) return;
    setDraftKeys(catalog.filter((c) => !c.isCompatOnly).map((c) => c.key));
  };

  const clearAllDraftPermissions = () => {
    if (isSelectedSuperAdmin) return;
    setDraftKeys([]);
  };

  return (
    <PermissionGuard permission={PERMISSION_KEYS.ADMIN_ROLES} showAccessDenied>
      <DashboardContent maxWidth="xl">
        <Stack spacing={3}>
          {/* Header */}
          <Box
            display="flex"
            flexWrap="wrap"
            alignItems="center"
            justifyContent="space-between"
            gap={2}
          >
            <Box>
              <Typography variant="h4" fontWeight={700} color="#1C252E">
                Roles &amp; 12-Permission RBAC Matrix
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Create custom roles and configure shared permissions synchronized across Web and
                Desktop.
              </Typography>
            </Box>

            <Stack direction="row" spacing={1.5}>
              <Button
                variant="outlined"
                color="inherit"
                startIcon={<Iconify icon="solar:refresh-bold" />}
                onClick={() => void loadRolesAndCatalog()}
                disabled={loading}
              >
                Refresh
              </Button>
              <Button
                variant="contained"
                color="primary"
                startIcon={<Iconify icon="mingcute:add-line" />}
                onClick={() => setCreateOpen(true)}
              >
                Create Custom Role
              </Button>
            </Stack>
          </Box>

          {loading ? (
            <Card sx={{ p: 6, borderRadius: '16px', display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Card>
          ) : (
            <Grid container spacing={3} alignItems="flex-start">
              {/* LEFT PANE: Roles List */}
              <Grid size={{ xs: 12, md: 4 }}>
                <Card
                  sx={{
                    p: 2,
                    borderRadius: '16px',
                    border: '1px solid #E5E8EB',
                  }}
                >
                  <Typography variant="subtitle1" fontWeight={700} sx={{ px: 1, mb: 1.5 }}>
                    Roles ({roles.length})
                  </Typography>

                  <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    {roles.map((role) => {
                      const active = role.id === selectedRoleId;
                      return (
                        <ListItemButton
                          key={role.id}
                          selected={active}
                          onClick={() => setSelectedRoleId(role.id)}
                          sx={{
                            borderRadius: '12px',
                            border: '1px solid',
                            borderColor: active ? '#1877F2' : '#E5E8EB',
                            bgcolor: active ? '#EDF4FE' : '#FFFFFF',
                            p: 1.5,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'stretch',
                            gap: 0.75,
                          }}
                        >
                          <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                            spacing={1}
                          >
                            <Typography
                              variant="subtitle2"
                              fontWeight={700}
                              color="#1C252E"
                              noWrap
                              sx={{ minWidth: 0, flex: 1 }}
                            >
                              {role.roleName}
                            </Typography>
                            <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
                              <Chip
                                size="small"
                                label={role.isSystem ? 'System' : 'Custom'}
                                sx={{
                                  height: 20,
                                  fontSize: 10,
                                  fontWeight: 700,
                                  bgcolor: role.isSystem ? '#EDF4FE' : '#E6F8F0',
                                  color: role.isSystem ? '#1877F2' : '#00A76F',
                                }}
                              />
                              {!role.isActive && (
                                <Chip
                                  size="small"
                                  label="Inactive"
                                  sx={{
                                    height: 20,
                                    fontSize: 10,
                                    bgcolor: '#FFEFEA',
                                    color: '#FF5630',
                                  }}
                                />
                              )}
                            </Stack>
                          </Stack>

                          <Typography variant="caption" color="text.secondary" noWrap>
                            {role.description || 'No description'}
                          </Typography>

                          <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                            sx={{ mt: 0.25 }}
                          >
                            <Typography variant="caption" fontWeight={600} color="text.secondary">
                              {role.permissionKeys.length} permissions · {role.userCount} user(s)
                            </Typography>
                            {!role.isSystem && (
                              <Tooltip
                                title={
                                  role.userCount > 0
                                    ? 'Reassign users before deleting'
                                    : 'Delete custom role'
                                }
                              >
                                <span>
                                  <IconButton
                                    size="small"
                                    color="error"
                                    disabled={role.userCount > 0}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setDeleteTarget(role);
                                    }}
                                  >
                                    <Iconify icon="solar:trash-bin-trash-bold" width={16} />
                                  </IconButton>
                                </span>
                              </Tooltip>
                            )}
                          </Stack>
                        </ListItemButton>
                      );
                    })}
                  </List>
                </Card>
              </Grid>

              {/* RIGHT PANE: Role Details & 12-Permission Matrix */}
              <Grid size={{ xs: 12, md: 8 }}>
                {selectedRole ? (
                  <Card
                    sx={{
                      p: 3,
                      borderRadius: '16px',
                      border: '1px solid #E5E8EB',
                    }}
                  >
                    <Stack spacing={2.5}>
                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        alignItems={{ xs: 'flex-start', sm: 'center' }}
                        justifyContent="space-between"
                        gap={1.5}
                      >
                        <Box>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography variant="h6" fontWeight={700}>
                              {selectedRole.roleName}
                            </Typography>
                            <Chip
                              size="small"
                              label={
                                selectedRole.isSystem
                                  ? 'System Built-in Role'
                                  : 'Custom Organization Role'
                              }
                              color={selectedRole.isSystem ? 'primary' : 'success'}
                              variant="outlined"
                            />
                          </Stack>
                          <Typography variant="caption" color="text.secondary">
                            {isSelectedSuperAdmin
                              ? 'SuperAdmin implicitly holds all 12 permissions and cannot be restricted.'
                              : 'Toggle permissions below and save to persist to dbo.RolePermissions and dbo.Roles.'}
                          </Typography>
                        </Box>

                        <Button
                          variant="contained"
                          color="primary"
                          disabled={savingMatrix}
                          onClick={() => void handleSaveRoleAndPermissions()}
                          startIcon={
                            savingMatrix ? (
                              <CircularProgress size={16} color="inherit" />
                            ) : (
                              <Iconify icon="solar:diskette-bold" />
                            )
                          }
                        >
                          {savingMatrix ? 'Saving...' : 'Save Changes'}
                        </Button>
                      </Stack>

                      <Divider />

                      {/* Role Metadata Fields */}
                      <Grid container spacing={2} alignItems="center">
                        <Grid size={{ xs: 12, sm: 4 }}>
                          <TextField
                            fullWidth
                            size="small"
                            label="Role Name"
                            value={draftName}
                            disabled={selectedRole.isSystem}
                            onChange={(e) => setDraftName(e.target.value)}
                            helperText={
                              selectedRole.isSystem ? 'System role name is locked' : undefined
                            }
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 5 }}>
                          <TextField
                            fullWidth
                            size="small"
                            label="Description"
                            value={draftDescription}
                            onChange={(e) => setDraftDescription(e.target.value)}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 3 }}>
                          <FormControlLabel
                            control={
                              <Switch
                                checked={draftIsActive}
                                disabled={isSelectedSuperAdmin}
                                onChange={(e) => setDraftIsActive(e.target.checked)}
                              />
                            }
                            label={draftIsActive ? 'Active' : 'Inactive'}
                          />
                        </Grid>
                      </Grid>

                      {/* Matrix Controls */}
                      {!isSelectedSuperAdmin && (
                        <Stack
                          direction="row"
                          alignItems="center"
                          justifyContent="space-between"
                          flexWrap="wrap"
                          gap={1}
                        >
                          <Typography variant="subtitle2" fontWeight={700}>
                            12-Permission Matrix ({draftKeys.length} / {catalog.length} selected)
                          </Typography>
                          <Stack direction="row" spacing={1}>
                            <Button size="small" variant="outlined" onClick={selectAllWebVisible}>
                              Select All Web Permissions
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="inherit"
                              onClick={clearAllDraftPermissions}
                            >
                              Clear All
                            </Button>
                          </Stack>
                        </Stack>
                      )}

                      {/* Grouped Permission Matrix Cards */}
                      <Stack spacing={2}>
                        {groupedCatalog.map(([categoryName, items]) => (
                          <Box
                            key={categoryName}
                            sx={{
                              p: 2,
                              borderRadius: '12px',
                              bgcolor: '#F9FAFB',
                              border: '1px solid #E5E8EB',
                            }}
                          >
                            <Typography
                              variant="subtitle2"
                              fontWeight={700}
                              color="#1C252E"
                              sx={{ mb: 1.5 }}
                            >
                              {mapCatalogGroupTitle(categoryName)}
                            </Typography>

                            <Grid container spacing={1.5}>
                              {items.map((perm) => {
                                const checked =
                                  isSelectedSuperAdmin ||
                                  draftKeys.some(
                                    (k) => k.toLowerCase() === perm.key.toLowerCase()
                                  );

                                return (
                                  <Grid key={perm.key} size={{ xs: 12, sm: 6 }}>
                                    <Box
                                      onClick={() => toggleDraftKey(perm.key)}
                                      sx={{
                                        p: 1.5,
                                        borderRadius: '10px',
                                        bgcolor: checked ? '#FFFFFF' : '#F4F6F8',
                                        border: '1px solid',
                                        borderColor: checked ? '#1877F2' : '#DFE3E8',
                                        cursor: isSelectedSuperAdmin ? 'default' : 'pointer',
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: 1,
                                        transition: 'all 0.15s ease',
                                      }}
                                    >
                                      <Checkbox
                                        size="small"
                                        checked={checked}
                                        disabled={isSelectedSuperAdmin}
                                        onChange={() => toggleDraftKey(perm.key)}
                                        onClick={(e) => e.stopPropagation()}
                                        sx={{ p: 0.25, mt: 0.25 }}
                                      />
                                      <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Stack
                                          direction="row"
                                          alignItems="center"
                                          spacing={0.75}
                                          flexWrap="wrap"
                                        >
                                          <Typography
                                            variant="body2"
                                            fontWeight={700}
                                            color="#1C252E"
                                          >
                                            {perm.label}
                                          </Typography>
                                          {perm.isCompatOnly && (
                                            <Chip
                                              size="small"
                                              label="Desktop Compat Only"
                                              sx={{
                                                height: 18,
                                                fontSize: 10,
                                                fontWeight: 700,
                                                bgcolor: '#FFF7E6',
                                                color: '#B76E00',
                                              }}
                                            />
                                          )}
                                        </Stack>
                                        <Typography
                                          variant="caption"
                                          color="text.secondary"
                                          display="block"
                                          sx={{ mt: 0.25 }}
                                        >
                                          {perm.description}
                                        </Typography>
                                        <Typography
                                          variant="caption"
                                          sx={{
                                            fontFamily: 'monospace',
                                            color: '#919EAB',
                                            fontSize: 10,
                                          }}
                                        >
                                          {perm.key}
                                        </Typography>
                                      </Box>
                                    </Box>
                                  </Grid>
                                );
                              })}
                            </Grid>
                          </Box>
                        ))}
                      </Stack>
                    </Stack>
                  </Card>
                ) : (
                  <Card sx={{ p: 4, borderRadius: '16px' }}>
                    <Typography color="text.secondary">Select a role to view permissions.</Typography>
                  </Card>
                )}
              </Grid>
            </Grid>
          )}
        </Stack>

        {/* Create Custom Role Modal */}
        <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Create Custom Role</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
              <TextField
                fullWidth
                size="small"
                label="Role Name *"
                placeholder="e.g. ShiftManager, StoreSupervisor"
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
              />
              <TextField
                fullWidth
                size="small"
                label="Description"
                placeholder="Describe responsibilities for this role..."
                value={newRoleDesc}
                onChange={(e) => setNewRoleDesc(e.target.value)}
              />
              <Box>
                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                  Initial Permissions
                </Typography>
                <Grid container spacing={1}>
                  {catalog.map((perm) => {
                    const checked = newRoleKeys.includes(perm.key);
                    return (
                      <Grid key={perm.key} size={{ xs: 12, sm: 6 }}>
                        <FormControlLabel
                          control={
                            <Checkbox
                              size="small"
                              checked={checked}
                              onChange={() =>
                                setNewRoleKeys((prev) =>
                                  prev.includes(perm.key)
                                    ? prev.filter((k) => k !== perm.key)
                                    : [...prev, perm.key]
                                )
                              }
                            />
                          }
                          label={
                            <Stack direction="row" spacing={0.5} alignItems="center">
                              <Typography variant="caption" fontWeight={600}>
                                {perm.label}
                              </Typography>
                              {perm.isCompatOnly && (
                                <Chip
                                  size="small"
                                  label="Desktop Compat Only"
                                  sx={{ height: 16, fontSize: 9 }}
                                />
                              )}
                            </Stack>
                          }
                        />
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCreateOpen(false)} color="inherit">
              Cancel
            </Button>
            <Button
              variant="contained"
              disabled={creating}
              onClick={() => void handleCreateRole()}
            >
              {creating ? <CircularProgress size={18} color="inherit" /> : 'Create Role'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Role Confirmation */}
        <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}>
          <DialogTitle>Delete Custom Role?</DialogTitle>
          <DialogContent>
            <Typography variant="body2">
              Are you sure you want to permanently delete role{' '}
              <strong>{deleteTarget?.roleName}</strong>? This cannot be undone.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteTarget(null)} color="inherit">
              Cancel
            </Button>
            <Button
              variant="contained"
              color="error"
              disabled={deleting}
              onClick={() => void handleDeleteRole()}
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogActions>
        </Dialog>

        <Snackbar
          open={snackbar.open}
          autoHideDuration={4500}
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert
            onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
            severity={snackbar.severity}
            sx={{ width: '100%' }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </DashboardContent>
    </PermissionGuard>
  );
}

export default RoleManagementView;
