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
import { useLocation } from 'react-router-dom';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

import { useRouter } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';

import { Logo } from 'src/components/logo';
import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { useAuth } from 'src/auth/auth-context';

// ----------------------------------------------------------------------

type NotFoundViewProps = {
  title?: string;
  message?: string;
};

export function NotFoundView({
  title = 'Oops! Page not found',
  message = "Sorry, we couldn’t find the page you’re looking for. Perhaps you’ve mistyped the URL, or the page has moved.",
}: NotFoundViewProps) {
  const router = useRouter();
  const location = useLocation();

  let isAuthenticated = false;
  try {
    const auth = useAuth();
    isAuthenticated = Boolean(auth?.isAuthenticated);
  } catch {
    isAuthenticated = false;
  }

  const isInsideDashboard = location.pathname.startsWith('/dashboard');
  const homeHref = isAuthenticated ? '/dashboard' : '/';
  const homeLabel = isAuthenticated ? 'Go to Dashboard' : 'Go to Home';

  const quickLinks = isAuthenticated
    ? [
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Orders', href: '/dashboard/order/manage' },
        { label: 'Products', href: '/dashboard/products' },
        { label: 'Customers', href: '/dashboard/customer/manage' },
        { label: 'Suppliers', href: '/dashboard/suppliers' },
      ]
    : [
        { label: 'Sign In', href: '/sign-in' },
        { label: 'Forgot Password', href: '/forgot-password' },
      ];

  const content = (
    <Container
      maxWidth="md"
      sx={{
        py: isInsideDashboard ? 6 : 8,
        display: 'flex',
        alignItems: 'center',
        flexDirection: 'column',
        justifyContent: 'center',
        textAlign: 'center',
      }}
    >
      <Label
        color="error"
        variant="soft"
        sx={{
          mb: 2,
          px: 1.5,
          py: 0.5,
          fontWeight: 700,
          fontSize: '0.85rem',
          letterSpacing: 0.5,
        }}
      >
        404 • PAGE NOT FOUND
      </Label>

      <Typography variant="h3" sx={{ mb: 1.5, fontWeight: 800 }}>
        {title}
      </Typography>

      <Typography
        sx={{
          color: 'text.secondary',
          maxWidth: 520,
          mb: 4,
          fontSize: { xs: '0.95rem', sm: '1.05rem' },
          lineHeight: 1.6,
        }}
      >
        {message}
      </Typography>

      <Box
        sx={{
          position: 'relative',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          my: { xs: 2, sm: 3 },
          '&::after': {
            content: '""',
            position: 'absolute',
            width: 280,
            height: 120,
            bottom: -10,
            borderRadius: '50%',
            filter: 'blur(30px)',
            bgcolor: (theme) => varAlpha(theme.vars.palette.primary.mainChannel, 0.18),
            zIndex: 0,
          },
        }}
      >
        <Box
          component="img"
          src="/assets/illustrations/illustration-404.svg"
          alt="404 Not Found"
          sx={{
            width: { xs: 260, sm: 340 },
            height: 'auto',
            position: 'relative',
            zIndex: 1,
            transition: 'transform 0.3s ease',
            '&:hover': {
              transform: 'scale(1.03)',
            },
          }}
        />
      </Box>

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ mt: 3, mb: 4, width: { xs: '100%', sm: 'auto' } }}
      >
        <Button
          component={RouterLink}
          href={homeHref}
          size="large"
          variant="contained"
          color="primary"
          startIcon={<Iconify icon="solar:home-angle-bold-duotone" width={20} />}
          sx={{ px: 3, py: 1.25, fontWeight: 700 }}
        >
          {homeLabel}
        </Button>

        <Button
          size="large"
          variant="outlined"
          color="inherit"
          onClick={() => {
            if (window.history.length > 1) {
              router.back();
            } else {
              router.push(homeHref);
            }
          }}
          startIcon={
            <Box
              component="span"
              sx={{ display: 'inline-flex', transform: 'rotate(180deg)' }}
            >
              <Iconify icon="eva:arrow-ios-forward-fill" width={20} />
            </Box>
          }
          sx={{ px: 3, py: 1.25, fontWeight: 600 }}
        >
          Go Back
        </Button>
      </Stack>

      {/* Helpful Links Box */}
      <Card
        variant="outlined"
        sx={{
          p: 2.5,
          maxWidth: 540,
          width: '100%',
          bgcolor: (theme) => varAlpha(theme.vars.palette.grey['500Channel'], 0.04),
          borderColor: (theme) => varAlpha(theme.vars.palette.grey['500Channel'], 0.16),
          borderRadius: 2,
        }}
      >
        <Typography variant="subtitle2" sx={{ mb: 1.5, color: 'text.secondary' }}>
          Looking for one of these pages?
        </Typography>

        <Stack
          direction="row"
          flexWrap="wrap"
          justifyContent="center"
          gap={1}
        >
          {quickLinks.map((link) => (
            <Chip
              key={link.href}
              label={link.label}
              component={RouterLink}
              href={link.href}
              clickable
              variant="outlined"
              size="medium"
              sx={{
                fontWeight: 600,
                borderColor: (theme) => varAlpha(theme.vars.palette.grey['500Channel'], 0.24),
                bgcolor: (theme) => varAlpha(theme.vars.palette.background.paperChannel, 0.8),
                '&:hover': {
                  borderColor: 'primary.main',
                  bgcolor: (theme) => varAlpha(theme.vars.palette.primary.mainChannel, 0.08),
                  color: 'primary.main',
                },
              }}
            />
          ))}
        </Stack>
      </Card>
    </Container>
  );

  if (isInsideDashboard) {
    return content;
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
        position: 'relative',
        overflow: 'hidden',
        background: (theme) =>
          `radial-gradient(circle at 50% 20%, ${varAlpha(
            theme.vars.palette.primary.mainChannel,
            0.05
          )} 0%, transparent 60%)`,
      }}
    >
      {/* Top Header */}
      <Box
        component="header"
        sx={{
          py: 2,
          px: { xs: 2.5, sm: 4 },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: (theme) => `1px solid ${varAlpha(theme.vars.palette.grey['500Channel'], 0.12)}`,
          backdropFilter: 'blur(8px)',
          bgcolor: (theme) => varAlpha(theme.vars.palette.background.defaultChannel, 0.8),
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}
      >
        <Logo href={homeHref} />

        <Button
          component={RouterLink}
          href={homeHref}
          variant="text"
          color="inherit"
          size="small"
          sx={{ fontWeight: 600 }}
        >
          {isAuthenticated ? 'Dashboard' : 'Sign In'}
        </Button>
      </Box>

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flex: '1 1 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {content}
      </Box>

      {/* Footer */}
      <Box
        component="footer"
        sx={{
          py: 2.5,
          px: 2,
          textAlign: 'center',
          borderTop: (theme) => `1px solid ${varAlpha(theme.vars.palette.grey['500Channel'], 0.08)}`,
        }}
      >
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          © {new Date().getFullYear()} Umbrella Intelligence Private Limited. All Rights Reserved.
        </Typography>
      </Box>
    </Box>
  );
}
