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
import type { Breakpoint } from '@mui/material/styles';

import { useMemo } from 'react';
import { merge } from 'es-toolkit';
import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import { useTheme } from '@mui/material/styles';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';

import { usePathname } from 'src/routes/hooks';

import { useKeyboardShortcuts } from 'src/hooks/use-keyboard-shortcuts';

import { _notifications } from 'src/_mock';

import { Iconify } from 'src/components/iconify';
import { TourTriggerButton } from 'src/components/app-tour';
import { OfflineIndicator } from 'src/components/offline-indicator';

import { useAuth } from 'src/auth/auth-context';

import { NavMobile, NavDesktop } from './nav';
import { layoutClasses } from '../core/classes';
import { _account } from '../nav-config-account';
import { dashboardLayoutVars } from './css-vars';
import { navData } from '../nav-config-dashboard';
import { MainSection } from '../core/main-section';
import { Searchbar } from '../components/searchbar';
import { MenuButton } from '../components/menu-button';
import { HeaderSection } from '../core/header-section';
import { LayoutSection } from '../core/layout-section';
import { AccountPopover } from '../components/account-popover';
import { KeyboardShortcutsHelp } from '../components/keyboard-shortcuts';
import { NotificationsPopover } from '../components/notifications-popover';

import type { MainSectionProps } from '../core/main-section';
import type { HeaderSectionProps } from '../core/header-section';
import type { LayoutSectionProps } from '../core/layout-section';

// ----------------------------------------------------------------------

type LayoutBaseProps = Pick<LayoutSectionProps, 'sx' | 'children' | 'cssVars'>;

export type DashboardLayoutProps = LayoutBaseProps & {
  layoutQuery?: Breakpoint;
  slotProps?: {
    header?: HeaderSectionProps;
    main?: MainSectionProps;
  };
};

function resolvePageTitle(pathname: string): string {
  for (const item of navData) {
    if (item.path === pathname) return item.title;
    if (item.children) {
      const match = item.children.find((c) => c.path === pathname);
      if (match) return match.title;
    }
  }
  if (pathname.startsWith('/orders/create')) return 'POS Register & Checkout';
  if (pathname.startsWith('/orders/quotations')) return 'Price Quotations';
  if (pathname.startsWith('/accounting')) return 'Accounting & General Ledger';
  if (pathname.startsWith('/administration/license')) return 'License & Activation';
  if (pathname.startsWith('/administration/roles')) return 'Roles & Permissions';
  return 'Umbrella POS';
}

export function DashboardLayout({
  sx,
  cssVars,
  children,
  slotProps,
  layoutQuery = 'lg',
}: DashboardLayoutProps) {
  const theme = useTheme();
  const pathname = usePathname();
  const { company, currentUser, role } = useAuth();
  useKeyboardShortcuts();

  const { value: open, onFalse: onClose, onTrue: onOpen } = useBoolean();
  const { value: collapsed, onToggle: onToggleCollapsed } = useBoolean();

  const companyDisplayName = useMemo(() => {
    if (company?.companyName) return company.companyName;
    if (company?.name) return company.name;
    try {
      const raw = localStorage.getItem('company');
      if (raw) {
        const parsed = JSON.parse(raw);
        return parsed?.companyName || parsed?.name || '';
      }
    } catch {
      // ignore invalid JSON
    }
    return '';
  }, [company]);

  const pageTitle = useMemo(() => resolvePageTitle(pathname), [pathname]);

  const renderHeader = () => {
    const headerSlotProps: HeaderSectionProps['slotProps'] = {
      container: {
        maxWidth: false,
      },
    };

    const headerSlots: HeaderSectionProps['slots'] = {
      topArea: (
        <Alert severity="info" sx={{ display: 'none', borderRadius: 0 }}>
          This is an info Alert.
        </Alert>
      ),
      leftArea: (
        <>
          {/** @slot Nav mobile */}
          <MenuButton
            data-tour="mobile-menu-btn"
            onClick={onOpen}
            sx={{ mr: 1, ml: -1, [theme.breakpoints.up(layoutQuery)]: { display: 'none' } }}
          />
          <NavMobile data={navData} open={open} onClose={onClose} />

          {/** @slot Nav collapsible */}
          <IconButton
            onClick={onToggleCollapsed}
            aria-label="Toggle sidebar"
            sx={{
              p: 0.5,
              border: `1px solid ${theme.vars.palette.divider}`,
              borderRadius: 1,
              [theme.breakpoints.down(layoutQuery)]: { display: 'none' },
            }}
          >
            <Iconify
              width={16}
              icon={collapsed ? 'eva:arrow-ios-forward-fill' : 'eva:arrow-ios-back-fill'}
            />
          </IconButton>

          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              ml: 1.5,
              mr: 2,
              minWidth: 0,
            }}
          >
            <Typography
              variant="overline"
              noWrap
              sx={{
                fontSize: 10,
                fontWeight: 700,
                lineHeight: 1.2,
                color: 'text.disabled',
                display: { xs: 'none', sm: 'block' },
              }}
            >
              {companyDisplayName ? `${companyDisplayName} / POS` : 'UMBRELLA INTELLIGENCE / POS'}
            </Typography>
            <Typography variant="subtitle1" noWrap sx={{ fontWeight: 700, lineHeight: 1.25 }}>
              {pageTitle}
            </Typography>
          </Box>
        </>
      ),
      rightArea: (
        <Box
          data-tour="header-tools"
          sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 } }}
        >
          {/** @slot Offline Indicator */}
          <OfflineIndicator />

          {/** @slot Searchbar */}
          <Searchbar />

          {/** @slot Guided Tour */}
          <TourTriggerButton />

          {/** @slot Keyboard Shortcuts */}
          <KeyboardShortcutsHelp />

          {/** @slot Notifications popover */}
          <NotificationsPopover data={_notifications} />

          {/** @slot Operator info pill (desktop) */}
          {currentUser && (
            <Box
              sx={{
                display: { xs: 'none', md: 'flex' },
                flexDirection: 'column',
                alignItems: 'flex-end',
                mr: 0.5,
              }}
            >
              <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.primary', lineHeight: 1.2 }}>
                {currentUser.name || currentUser.email}
              </Typography>
              <Typography variant="caption" sx={{ fontSize: 10.5, color: 'text.secondary', lineHeight: 1.2 }}>
                {role || currentUser.role || 'Staff'}
              </Typography>
            </Box>
          )}

          {/** @slot Account drawer */}
          <AccountPopover data={_account} />
        </Box>
      ),
    };

    return (
      <HeaderSection
        disableElevation
        disableOffset
        layoutQuery={layoutQuery}
        {...slotProps?.header}
        slots={{ ...headerSlots, ...slotProps?.header?.slots }}
        slotProps={merge(headerSlotProps, slotProps?.header?.slotProps ?? {})}
        sx={{
          bgcolor: 'background.paper',
          borderBottom: `1px solid ${theme.vars.palette.divider}`,
          ...(slotProps?.header?.sx as object),
        }}
      />
    );
  };

  const renderFooter = () => null;

  const renderMain = () => <MainSection {...slotProps?.main}>{children}</MainSection>;

  return (
    <LayoutSection
      /** **************************************
       * @Header
       *************************************** */
      headerSection={renderHeader()}
      /** **************************************
       * @Sidebar
       *************************************** */
      sidebarSection={<NavDesktop data={navData} layoutQuery={layoutQuery} collapsed={collapsed} />}
      /** **************************************
       * @Footer
       *************************************** */
      footerSection={renderFooter()}
      /** **************************************
       * @Styles
       *************************************** */
      cssVars={{ ...dashboardLayoutVars(theme, collapsed), ...cssVars }}
      sx={[
        {
          [`& .${layoutClasses.sidebarContainer}`]: {
            [theme.breakpoints.up(layoutQuery)]: {
              pl: 'var(--layout-nav-vertical-width)',
              transition: theme.transitions.create(['padding-left'], {
                easing: 'var(--layout-transition-easing)',
                duration: 'var(--layout-transition-duration)',
              }),
            },
          },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {renderMain()}
    </LayoutSection>
  );
}
