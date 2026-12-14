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
import type { Theme, SxProps, Breakpoint } from '@mui/material/styles';

import { varAlpha } from 'minimal-shared/utils';
import { useRef, useMemo, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import List from '@mui/material/List';
import Collapse from '@mui/material/Collapse';
import ListItem from '@mui/material/ListItem';
import TextField from '@mui/material/TextField';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import ListItemText from '@mui/material/ListItemText';
import InputAdornment from '@mui/material/InputAdornment';
import ListItemButton from '@mui/material/ListItemButton';
import Drawer, { drawerClasses } from '@mui/material/Drawer';
import Popover, { popoverClasses } from '@mui/material/Popover';

import { usePathname } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';

import { Logo } from 'src/components/logo';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

import { useAuth } from 'src/auth/auth-context';

import type { NavChildItem, NavItem as NavItemType } from '../nav-config-dashboard';

// ----------------------------------------------------------------------

export type NavContentProps = {
  data: NavItemType[];
  slots?: {
    topArea?: React.ReactNode;
    bottomArea?: React.ReactNode;
  };
  collapsed?: boolean;
  sx?: SxProps<Theme>;
};

export function NavDesktop({
  sx,
  data,
  slots,
  collapsed,
  layoutQuery,
}: NavContentProps & { layoutQuery: Breakpoint; collapsed?: boolean }) {
  const theme = useTheme();

  return (
    <Box
      className="no-print"
      data-tour="sidebar-nav"
      sx={{
        pt: 2,
        px: 2,
        top: 0,
        left: 0,
        height: 1,
        display: 'none',
        position: 'fixed',
        flexDirection: 'column',
        bgcolor: theme.vars.palette.background.paper,
        zIndex: 'var(--layout-nav-zIndex)',
        width: 'var(--layout-nav-vertical-width)',
        borderRight: `1px solid ${theme.vars.palette.divider}`,
        transition: theme.transitions.create(['width'], {
          easing: 'var(--layout-transition-easing)',
          duration: 'var(--layout-transition-duration)',
        }),
        [theme.breakpoints.up(layoutQuery)]: {
          display: 'flex',
        },
        ...sx,
      }}
    >
      <NavContent data={data} slots={slots} collapsed={collapsed} />
    </Box>
  );
}

// ----------------------------------------------------------------------

export function NavMobile({
  sx,
  data,
  open,
  slots,
  onClose,
}: NavContentProps & { open: boolean; onClose: () => void }) {
  const pathname = usePathname();

  useEffect(() => {
    if (open) {
      onClose();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      className="no-print"
      sx={{
        [`& .${drawerClasses.paper}`]: {
          pt: 2,
          px: 2,
          overflow: 'unset',
          width: 'var(--layout-nav-mobile-width)',
          ...sx,
        },
      }}
    >
      <NavContent data={data} slots={slots} />
    </Drawer>
  );
}

// ----------------------------------------------------------------------

export function NavContent({ data, slots, sx, collapsed }: NavContentProps) {
  const pathname = usePathname();
  const { role: userRole, isSuperAdmin, hasAnyPermission } = useAuth();
  const [navSearch, setNavSearch] = useState('');

  const isAllowed = useCallback(
    (entry: { permission?: string | string[]; roles?: string[] }) => {
      if (isSuperAdmin) return true;
      if (entry.permission) {
        const keys = Array.isArray(entry.permission) ? entry.permission : [entry.permission];
        return hasAnyPermission(keys);
      }
      if (entry.roles && entry.roles.length > 0) {
        return entry.roles.some((r) => r.toLowerCase() === userRole.toLowerCase());
      }
      return true;
    },
    [hasAnyPermission, isSuperAdmin, userRole]
  );

  const filteredData = useMemo(() => {
    const query = navSearch.trim().toLowerCase();

    return data
      .map((item) => {
        if (!isAllowed(item)) return null;

        const allowedChildren = item.children?.filter((child) => isAllowed(child));

        if (item.children && (!allowedChildren || allowedChildren.length === 0)) {
          return null;
        }

        if (query) {
          const titleMatches = item.title.toLowerCase().includes(query);
          const matchingChildren = allowedChildren?.filter((c) =>
            c.title.toLowerCase().includes(query)
          );

          if (!titleMatches && (!matchingChildren || matchingChildren.length === 0)) {
            return null;
          }

          return {
            ...item,
            children: titleMatches ? allowedChildren : matchingChildren,
          };
        }

        return {
          ...item,
          children: allowedChildren,
        };
      })
      .filter(Boolean) as NavItemType[];
  }, [data, isAllowed, navSearch]);

  return (
    <>
      <Box sx={{ px: 0.5, mb: 2 }}>
        <Logo href="/dashboard" isSingle={collapsed} />
      </Box>

      {!collapsed && (
        <Box sx={{ mb: 1.5 }}>
          <TextField
            fullWidth
            size="small"
            value={navSearch}
            onChange={(e) => setNavSearch(e.target.value)}
            placeholder="Find a section..."
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Iconify
                      icon="eva:search-fill"
                      width={16}
                      sx={{ color: 'text.disabled' }}
                    />
                  </InputAdornment>
                ),
                sx: { height: 36, fontSize: 12.5, borderRadius: 1 },
              },
            }}
          />
        </Box>
      )}

      {slots?.topArea}

      <Scrollbar fillContent>
        <Box
          component="nav"
          sx={[
            {
              display: 'flex',
              flex: '1 1 auto',
              flexDirection: 'column',
              pb: 2,
            },
            ...(Array.isArray(sx) ? sx : [sx]),
          ]}
        >
          <Box
            component="div"
            sx={{
              gap: 0.5,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {filteredData.map((item, idx) => {
              const showSubheader =
                !collapsed &&
                Boolean(item.subheader) &&
                (idx === 0 || filteredData[idx - 1]?.subheader !== item.subheader);

              return (
                <Box component="div" key={item.title} sx={{ display: 'block' }}>
                  {showSubheader && (
                    <Typography
                      variant="overline"
                      sx={{
                        display: 'block',
                        px: 1.5,
                        pt: idx === 0 ? 0.5 : 1.5,
                        pb: 0.5,
                        fontSize: 10,
                        fontWeight: 700,
                        letterSpacing: 0.8,
                        color: 'text.disabled',
                      }}
                    >
                      {item.subheader}
                    </Typography>
                  )}

                  <NavItemRow
                    item={item}
                    pathname={pathname}
                    collapsed={collapsed}
                    forceOpen={Boolean(navSearch.trim())}
                  />
                </Box>
              );
            })}
          </Box>
        </Box>
      </Scrollbar>

      {slots?.bottomArea ??
        (!collapsed && (
          <Box
            sx={{
              mt: 1,
              mb: 1.5,
              p: 1.25,
              borderRadius: 1,
              bgcolor: 'success.lighter',
              border: (theme) => `1px solid ${theme.vars.palette.success.main}`,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <Iconify
              icon="solar:shield-check-bold-duotone"
              width={18}
              sx={{ color: 'success.main', flexShrink: 0 }}
            />
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="caption"
                sx={{ display: 'block', fontWeight: 700, color: 'success.dark', lineHeight: 1.2 }}
              >
                Shared Cloud POS
              </Typography>
              <Typography
                variant="caption"
                sx={{ display: 'block', fontSize: 10, color: 'success.main', lineHeight: 1.2 }}
              >
                ZATCA &amp; GL Synced
              </Typography>
            </Box>
          </Box>
        ))}
    </>
  );
}

// ----------------------------------------------------------------------

function NavItemRow({
  item,
  pathname,
  collapsed,
  forceOpen = false,
}: {
  item: NavItemType;
  pathname: string;
  collapsed?: boolean;
  forceOpen?: boolean;
}) {
  const isChildActive = item.children?.some((child) => child.path === pathname) ?? false;
  const [open, setOpen] = useState(isChildActive);
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isChildActive || forceOpen) {
      setOpen(true);
    }
  }, [isChildActive, forceOpen]);

  const handleOpen = useCallback((event: React.MouseEvent<HTMLElement>) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setAnchorEl(event.currentTarget);
  }, []);

  const handleClose = useCallback(() => {
    timeoutRef.current = setTimeout(() => {
      setAnchorEl(null);
    }, 100);
  }, []);

  const handleToggle = useCallback(() => {
    setOpen((prev) => !prev);
  }, []);

  const openPopover = Boolean(anchorEl);
  const isActived = item.path === pathname || isChildActive;
  const filteredChildren: NavChildItem[] = item.children || [];

  const renderContent = (
    <ListItemButton
      disableGutters
      onMouseEnter={collapsed && filteredChildren.length > 0 ? handleOpen : undefined}
      onMouseLeave={collapsed && filteredChildren.length > 0 ? handleClose : undefined}
      {...(filteredChildren.length === 0 && {
        component: RouterLink,
        href: item.path,
      })}
      onClick={filteredChildren.length > 0 ? handleToggle : undefined}
      sx={[
        (theme) => ({
          pl: 1.5,
          py: 0.9,
          gap: 1.5,
          pr: 1.5,
          borderRadius: 1,
          typography: 'body2',
          fontSize: 13,
          fontWeight: 600,
          color: theme.vars.palette.text.secondary,
          minHeight: 40,
          '&:hover': {
            color: theme.vars.palette.text.primary,
            bgcolor: theme.vars.palette.background.neutral,
          },
          ...(isActived && {
            fontWeight: 700,
            color: theme.vars.palette.primary.main,
            bgcolor: theme.vars.palette.primary.lighter,
            '&:hover': {
              color: theme.vars.palette.primary.main,
              bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, 0.16),
            },
          }),
        }),
      ]}
    >
      <Box
        component="span"
        sx={{
          width: 22,
          height: 22,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {item.icon}
      </Box>

      {!collapsed && (
        <Box component="span" sx={{ flexGrow: 1, truncate: 'ellipsis' }}>
          {item.title}
        </Box>
      )}

      {item.info && !collapsed && item.info}

      {filteredChildren.length > 0 && !collapsed && (
        <Iconify
          width={15}
          icon={open ? 'eva:arrow-ios-downward-fill' : 'eva:arrow-ios-forward-fill'}
          sx={{ ml: 0.5, flexShrink: 0 }}
        />
      )}
    </ListItemButton>
  );

  return (
    <ListItem component="div" disableGutters disablePadding sx={{ display: 'block' }}>
      {renderContent}

      {filteredChildren.length > 0 && !collapsed && (
        <Collapse in={open} timeout="auto" unmountOnExit>
          <List component="div" disablePadding sx={{ pl: 2.5, mt: 0.25 }}>
            {filteredChildren.map((child) => {
              const isChildActived = child.path === pathname;

              return (
                <ListItemButton
                  key={child.path + child.title}
                  component={RouterLink}
                  href={child.path}
                  sx={[
                    (theme) => ({
                      pl: 2,
                      py: 0.65,
                      borderRadius: 1,
                      typography: 'body2',
                      fontSize: 12.5,
                      fontWeight: 500,
                      color: theme.vars.palette.text.secondary,
                      '&:hover': {
                        color: theme.vars.palette.text.primary,
                        bgcolor: theme.vars.palette.background.neutral,
                      },
                      ...(isChildActived && {
                        fontWeight: 700,
                        color: theme.vars.palette.primary.main,
                        bgcolor: theme.vars.palette.primary.lighter,
                      }),
                    }),
                  ]}
                >
                  <Box
                    component="span"
                    sx={{
                      width: 4,
                      height: 4,
                      borderRadius: '50%',
                      bgcolor: 'currentColor',
                      mr: 1.5,
                      ...(isChildActived && {
                        transform: 'scale(1.8)',
                        bgcolor: 'primary.main',
                      }),
                    }}
                  />
                  <ListItemText
                    primary={child.title}
                    primaryTypographyProps={{ typography: 'body2', fontSize: 12.5 }}
                  />
                </ListItemButton>
              );
            })}
          </List>
        </Collapse>
      )}

      {filteredChildren.length > 0 && collapsed && (
        <Popover
          open={openPopover}
          anchorEl={anchorEl}
          onClose={handleClose}
          anchorOrigin={{ vertical: 'center', horizontal: 'right' }}
          transformOrigin={{ vertical: 'center', horizontal: 'left' }}
          slotProps={{
            paper: {
              onMouseEnter: () => {
                if (timeoutRef.current) clearTimeout(timeoutRef.current);
              },
              onMouseLeave: handleClose,
              sx: {
                width: 200,
                boxShadow: (theme) => theme.customShadows.dropdown,
                border: (theme) => `1px solid ${theme.vars.palette.divider}`,
                ...(filteredChildren.length > 10 && { maxHeight: 320, overflowY: 'auto' }),
              },
            },
          }}
          sx={{ pointerEvents: 'none', [`& .${popoverClasses.paper}`]: { pointerEvents: 'auto' } }}
        >
          <List component="div" disablePadding sx={{ p: 0.5 }}>
            {filteredChildren.map((child) => {
              const isChildActived = child.path === pathname;

              return (
                <ListItemButton
                  key={child.path + child.title}
                  component={RouterLink}
                  href={child.path}
                  onClick={handleClose}
                  sx={[
                    (theme) => ({
                      pl: 1.5,
                      py: 0.75,
                      borderRadius: 1,
                      typography: 'body2',
                      fontWeight: 500,
                      color: theme.vars.palette.text.secondary,
                      ...(isChildActived && {
                        fontWeight: 700,
                        color: theme.vars.palette.primary.main,
                        bgcolor: theme.vars.palette.primary.lighter,
                      }),
                    }),
                  ]}
                >
                  <ListItemText
                    primary={child.title}
                    primaryTypographyProps={{ typography: 'body2', fontSize: 13 }}
                  />
                </ListItemButton>
              );
            })}
          </List>
        </Popover>
      )}
    </ListItem>
  );
}
