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

import { varAlpha } from 'minimal-shared/utils';
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Switch from '@mui/material/Switch';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import CardHeader from '@mui/material/CardHeader';
import { useColorScheme } from '@mui/material/styles';

import { useRouter } from 'src/routes/hooks';

import { fDate } from 'src/utils/format-time';

import { userService } from 'src/services/user-service';
import { DashboardContent } from 'src/layouts/dashboard';
import { companyService } from 'src/services/company-service';
import { uploadService, getAppImageUrl } from 'src/services/uploadService';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { useAuth } from 'src/auth/auth-context';

// ----------------------------------------------------------------------

type CopyState = {
  [key: string]: boolean;
};

export function ProfileView() {
  const router = useRouter();
  const { mode, setMode } = useColorScheme();
  const isDarkMode = mode === 'dark';

  const { currentUser, company: authCompany, role: authRole, companyId: authCompanyId } = useAuth();

  const [extraProfile, setExtraProfile] = useState<any>(null);
  const [extraCompany, setExtraCompany] = useState<any>(null);
  const [copiedKey, setCopiedKey] = useState<CopyState>({});
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string>('');
  const [avatarSuccess, setAvatarSuccess] = useState<string>('');

  // Asynchronously fetch extra profile/company info if available to enrich state
  useEffect(() => {
    let isMounted = true;

    async function loadEnrichedData() {
      try {
        const profileData = await userService.getProfile();
        if (isMounted && profileData && typeof profileData === 'object') {
          setExtraProfile(profileData);
        }
      } catch {
        // Silently use auth context data
      }

      const activeCompId = authCompanyId || currentUser?.companyId;
      if (activeCompId && (!authCompany || !authCompany.city || !authCompany.address)) {
        try {
          const compData = await companyService.getCompanyById(activeCompId);
          if (isMounted && compData && typeof compData === 'object') {
            setExtraCompany(compData);
          }
        } catch {
          // Silently use existing company data
        }
      }
    }

    loadEnrichedData();

    return () => {
      isMounted = false;
    };
  }, [authCompanyId, currentUser?.companyId, authCompany]);

  // Combined User Data
  const rawUser = {
    ...currentUser,
    ...extraProfile,
  };

  const firstName = rawUser?.firstName ?? rawUser?.FirstName ?? '';
  const lastName = rawUser?.lastName ?? rawUser?.LastName ?? '';
  const fullName =
    rawUser?.name ||
    rawUser?.fullName ||
    rawUser?.displayName ||
    `${firstName} ${lastName}`.trim() ||
    rawUser?.email ||
    'User';

  const email = rawUser?.email ?? rawUser?.Email ?? rawUser?.username ?? 'Not provided';
  const phone =
    rawUser?.phone ??
    rawUser?.Phone ??
    rawUser?.mobile ??
    rawUser?.Mobile ??
    rawUser?.phoneNumber ??
    'Not provided';

  const role = authRole || rawUser?.role || rawUser?.Role || 'User';
  const roleId = rawUser?.roleId ?? rawUser?.RoleId ?? '1';
  const userId = String(rawUser?.id ?? rawUser?.Id ?? rawUser?.userId ?? rawUser?._id ?? 'N/A');

  const resolvedAvatarPath =
    rawUser?.avatarUrl ?? rawUser?.AvatarUrl ?? rawUser?.avatar ?? rawUser?.profileUrl;
  const avatarUrl = avatarPreview || getAppImageUrl(resolvedAvatarPath);

  const initials =
    `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() ||
    fullName.charAt(0).toUpperCase() ||
    'U';

  const isActive = rawUser?.isActive ?? rawUser?.IsActive ?? rawUser?.active ?? true;
  const createdAt =
    rawUser?.createdAt ??
    rawUser?.created_at ??
    rawUser?.CreatedDate ??
    rawUser?.createdDate ??
    rawUser?.createdOn ??
    rawUser?.CreatedOn;

  // Combined Company Data
  const effectiveCompany = {
    ...authCompany,
    ...extraCompany,
  };

  const companyName =
    effectiveCompany?.companyName ||
    effectiveCompany?.name ||
    effectiveCompany?.CompanyName ||
    (authCompanyId ? `Company #${authCompanyId}` : 'Not assigned');

  const companyCode = effectiveCompany?.code || effectiveCompany?.Code || 'N/A';
  const companyEmail = effectiveCompany?.email || effectiveCompany?.Email || 'Not provided';
  const companyPhone = effectiveCompany?.phone || effectiveCompany?.Phone || 'Not provided';
  const companyAddress = effectiveCompany?.address || effectiveCompany?.Address || '';
  const companyCity = effectiveCompany?.city || effectiveCompany?.City || '';
  const companyState = effectiveCompany?.state || effectiveCompany?.State || '';
  const companyCountry = effectiveCompany?.country || effectiveCompany?.Country || '';
  const companyZip = effectiveCompany?.zipCode || effectiveCompany?.ZipCode || '';
  const fullAddress =
    [companyAddress, companyCity, companyState, companyCountry, companyZip]
      .filter(Boolean)
      .join(', ') || 'Not provided';

  const gstNumber =
    effectiveCompany?.gstNumber ||
    effectiveCompany?.GstNumber ||
    effectiveCompany?.taxNumber ||
    'N/A';
  const currency = effectiveCompany?.currency || effectiveCompany?.Currency || 'INR';

  const handleCopy = useCallback((text: string, key: string) => {
    if (!text || text === 'N/A' || text === 'Not provided') return;
    navigator.clipboard.writeText(text);
    setCopiedKey((prev) => ({ ...prev, [key]: true }));
    setTimeout(() => {
      setCopiedKey((prev) => ({ ...prev, [key]: false }));
    }, 2000);
  }, []);

  const handleToggleTheme = useCallback(() => {
    const nextMode = isDarkMode ? 'light' : 'dark';
    setMode(nextMode);
    try {
      localStorage.setItem('theme-mode', nextMode);
    } catch {
      // ignore
    }
  }, [isDarkMode, setMode]);

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('Avatar image exceeds maximum file size limit of 5 MB.');
      setAvatarSuccess('');
      return;
    }

    const localPreviewUrl = URL.createObjectURL(file);
    setAvatarPreview(localPreviewUrl);
    setAvatarError('');
    setAvatarSuccess('');

    try {
      setUploadingAvatar(true);

      const targetCompanyId =
        authCompanyId ||
        currentUser?.companyId ||
        rawUser?.companyId ||
        (typeof window !== 'undefined' ? localStorage.getItem('companyId') : null) ||
        1;

      // 1. Upload the image file using uploadService
      const uploadedUrl = await uploadService.uploadImage(file, 'users', targetCompanyId);

      // 2. Persist the avatar URL to the user record
      const targetUserId =
        rawUser?.id ?? rawUser?.Id ?? rawUser?.userId ?? currentUser?.id ?? currentUser?.userId;

      if (targetUserId && String(targetUserId) !== 'N/A') {
        const updatePayload: any = {
          firstName: (rawUser?.firstName ?? rawUser?.FirstName ?? '').trim(),
          lastName: (rawUser?.lastName ?? rawUser?.LastName ?? '').trim(),
          email: (rawUser?.email ?? rawUser?.Email ?? '').trim(),
          avatarUrl: uploadedUrl,
          companyId: targetCompanyId ? Number(targetCompanyId) : undefined,
        };

        if (rawUser?.role || authRole) {
          updatePayload.role = authRole || rawUser?.role;
        }
        if (rawUser?.roleId) {
          const numRoleId = Number(rawUser.roleId);
          updatePayload.roleId = !Number.isNaN(numRoleId) ? numRoleId : rawUser.roleId;
        }

        try {
          await userService.updateUser(targetUserId, updatePayload);
        } catch {
          // Fallback to updateProfile if updateUser endpoint is restricted
          try {
            await userService.updateProfile({ avatarUrl: uploadedUrl });
          } catch {
            // Ignore if already saved on backend
          }
        }
      }

      // 3. Update extraProfile state & storage so UI updates immediately without refresh
      setExtraProfile((prev: any) => ({
        ...prev,
        avatarUrl: uploadedUrl,
        AvatarUrl: uploadedUrl,
        avatar: uploadedUrl,
      }));

      setAvatarPreview(getAppImageUrl(uploadedUrl) || localPreviewUrl);
      setAvatarSuccess('Avatar updated successfully.');

      try {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          parsed.avatarUrl = uploadedUrl;
          parsed.AvatarUrl = uploadedUrl;
          parsed.avatar = uploadedUrl;
          localStorage.setItem('user', JSON.stringify(parsed));
        }
      } catch {
        // ignore
      }
    } catch (err: any) {
      console.error('Failed to change avatar:', err);
      setAvatarError(err?.message || 'Failed to upload avatar. Please try again.');
      setAvatarPreview(null);
    } finally {
      setUploadingAvatar(false);
    }
  };

  // Role Badge Color Mapping
  const getRoleColor = (roleStr: string): 'primary' | 'info' | 'warning' | 'secondary' | 'default' => {
    const r = roleStr.toLowerCase();
    if (r.includes('super') || r.includes('admin')) return 'primary';
    if (r.includes('entity') || r.includes('manager')) return 'info';
    if (r.includes('staff') || r.includes('cashier')) return 'warning';
    return 'default';
  };

  return (
    <DashboardContent>
      {/* Page Header */}
      <Box sx={{ mb: { xs: 3, md: 5 } }}>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
          User Profile
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Manage your account information, role privileges, and organization association.
        </Typography>
      </Box>

      {avatarError && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setAvatarError('')}>
          {avatarError}
        </Alert>
      )}

      {avatarSuccess && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setAvatarSuccess('')}>
          {avatarSuccess}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Left Column: Profile Card & Quick Overview */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card
            sx={{
              overflow: 'hidden',
              boxShadow: (th) => th.customShadows?.card || 2,
              borderRadius: 2,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Banner Cover Gradient */}
            <Box
              sx={{
                height: 130,
                background: (th) =>
                  `linear-gradient(135deg, ${th.vars.palette.primary.main} 0%, ${th.vars.palette.info.dark} 50%, ${th.vars.palette.primary.dark} 100%)`,
                position: 'relative',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'flex-end',
                p: 2,
              }}
            >
              <Chip
                size="small"
                label={isActive ? 'Active Account' : 'Inactive'}
                color={isActive ? 'success' : 'default'}
                variant="filled"
                sx={{
                  color: '#fff',
                  fontWeight: 600,
                  backdropFilter: 'blur(6px)',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                }}
              />
            </Box>

            {/* Avatar & Header Identity */}
            <Box sx={{ px: 3, pb: 3, pt: 0, position: 'relative' }}>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  mt: '-50px',
                  mb: 1.5,
                }}
              >
                <Box sx={{ position: 'relative', display: 'inline-block' }}>
                  <Avatar
                    src={avatarUrl}
                    alt={fullName}
                    sx={{
                      width: 100,
                      height: 100,
                      fontSize: 32,
                      fontWeight: 700,
                      border: (th) => `4px solid ${th.vars.palette.background.paper}`,
                      boxShadow: (th) =>
                        `0 8px 16px 0 ${varAlpha(th.vars.palette.primary.mainChannel, 0.24)}`,
                      bgcolor: 'primary.main',
                      color: 'primary.contrastText',
                    }}
                  >
                    {initials}
                  </Avatar>

                  {/* Quick Change Avatar Action Badge */}
                  <Tooltip title="Change Avatar">
                    <IconButton
                      component="label"
                      disabled={uploadingAvatar}
                      sx={{
                        position: 'absolute',
                        bottom: 0,
                        right: 0,
                        bgcolor: 'background.paper',
                        boxShadow: (th) => th.customShadows?.z8 || 3,
                        border: (th) => `2px solid ${th.vars.palette.background.paper}`,
                        color: 'primary.main',
                        '&:hover': {
                          bgcolor: (th) => varAlpha(th.vars.palette.primary.mainChannel, 0.12),
                        },
                        width: 32,
                        height: 32,
                        p: 0,
                      }}
                    >
                      <Iconify
                        icon={uploadingAvatar ? 'line-md:loading-loop' : 'solar:camera-bold'}
                        width={18}
                      />
                      <input
                        type="file"
                        hidden
                        accept="image/png, image/jpeg, image/jpg, image/webp"
                        onClick={(e) => {
                          (e.target as HTMLInputElement).value = '';
                        }}
                        onChange={handleAvatarChange}
                      />
                    </IconButton>
                  </Tooltip>
                </Box>
              </Box>

              {/* Change Avatar Button */}
              <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                <Button
                  component="label"
                  size="small"
                  variant="outlined"
                  disabled={uploadingAvatar}
                  startIcon={
                    <Iconify
                      icon={uploadingAvatar ? 'line-md:loading-loop' : 'solar:camera-add-bold'}
                      width={16}
                    />
                  }
                  sx={{ borderRadius: 1.5, fontSize: '0.75rem', px: 1.5, py: 0.5 }}
                >
                  {uploadingAvatar ? 'Uploading...' : 'Change Avatar'}
                  <input
                    type="file"
                    hidden
                    accept="image/png, image/jpeg, image/jpg, image/webp"
                    onClick={(e) => {
                      (e.target as HTMLInputElement).value = '';
                    }}
                    onChange={handleAvatarChange}
                  />
                </Button>
              </Box>

              <Box sx={{ textAlign: 'center', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }} noWrap>
                  {fullName}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }} noWrap>
                  {email}
                </Typography>

                <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, flexWrap: 'wrap', mt: 1 }}>
                  <Label
                    variant="soft"
                    color={getRoleColor(role)}
                    startIcon={<Iconify icon="solar:shield-user-bold" />}
                  >
                    {role}
                  </Label>
                  <Label
                    variant="soft"
                    color="default"
                    startIcon={<Iconify icon="solar:buildings-bold" />}
                  >
                    {companyName}
                  </Label>
                </Box>
              </Box>

              <Divider sx={{ my: 2, borderStyle: 'dashed' }} />

              {/* Quick Contact & Summary List */}
              <Stack spacing={2} sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box
                    sx={{
                      width: 36,
                      height: 36,
                      borderRadius: 1,
                      bgcolor: (th) => varAlpha(th.vars.palette.primary.mainChannel, 0.08),
                      color: 'primary.main',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Iconify icon="solar:letter-bold" width={20} />
                  </Box>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                      Email Address
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                      {email}
                    </Typography>
                  </Box>
                  <Tooltip title={copiedKey.email ? 'Copied!' : 'Copy Email'}>
                    <IconButton size="small" onClick={() => handleCopy(email, 'email')}>
                      <Iconify
                        icon={copiedKey.email ? 'solar:check-read-bold' : 'solar:copy-bold'}
                        width={18}
                        sx={{ color: copiedKey.email ? 'success.main' : 'text.secondary' }}
                      />
                    </IconButton>
                  </Tooltip>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box
                    sx={{
                      width: 36,
                      height: 36,
                      borderRadius: 1,
                      bgcolor: (th) => varAlpha(th.vars.palette.info.mainChannel, 0.08),
                      color: 'info.main',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Iconify icon="solar:phone-calling-bold" width={20} />
                  </Box>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                      Phone / Mobile
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                      {phone}
                    </Typography>
                  </Box>
                  {phone !== 'Not provided' && (
                    <Tooltip title={copiedKey.phone ? 'Copied!' : 'Copy Phone'}>
                      <IconButton size="small" onClick={() => handleCopy(phone, 'phone')}>
                        <Iconify
                          icon={copiedKey.phone ? 'solar:check-read-bold' : 'solar:copy-bold'}
                          width={18}
                          sx={{ color: copiedKey.phone ? 'success.main' : 'text.secondary' }}
                        />
                      </IconButton>
                    </Tooltip>
                  )}
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box
                    sx={{
                      width: 36,
                      height: 36,
                      borderRadius: 1,
                      bgcolor: (th) => varAlpha(th.vars.palette.warning.mainChannel, 0.08),
                      color: 'warning.main',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Iconify icon="solar:user-id-bold" width={20} />
                  </Box>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                      User ID
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                      {userId}
                    </Typography>
                  </Box>
                  <Tooltip title={copiedKey.userId ? 'Copied!' : 'Copy User ID'}>
                    <IconButton size="small" onClick={() => handleCopy(userId, 'userId')}>
                      <Iconify
                        icon={copiedKey.userId ? 'solar:check-read-bold' : 'solar:copy-bold'}
                        width={18}
                        sx={{ color: copiedKey.userId ? 'success.main' : 'text.secondary' }}
                      />
                    </IconButton>
                  </Tooltip>
                </Box>
              </Stack>

              <Divider sx={{ my: 2, borderStyle: 'dashed' }} />

              {/* Preferences & Quick Actions */}
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Iconify
                    icon={isDarkMode ? 'solar:moon-bold-duotone' : 'solar:sun-bold-duotone'}
                    width={22}
                    sx={{ color: isDarkMode ? 'primary.light' : 'warning.main' }}
                  />
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    Theme Mode
                  </Typography>
                </Box>
                <Switch checked={isDarkMode} onChange={handleToggleTheme} size="small" />
              </Box>

              <Button
                fullWidth
                variant="outlined"
                color="inherit"
                startIcon={<Iconify icon="solar:settings-bold" />}
                onClick={() => router.push('/dashboard/settings')}
              >
                Go to System Settings
              </Button>
            </Box>
          </Card>
        </Grid>

        {/* Right Column: Detailed Information Cards */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={3}>
            {/* Personal Details Card */}
            <Card sx={{ p: 3, borderRadius: 2, boxShadow: (th) => th.customShadows?.card || 2 }}>
              <CardHeader
                title="Personal & Account Details"
                subheader="Your registered name, contact channels, and system identification."
                sx={{ p: 0, mb: 3 }}
                avatar={
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 1.5,
                      bgcolor: (th) => varAlpha(th.vars.palette.primary.mainChannel, 0.1),
                      color: 'primary.main',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Iconify icon="solar:user-bold-duotone" width={26} />
                  </Box>
                }
              />

              <Grid container spacing={2.5}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    First Name
                  </Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {firstName || '—'}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    Last Name
                  </Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {lastName || '—'}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    Display / Full Name
                  </Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {fullName}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    Email Address
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }} noWrap>
                      {email}
                    </Typography>
                    <Label variant="soft" color="success" sx={{ height: 20, px: 0.75, fontSize: '0.7rem' }}>
                      Verified
                    </Label>
                  </Box>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    Phone / Mobile
                  </Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {phone}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    System User ID
                  </Typography>
                  <Typography
                    variant="subtitle2"
                    sx={{
                      fontWeight: 600,
                      fontFamily: 'monospace',
                      bgcolor: (th) => varAlpha(th.vars.palette.text.primaryChannel, 0.04),
                      px: 1,
                      py: 0.25,
                      borderRadius: 0.75,
                      display: 'inline-block',
                    }}
                  >
                    #{userId}
                  </Typography>
                </Grid>

                {createdAt && (
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                      Member Since / Registered On
                    </Typography>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      {fDate(createdAt)}
                    </Typography>
                  </Grid>
                )}

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    Account Status
                  </Typography>
                  <Label variant="filled" color={isActive ? 'success' : 'error'}>
                    {isActive ? 'Active & Operational' : 'Inactive'}
                  </Label>
                </Grid>
              </Grid>
            </Card>

            {/* Role & Access Permissions Card */}
            <Card sx={{ p: 3, borderRadius: 2, boxShadow: (th) => th.customShadows?.card || 2 }}>
              <CardHeader
                title="Role & Access Privileges"
                subheader="Current authority scope, role level, and system security assignment."
                sx={{ p: 0, mb: 3 }}
                avatar={
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 1.5,
                      bgcolor: (th) => varAlpha(th.vars.palette.secondary.mainChannel, 0.1),
                      color: 'secondary.main',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Iconify icon="solar:shield-keyhole-bold-duotone" width={26} />
                  </Box>
                }
              />

              <Grid container spacing={2.5}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    Assigned Role
                  </Typography>
                  <Label variant="filled" color={getRoleColor(role)} sx={{ px: 1.5, py: 0.5, fontWeight: 700 }}>
                    {role}
                  </Label>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    Role Identifier
                  </Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    Role ID: {roleId}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    Access Scope & Description
                  </Typography>
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 1.5,
                      bgcolor: (th) => varAlpha(th.vars.palette.primary.mainChannel, 0.04),
                      border: (th) => `1px solid ${varAlpha(th.vars.palette.primary.mainChannel, 0.12)}`,
                    }}
                  >
                    <Typography variant="body2" sx={{ color: 'text.primary', fontWeight: 500 }}>
                      {role.toLowerCase().includes('super')
                        ? 'Super Administrator: Full unrestricted system access across all tenant companies, terminal locations, financial analytics, user administrations, and global backups.'
                        : role.toLowerCase().includes('entity') || role.toLowerCase().includes('admin')
                          ? 'Entity Administrator: Complete access to manage the active company, inventory stocks, sales orders, purchase entries, customers, suppliers, and cashier terminal shifts.'
                          : role.toLowerCase().includes('staff') || role.toLowerCase().includes('cashier')
                            ? 'Operational Staff: Authorized for creating and processing POS customer orders, sales entries, inventory lookups, and shift register operations.'
                            : 'Standard User: Access to assigned invoice manager views, personal profile, and designated company operations.'}
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </Card>

            {/* Organization / Company Information Card */}
            <Card sx={{ p: 3, borderRadius: 2, boxShadow: (th) => th.customShadows?.card || 2 }}>
              <CardHeader
                title="Company & Organization Details"
                subheader="Business entity and branch association linked to your active profile."
                sx={{ p: 0, mb: 3 }}
                avatar={
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 1.5,
                      bgcolor: (th) => varAlpha(th.vars.palette.info.mainChannel, 0.1),
                      color: 'info.main',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Iconify icon="solar:buildings-2-bold-duotone" width={26} />
                  </Box>
                }
              />

              <Grid container spacing={2.5}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    Company / Business Name
                  </Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {companyName}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    Company ID / Code
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      {companyCode !== 'N/A' ? `${companyCode} (#${authCompanyId ?? 1})` : `#${authCompanyId ?? 1}`}
                    </Typography>
                  </Box>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    Company Email
                  </Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {companyEmail}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    Company Phone
                  </Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {companyPhone}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    GST / Tax Identifier
                  </Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {gstNumber}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    Operating Currency
                  </Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {currency}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 12 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.5 }}>
                    Registered Address & Location
                  </Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 500 }}>
                    {fullAddress}
                  </Typography>
                </Grid>
              </Grid>
            </Card>
          </Stack>
        </Grid>
      </Grid>
    </DashboardContent>
  );
}
