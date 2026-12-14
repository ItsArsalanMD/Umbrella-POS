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
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Switch from '@mui/material/Switch';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import Snackbar from '@mui/material/Snackbar';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';

import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';

import { Iconify } from 'src/components/iconify';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';
import { PERMISSION_KEYS } from 'src/auth/auth-service';
import { PermissionGuard } from 'src/auth/permission-guard';

// ----------------------------------------------------------------------

interface LicenseStatus {
  id: string;
  companyId?: number | null;
  installationId: string;
  storeId: string;
  tenantId: string;
  productId: string;
  licenseKey: string;
  licenseKeyMasked: string;
  activationCode: string;
  tier: string;
  status: string;
  isActive: boolean;
  issuedAt?: string | null;
  expiresAt?: string | null;
  daysRemaining: number;
  maxTerminals: number;
  activeInstallations: number;
  machineId: string;
  customerName?: string | null;
  notes?: string | null;
}

interface InstallationItem {
  installationId: string;
  companyId?: number | null;
  storeId: string;
  tenantId: string;
  productId: string;
  licenseId?: string | null;
  activationId?: string | null;
  status: string;
  version: string;
  machineId: string;
  activatedAt?: string | null;
  lastHeartbeatAt?: string | null;
}

function getApiError(err: any, fallback: string): string {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.title ||
    err?.message ||
    fallback
  );
}

export function LicenseManagementView() {
  const { companyId: defaultCompanyId, isSuperAdmin } = useAuth();

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(String(defaultCompanyId || 1));
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  const activeCompanyId = isSuperAdmin
    ? Number(selectedCompanyId || defaultCompanyId || 1)
    : Number(defaultCompanyId || 1);

  useEffect(() => {
    if (isSuperAdmin) {
      companyService
        .getCompanies()
        .then((list) => setCompaniesList(list))
        .catch(() => setCompaniesList([]));
    }
  }, [isSuperAdmin]);

  const [statusData, setStatusData] = useState<LicenseStatus | null>(null);
  const [installations, setInstallations] = useState<InstallationItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Activate License Form State
  const [activateKey, setActivateKey] = useState('');
  const [activateCode, setActivateCode] = useState('');
  const [activateTier, setActivateTier] = useState('Enterprise POS');
  const [activateMaxTerminals, setActivateMaxTerminals] = useState(5);
  const [activating, setActivating] = useState(false);

  // Generate License Modal State
  const [genOpen, setGenOpen] = useState(false);
  const [genTier, setGenTier] = useState('Enterprise POS');
  const [genDays, setGenDays] = useState(365);
  const [genMaxTerminals, setGenMaxTerminals] = useState(5);
  const [genCustomerName, setGenCustomerName] = useState('');
  const [genNotes, setGenNotes] = useState('');
  const [genActivateNow, setGenActivateNow] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<LicenseStatus | null>(null);

  // Action busy flags
  const [renewing, setRenewing] = useState(false);
  const [sendingHeartbeat, setSendingHeartbeat] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);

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

  const loadLicenseData = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, instRes] = await Promise.all([
        axiosInstance.get(ENDPOINTS.LICENSE.STATUS, {
          params: { companyId: activeCompanyId },
        }),
        axiosInstance.get(ENDPOINTS.LICENSE.INSTALLATIONS, {
          params: { companyId: activeCompanyId },
        }),
      ]);

      const rawStatus = statusRes.data?.data ?? statusRes.data?.result ?? statusRes.data;
      setStatusData(rawStatus || null);

      const rawInst = instRes.data?.data ?? instRes.data?.result ?? instRes.data ?? [];
      setInstallations(Array.isArray(rawInst) ? rawInst : []);
    } catch (err: any) {
      showToast(getApiError(err, 'Failed to load license status.'), 'error');
      setStatusData(null);
      setInstallations([]);
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId, showToast]);

  useEffect(() => {
    void loadLicenseData();
  }, [loadLicenseData]);

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activateKey.trim() || activateKey.trim().length < 10) {
      showToast('Enter a valid license key (at least 10 characters).', 'warning');
      return;
    }

    setActivating(true);
    try {
      const res = await axiosInstance.post(ENDPOINTS.LICENSE.ACTIVATE, {
        companyId: activeCompanyId,
        licenseKey: activateKey.trim(),
        activationCode: activateCode.trim() || undefined,
        tier: activateTier.trim() || 'Enterprise POS',
        maxTerminals: Number(activateMaxTerminals) || 5,
        version: '1.0.0',
      });
      showToast(res.data?.message || 'License activated successfully.', 'success');
      setActivateKey('');
      setActivateCode('');
      await loadLicenseData();
    } catch (err: any) {
      showToast(getApiError(err, 'Failed to activate license.'), 'error');
    } finally {
      setActivating(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await axiosInstance.post(ENDPOINTS.LICENSE.GENERATE, {
        companyId: activeCompanyId,
        tier: genTier.trim() || 'Enterprise POS',
        durationDays: Number(genDays) || 365,
        maxTerminals: Number(genMaxTerminals) || 5,
        customerName: genCustomerName.trim() || undefined,
        notes: genNotes.trim() || undefined,
        activateImmediately: genActivateNow,
      });
      const lic = res.data?.license ?? res.data?.data?.license ?? null;
      setGeneratedResult(lic);
      if (lic?.licenseKey) {
        setActivateKey(lic.licenseKey);
        setActivateCode(lic.activationCode || '');
      }
      showToast(res.data?.message || 'License key generated.', 'success');
      await loadLicenseData();
    } catch (err: any) {
      showToast(getApiError(err, 'Failed to generate license key.'), 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleRenew = async () => {
    setRenewing(true);
    try {
      const res = await axiosInstance.post(ENDPOINTS.LICENSE.RENEW, {
        companyId: activeCompanyId,
        licenseId: statusData?.id || undefined,
        days: 365,
      });
      showToast(res.data?.message || 'License renewed for 365 days.', 'success');
      await loadLicenseData();
    } catch (err: any) {
      showToast(getApiError(err, 'Failed to renew license.'), 'error');
    } finally {
      setRenewing(false);
    }
  };

  const handleHeartbeat = async () => {
    setSendingHeartbeat(true);
    try {
      const res = await axiosInstance.post(ENDPOINTS.LICENSE.HEARTBEAT, {
        companyId: activeCompanyId,
        installationId: statusData?.installationId || undefined,
        machineId: statusData?.machineId || undefined,
        version: '1.0.0',
      });
      showToast(res.data?.message || 'Heartbeat recorded successfully.', 'success');
      await loadLicenseData();
    } catch (err: any) {
      showToast(getApiError(err, 'Heartbeat failed.'), 'error');
    } finally {
      setSendingHeartbeat(false);
    }
  };

  const handleDeactivateInstallation = async (installationId: string) => {
    setDeactivatingId(installationId);
    try {
      const res = await axiosInstance.post(
        ENDPOINTS.LICENSE.DEACTIVATE_INSTALLATION(installationId),
        {
          companyId: activeCompanyId,
          reason: 'Deactivated by administrator from Web Console',
        }
      );
      showToast(res.data?.message || `Installation ${installationId} deactivated.`, 'success');
      await loadLicenseData();
    } catch (err: any) {
      showToast(getApiError(err, 'Failed to deactivate installation.'), 'error');
    } finally {
      setDeactivatingId(null);
    }
  };

  const isActive = Boolean(statusData?.isActive);
  const statusLabel = statusData?.status || 'Unlicensed';

  return (
    <PermissionGuard permission={PERMISSION_KEYS.ADMIN_LICENSE} showAccessDenied>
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
                Software License &amp; Activation
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Manage POS licenses, activation keys, renewals, heartbeats, and active station
                installations.
              </Typography>
            </Box>

            <Stack direction="row" spacing={1.5} flexWrap="wrap">
              {isSuperAdmin && (
                <Box sx={{ minWidth: 220 }}>
                  <SearchableAutocomplete
                    size="small"
                    label="Company (Tenant)"
                    options={companiesList}
                    value={selectedCompanyId}
                    onChange={(val) => setSelectedCompanyId(String(val || ''))}
                    getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
                    getOptionValue={(comp) => String(comp.companyId)}
                    disableClearable
                  />
                </Box>
              )}

              <Button
                variant="outlined"
                color="inherit"
                startIcon={<Iconify icon="solar:refresh-bold" />}
                onClick={() => void loadLicenseData()}
                disabled={loading}
              >
                Refresh
              </Button>

              <Button
                variant="contained"
                sx={{ bgcolor: '#8E33FF', '&:hover': { bgcolor: '#7020D6' } }}
                startIcon={<Iconify icon="solar:key-bold" />}
                onClick={() => {
                  setGeneratedResult(null);
                  setGenOpen(true);
                }}
              >
                Generate License Key
              </Button>
            </Stack>
          </Box>

          {/* License Status Banner Card */}
          <Card
            sx={{
              p: 3,
              borderRadius: '16px',
              border: '1px solid',
              borderColor: isActive ? '#00A76F' : '#FF5630',
              bgcolor: isActive ? '#FFFFFF' : '#FFFDFC',
            }}
          >
            {loading ? (
              <Box display="flex" justifyContent="center" py={4}>
                <CircularProgress />
              </Box>
            ) : (
              <Grid container spacing={3} alignItems="center">
                <Grid size={{ xs: 12, md: 7 }}>
                  <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
                    <Chip
                      label={isActive ? 'ACTIVE & COMPLIANT' : statusLabel.toUpperCase()}
                      sx={{
                        fontWeight: 800,
                        bgcolor: isActive ? '#E6F8F0' : '#FFEFEA',
                        color: isActive ? '#00A76F' : '#FF5630',
                      }}
                    />
                    <Typography variant="h6" fontWeight={700} color="#1C252E">
                      {statusData?.tier || 'Unlicensed Station'}
                    </Typography>
                  </Stack>

                  {isActive && statusData ? (
                    <Grid container spacing={1.5}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography variant="caption" color="text.secondary">
                          License Key
                        </Typography>
                        <Typography variant="body2" fontFamily="monospace" fontWeight={700}>
                          {statusData.licenseKeyMasked || statusData.licenseKey || '—'}
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography variant="caption" color="text.secondary">
                          Activation Code
                        </Typography>
                        <Typography variant="body2" fontFamily="monospace" fontWeight={700}>
                          {statusData.activationCode || '—'}
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <Typography variant="caption" color="text.secondary">
                          Expires On
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {statusData.expiresAt
                            ? new Date(statusData.expiresAt).toLocaleDateString()
                            : '—'}
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <Typography variant="caption" color="text.secondary">
                          Days Remaining
                        </Typography>
                        <Typography variant="body2" fontWeight={700} color="#1877F2">
                          {statusData.daysRemaining} days
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <Typography variant="caption" color="text.secondary">
                          Terminals
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {statusData.activeInstallations} / {statusData.maxTerminals} active
                        </Typography>
                      </Grid>
                    </Grid>
                  ) : (
                    <Alert severity="warning" sx={{ mt: 1 }}>
                      Status: <strong>{statusLabel}</strong> — No active license is bound to this
                      company. Enter a license key below or generate a new key.
                    </Alert>
                  )}
                </Grid>

                <Grid size={{ xs: 12, md: 5 }}>
                  <Stack
                    direction="row"
                    spacing={1.5}
                    justifyContent={{ xs: 'flex-start', md: 'flex-end' }}
                    flexWrap="wrap"
                  >
                    <Button
                      variant="outlined"
                      color="primary"
                      disabled={sendingHeartbeat || !statusData?.installationId}
                      onClick={() => void handleHeartbeat()}
                      startIcon={
                        sendingHeartbeat ? (
                          <CircularProgress size={16} />
                        ) : (
                          <Iconify icon="solar:heart-pulse-bold" />
                        )
                      }
                    >
                      Send Heartbeat
                    </Button>

                    <Button
                      variant="contained"
                      color="primary"
                      disabled={renewing || !statusData?.id}
                      onClick={() => void handleRenew()}
                      startIcon={
                        renewing ? (
                          <CircularProgress size={16} color="inherit" />
                        ) : (
                          <Iconify icon="solar:calendar-add-bold" />
                        )
                      }
                    >
                      Renew (+365 Days)
                    </Button>
                  </Stack>
                </Grid>
              </Grid>
            )}
          </Card>

          {/* Activate License Card */}
          <Card sx={{ p: 3, borderRadius: '16px', border: '1px solid #E5E8EB' }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
              Activate License Key
            </Typography>
            <Box component="form" onSubmit={handleActivate}>
              <Grid container spacing={2} alignItems="center">
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    required
                    label="License Key"
                    placeholder="UMB-POS-XXXX-XXXX-XXXX"
                    value={activateKey}
                    onChange={(e) => setActivateKey(e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Activation Code"
                    placeholder="ACT-XXXX"
                    value={activateCode}
                    onChange={(e) => setActivateCode(e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 2 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Tier"
                    value={activateTier}
                    onChange={(e) => setActivateTier(e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 1 }}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Seats"
                    value={activateMaxTerminals}
                    inputProps={{ min: 1, max: 500 }}
                    onChange={(e) => setActivateMaxTerminals(Number(e.target.value))}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 2 }}>
                  <Button
                    fullWidth
                    type="submit"
                    variant="contained"
                    color="primary"
                    disabled={activating}
                    sx={{ height: 40 }}
                  >
                    {activating ? <CircularProgress size={18} color="inherit" /> : 'Activate'}
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </Card>

          {/* Active Installations Table */}
          <Card sx={{ p: 3, borderRadius: '16px', border: '1px solid #E5E8EB' }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
              Active &amp; Registered Installations ({installations.length})
            </Typography>

            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Installation ID</TableCell>
                    <TableCell>Machine ID</TableCell>
                    <TableCell>Product / Version</TableCell>
                    <TableCell>Activated At</TableCell>
                    <TableCell>Last Heartbeat</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {installations.length > 0 ? (
                    installations.map((inst) => {
                      const activeInst = inst.status?.toLowerCase() === 'active';
                      return (
                        <TableRow key={inst.installationId} hover>
                          <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                            {inst.installationId}
                          </TableCell>
                          <TableCell sx={{ fontFamily: 'monospace' }}>
                            {inst.machineId || '—'}
                          </TableCell>
                          <TableCell>
                            {inst.productId} · v{inst.version}
                          </TableCell>
                          <TableCell>
                            {inst.activatedAt
                              ? new Date(inst.activatedAt).toLocaleString()
                              : '—'}
                          </TableCell>
                          <TableCell>
                            {inst.lastHeartbeatAt
                              ? new Date(inst.lastHeartbeatAt).toLocaleString()
                              : '—'}
                          </TableCell>
                          <TableCell>
                            <Chip
                              size="small"
                              label={inst.status}
                              color={activeInst ? 'success' : 'default'}
                            />
                          </TableCell>
                          <TableCell align="right">
                            {activeInst ? (
                              <Tooltip title="Deactivate this station">
                                <Button
                                  size="small"
                                  color="error"
                                  variant="outlined"
                                  disabled={deactivatingId === inst.installationId}
                                  onClick={() =>
                                    void handleDeactivateInstallation(inst.installationId)
                                  }
                                >
                                  {deactivatingId === inst.installationId
                                    ? 'Deactivating...'
                                    : 'Deactivate'}
                                </Button>
                              </Tooltip>
                            ) : (
                              <Typography variant="caption" color="text.secondary">
                                Inactive
                              </Typography>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                        <Typography color="text.secondary">
                          No installations registered for this company.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Stack>

        {/* Generate License Key Modal */}
        <Dialog open={genOpen} onClose={() => setGenOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Generate New License Key</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2.25} sx={{ pt: 1 }}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="License Tier"
                    value={genTier}
                    onChange={(e) => setGenTier(e.target.value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Duration (Days)"
                    value={genDays}
                    inputProps={{ min: 1, max: 3650 }}
                    onChange={(e) => setGenDays(Number(e.target.value))}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 3 }}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Max Terminals"
                    value={genMaxTerminals}
                    inputProps={{ min: 1, max: 500 }}
                    onChange={(e) => setGenMaxTerminals(Number(e.target.value))}
                  />
                </Grid>
              </Grid>

              <TextField
                fullWidth
                size="small"
                label="Customer / Organization Name"
                value={genCustomerName}
                onChange={(e) => setGenCustomerName(e.target.value)}
              />

              <TextField
                fullWidth
                size="small"
                multiline
                rows={2}
                label="Notes"
                value={genNotes}
                onChange={(e) => setGenNotes(e.target.value)}
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={genActivateNow}
                    onChange={(e) => setGenActivateNow(e.target.checked)}
                  />
                }
                label="Activate immediately for current company"
              />

              {generatedResult && (
                <Alert severity="success">
                  <Typography variant="subtitle2" fontWeight={700}>
                    Generated License Ready
                  </Typography>
                  <Typography variant="body2" fontFamily="monospace">
                    Key: {generatedResult.licenseKey}
                  </Typography>
                  <Typography variant="body2" fontFamily="monospace">
                    Activation Code: {generatedResult.activationCode}
                  </Typography>
                </Alert>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setGenOpen(false)} color="inherit">
              Close
            </Button>
            <Button
              variant="contained"
              color="primary"
              disabled={generating}
              onClick={() => void handleGenerate()}
            >
              {generating ? <CircularProgress size={18} color="inherit" /> : 'Generate Key'}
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

export default LicenseManagementView;
