/*
 * Project: Umbrella-POS
 * Permission-based route and UI element guard with SuperAdmin bypass
 */
import type { ReactNode } from 'react';

import { Navigate } from 'react-router-dom';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';

import { Iconify } from 'src/components/iconify';

import { useAuth } from './auth-context';

// ----------------------------------------------------------------------

export interface PermissionGuardProps {
  /** Single required permission key (e.g., 'pos.sell') */
  permission?: string;
  /** Multiple acceptable permission keys (user needs at least one) */
  anyOf?: string[];
  /** Optional fallback element when denied; if omitted and showAccessDenied is true, renders an Access Denied card */
  fallback?: ReactNode;
  /** Optional redirect path when denied */
  redirectTo?: string;
  /** When true and no fallback/redirectTo is provided, renders an Access Denied card instead of null */
  showAccessDenied?: boolean;
  children: ReactNode;
}

export function PermissionGuard({
  permission,
  anyOf,
  fallback,
  redirectTo,
  showAccessDenied = false,
  children,
}: PermissionGuardProps) {
  const { isSuperAdmin, hasPermission, hasAnyPermission } = useAuth();

  const keys: string[] = [];
  if (permission) keys.push(permission);
  if (anyOf && anyOf.length > 0) keys.push(...anyOf);

  const allowed =
    isSuperAdmin ||
    keys.length === 0 ||
    (keys.length === 1 ? hasPermission(keys[0]) : hasAnyPermission(keys));

  if (allowed) {
    return <>{children}</>;
  }

  if (redirectTo) {
    return <Navigate to={redirectTo} replace />;
  }

  if (fallback !== undefined) {
    return <>{fallback}</>;
  }

  if (!showAccessDenied) {
    return null;
  }

  return (
    <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}>
      <Card sx={{ maxWidth: 480, width: '100%', p: 4, textAlign: 'center' }}>
        <Box
          sx={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            bgcolor: 'error.lighter',
            color: 'error.main',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 2,
          }}
        >
          <Iconify icon="solar:shield-warning-bold-duotone" width={28} />
        </Box>
        <Typography variant="h6" fontWeight={700} gutterBottom>
          Access Restricted
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Your role does not include permission to access this module. Contact your system
          administrator if you require access.
        </Typography>
      </Card>
    </Box>
  );
}
