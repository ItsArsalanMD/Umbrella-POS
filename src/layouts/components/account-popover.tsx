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
import type { IconButtonProps } from '@mui/material/IconButton';

import { useState, useCallback } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Avatar from '@mui/material/Avatar';
import Switch from '@mui/material/Switch';
import Popover from '@mui/material/Popover';
import Divider from '@mui/material/Divider';
import MenuList from '@mui/material/MenuList';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import { useColorScheme } from '@mui/material/styles';
import MenuItem, { menuItemClasses } from '@mui/material/MenuItem';

import { useRouter, usePathname } from 'src/routes/hooks';

import { getAppImageUrl } from 'src/services/uploadService';

import { Iconify } from 'src/components/iconify';

import { useAuth } from 'src/auth/auth-context';

// ----------------------------------------------------------------------

export type AccountPopoverProps = IconButtonProps & {
  data?: {
    label: string;
    href: string;
    icon?: React.ReactNode;
    info?: React.ReactNode;
  }[];
};

export function AccountPopover({ data = [], sx, ...other }: AccountPopoverProps) {
  const router = useRouter();
  const { currentUser, logout } = useAuth();
  const { mode, setMode } = useColorScheme();

  const pathname = usePathname();

  const isDarkMode = mode === 'dark';

  const handleToggleTheme = useCallback(
    (event?: React.MouseEvent | React.ChangeEvent) => {
      if (event) {
        event.stopPropagation();
      }
      const nextMode = isDarkMode ? 'light' : 'dark';
      setMode(nextMode);
      try {
        localStorage.setItem('theme-mode', nextMode);
      } catch {
        // ignore storage errors
      }
    },
    [isDarkMode, setMode]
  );

  const firstName = currentUser?.firstName ?? '';
  const lastName = currentUser?.lastName ?? '';
  const fullName = `${firstName} ${lastName}`.trim();
  const displayName = fullName || currentUser?.name || currentUser?.email || 'User';
  const email = currentUser?.email || 'user@example.com';
  const role = currentUser?.role || 'User';

  // Generate initials from first and last name for avatar fallback
  const initials =
    `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() ||
    displayName.charAt(0).toUpperCase();

  const [openPopover, setOpenPopover] = useState<HTMLButtonElement | null>(null);

  const handleOpenPopover = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    setOpenPopover(event.currentTarget);
  }, []);

  const handleClosePopover = useCallback(() => {
    setOpenPopover(null);
  }, []);

  const handleClickItem = useCallback(
    (path: string) => {
      handleClosePopover();
      router.push(path);
    },
    [handleClosePopover, router]
  );

  return (
    <>
      <IconButton
        onClick={handleOpenPopover}
        sx={{
          p: '2px',
          width: 40,
          height: 40,
          background: (theme) =>
            `conic-gradient(${theme.vars.palette.primary.light}, ${theme.vars.palette.warning.light}, ${theme.vars.palette.primary.light})`,
          ...sx,
        }}
        {...other}
      >
        <Avatar
          src={getAppImageUrl(currentUser?.avatarUrl)}
          alt={displayName}
          sx={{ width: 1, height: 1 }}
        >
          {initials}
        </Avatar>
      </IconButton>

      <Popover
        open={!!openPopover}
        anchorEl={openPopover}
        onClose={handleClosePopover}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: { width: 220 },
          },
        }}
      >
        <Box sx={{ p: 2, pb: 1.5 }}>
          <Typography variant="subtitle2" noWrap>
            {displayName}
          </Typography>

          <Typography variant="body2" sx={{ color: 'text.secondary' }} noWrap>
            {email}
          </Typography>

          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {role}
          </Typography>
        </Box>

        <Divider sx={{ borderStyle: 'dashed' }} />

        <MenuList
          disablePadding
          sx={{
            p: 1,
            gap: 0.5,
            display: 'flex',
            flexDirection: 'column',
            [`& .${menuItemClasses.root}`]: {
              px: 1,
              gap: 2,
              borderRadius: 0.75,
              color: 'text.secondary',
              '&:hover': { color: 'text.primary' },
              [`&.${menuItemClasses.selected}`]: {
                color: 'text.primary',
                bgcolor: 'action.selected',
                fontWeight: 'fontWeightSemiBold',
              },
            },
          }}
        >
          {data.map((option) => (
            <MenuItem
              key={option.label}
              selected={option.href === pathname}
              onClick={() => handleClickItem(option.href)}
            >
              {option.icon}
              {option.label}
            </MenuItem>
          ))}

          <MenuItem
            onClick={handleToggleTheme}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              userSelect: 'none',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Iconify
                width={22}
                icon={isDarkMode ? 'solar:moon-bold-duotone' : 'solar:sun-bold-duotone'}
                sx={{ color: isDarkMode ? 'primary.main' : 'warning.main' }}
              />
              <Typography variant="body2" sx={{ color: 'inherit' }}>
                Dark mode
              </Typography>
            </Box>

            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.5,
                bgcolor: (theme) =>
                  isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
                px: 0.5,
                py: 0.25,
                borderRadius: 1,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <Iconify
                icon="solar:sun-bold"
                width={13}
                sx={{
                  color: !isDarkMode ? 'warning.main' : 'text.disabled',
                  transition: 'color 0.2s',
                }}
              />
              <Switch
                size="small"
                checked={isDarkMode}
                onChange={handleToggleTheme}
                inputProps={{ 'aria-label': 'Toggle light/dark mode' }}
                sx={{
                  width: 30,
                  height: 16,
                  padding: 0,
                  '& .MuiSwitch-switchBase': {
                    padding: 0,
                    margin: '2px',
                    transitionDuration: '200ms',
                    '&.Mui-checked': {
                      transform: 'translateX(14px)',
                      color: '#fff',
                      '& + .MuiSwitch-track': {
                        backgroundColor: 'primary.main',
                        opacity: 1,
                        border: 0,
                      },
                    },
                  },
                  '& .MuiSwitch-thumb': {
                    boxSizing: 'border-box',
                    width: 12,
                    height: 12,
                  },
                  '& .MuiSwitch-track': {
                    borderRadius: 16 / 2,
                    backgroundColor: 'action.selected',
                    opacity: 1,
                  },
                }}
              />
              <Iconify
                icon="solar:moon-bold"
                width={13}
                sx={{
                  color: isDarkMode ? 'primary.light' : 'text.disabled',
                  transition: 'color 0.2s',
                }}
              />
            </Box>
          </MenuItem>
        </MenuList>

        <Divider sx={{ borderStyle: 'dashed' }} />

        <Box sx={{ p: 1 }}>
          <Button
            fullWidth
            color="error"
            size="medium"
            variant="text"
            onClick={() => {
              logout();
              router.push('/sign-in');
            }}
          >
            Logout
          </Button>
        </Box>
      </Popover>
    </>
  );
}
