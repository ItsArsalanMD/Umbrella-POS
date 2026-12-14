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
import type { LinkProps } from '@mui/material/Link';

import { varAlpha, mergeClasses } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import { styled, useColorScheme } from '@mui/material/styles';

import { RouterLink } from 'src/routes/components';

import { logoClasses } from './classes';

// ----------------------------------------------------------------------

export type LogoProps = LinkProps & {
  isSingle?: boolean;
  disabled?: boolean;
  showPos?: boolean;
};

export function Logo({
  sx,
  disabled,
  className,
  href = '/',
  isSingle = false,
  showPos = true,
  ...other
}: LogoProps) {
  const { mode, systemMode } = useColorScheme();
  const isDark = mode === 'dark' || (mode === 'system' && systemMode === 'dark');

  const lightSrc = isSingle
    ? '/assets/logo/umbrella-mark.webp'
    : '/assets/logo/umbrella-logo.webp';
  const darkSrc = isSingle
    ? '/assets/logo/umbrella-mark-white.webp'
    : '/assets/logo/umbrella-logo-white.webp';

  return (
    <LogoRoot
      component={RouterLink}
      href={href}
      aria-label="Umbrella-POS Logo"
      underline="none"
      className={mergeClasses([logoClasses.root, className])}
      sx={[
        {
          width: isSingle ? 40 : 'auto',
          height: 40,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: isSingle ? 'center' : 'flex-start',
          ...(disabled && { pointerEvents: 'none' }),
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...other}
    >
      {/* Light theme logo (for white theme) */}
      <Box
        component="img"
        alt="Umbrella-POS"
        src={lightSrc}
        className="logo-img-light"
        sx={{
          height: '100%',
          width: isSingle ? 40 : 'auto',
          maxHeight: 40,
          maxWidth: isSingle ? 40 : 180,
          objectFit: 'contain',
          display: isDark ? 'none' : 'block',
          '[data-color-scheme="dark"] &': {
            display: 'none !important',
          },
          '[data-color-scheme="light"] &': {
            display: 'block !important',
          },
        }}
      />

      {/* Dark theme logo (for dark theme) */}
      <Box
        component="img"
        alt="Umbrella-POS"
        src={darkSrc}
        className="logo-img-dark"
        sx={{
          height: '100%',
          width: isSingle ? 40 : 'auto',
          maxHeight: 40,
          maxWidth: isSingle ? 40 : 180,
          objectFit: 'contain',
          display: isDark ? 'block' : 'none',
          '[data-color-scheme="dark"] &': {
            display: 'block !important',
          },
          '[data-color-scheme="light"] &': {
            display: 'none !important',
          },
        }}
      />

      {/* POS label written after logo to utilize white space */}
      {!isSingle && showPos && (
        <Box
          component="span"
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 1,
            ml: 1.25,
            flexShrink: 0,
          }}
        >
          <Box
            component="span"
            sx={{
              width: '1.5px',
              height: 22,
              borderRadius: 1,
              bgcolor: (theme) => varAlpha(theme.vars.palette.grey['500Channel'], 0.28),
            }}
          />
          <Box
            component="span"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              px: 1.2,
              py: 0.35,
              borderRadius: 1,
              fontSize: 15,
              fontWeight: 900,
              letterSpacing: 1.5,
              lineHeight: 1,
              userSelect: 'none',
              color: 'primary.main',
              bgcolor: (theme) => varAlpha(theme.vars.palette.primary.mainChannel, 0.12),
              border: (theme) => `1px solid ${varAlpha(theme.vars.palette.primary.mainChannel, 0.28)}`,
              transition: (theme) =>
                theme.transitions.create(['all'], {
                  duration: theme.transitions.duration.shorter,
                }),
              '[data-color-scheme="dark"] &': {
                color: 'primary.light',
                bgcolor: (theme) => varAlpha(theme.vars.palette.primary.mainChannel, 0.2),
                borderColor: (theme) => varAlpha(theme.vars.palette.primary.mainChannel, 0.4),
              },
            }}
          >
            POS
          </Box>
        </Box>
      )}
    </LogoRoot>
  );
}

// ----------------------------------------------------------------------

const LogoRoot = styled(Link)(() => ({
  flexShrink: 0,
  color: 'transparent',
  display: 'inline-flex',
  alignItems: 'center',
  verticalAlign: 'middle',
}));
