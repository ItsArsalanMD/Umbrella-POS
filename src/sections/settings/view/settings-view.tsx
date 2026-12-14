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

import { useState, useEffect } from 'react';
import { Link as RouterLink } from 'react-router-dom';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useColorScheme } from '@mui/material/styles';
import FormControlLabel from '@mui/material/FormControlLabel';

import {
  CURRENCY_OPTIONS,
  getStoredCurrency,
  setStoredCurrency,
} from 'src/utils/format-number';

import { DashboardContent } from 'src/layouts/dashboard';
import { companyService } from 'src/services/company-service';

import { Iconify } from 'src/components/iconify';

import { useAuth } from 'src/auth/auth-context';

export function SettingsView() {
  const { mode, setMode } = useColorScheme();
  const isDarkMode = mode === 'dark';
  const { companyId, company, setCompany } = useAuth();
  const activeCompanyId = Number(companyId || company?.companyId || company?.id || 1);

  const [currency, setCurrency] = useState<string>(
    () => company?.currency || getStoredCurrency()
  );
  const [savingCurrency, setSavingCurrency] = useState(false);
  const [currencyStatus, setCurrencyStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    companyService
      .getCompanyById(activeCompanyId)
      .then((comp) => {
        if (!mounted || !comp?.currency) return;
        const dbCurrency = comp.currency.trim().toUpperCase();
        setCurrency(dbCurrency);
        setStoredCurrency(dbCurrency);
      })
      .catch(() => {
        // Keep stored fallback if offline
      });
    return () => {
      mounted = false;
    };
  }, [activeCompanyId]);

  const handleCurrencyChange = async (nextCurrency: string) => {
    const normalized = nextCurrency.trim().toUpperCase();
    const prevCurrency = currency;
    setCurrency(normalized);
    setStoredCurrency(normalized);
    setCurrencyStatus(null);
    setSavingCurrency(true);

    try {
      const result = await companyService.updateCurrency(activeCompanyId, normalized);
      const saved = (result?.currency || normalized).trim().toUpperCase();
      setCurrency(saved);
      setStoredCurrency(saved);
      if (company) {
        setCompany({ ...company, currency: saved });
      }
      setCurrencyStatus({
        type: 'success',
        message: `Currency updated to ${saved} and saved to database.`,
      });
    } catch (err: any) {
      setCurrency(prevCurrency);
      setStoredCurrency(prevCurrency);
      setCurrencyStatus({
        type: 'error',
        message: err?.message || 'Failed to save currency to database.',
      });
    } finally {
      setSavingCurrency(false);
    }
  };

  return (
    <DashboardContent>
      <Typography variant="h4" sx={{ mb: 5 }}>
        Settings
      </Typography>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              General Settings
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <FormControlLabel control={<Switch defaultChecked />} label="Email Notifications" />
              <FormControlLabel control={<Switch defaultChecked />} label="Automatic Backups" />
              <FormControlLabel
                control={
                  <Switch
                    checked={isDarkMode}
                    onChange={(e) => {
                      const nextMode = e.target.checked ? 'dark' : 'light';
                      setMode(nextMode);
                      try {
                        localStorage.setItem('theme-mode', nextMode);
                      } catch {
                        // ignore storage errors
                      }
                    }}
                  />
                }
                label="Dark Mode"
              />
            </Box>
            <Divider sx={{ my: 3 }} />
            <Typography variant="h6" sx={{ mb: 2 }}>
              Invoice Settings
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <FormControlLabel
                control={<Switch defaultChecked />}
                label="Include Logo in Invoices"
              />
              <FormControlLabel control={<Switch />} label="Send SMS with Invoices" />
              <TextField
                select
                fullWidth
                size="small"
                label="Display Currency"
                value={currency}
                disabled={savingCurrency}
                onChange={(e) => handleCurrencyChange(e.target.value)}
                helperText="Saves to your company profile in the database and updates currency formatting across the dashboard and reports."
                sx={{ mt: 1 }}
              >
                {CURRENCY_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
              {currencyStatus && (
                <Alert severity={currencyStatus.type} onClose={() => setCurrencyStatus(null)}>
                  {currencyStatus.message}
                </Alert>
              )}
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Stack spacing={3}>
            <Card sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Iconify
                  icon="solar:info-circle-bold-duotone"
                  width={28}
                  sx={{ color: 'info.main' }}
                />
                <Typography variant="h6">About Umbrella-POS</Typography>
              </Box>
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2">
                  <strong>Product:</strong> Umbrella-POS
                </Typography>
                <Typography variant="body2">
                  <strong>Company:</strong> Umbrella Intelligence Private Limited
                </Typography>
                <Typography variant="body2">
                  <strong>Version:</strong> 1.0.0
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: 'text.secondary', display: 'block', mt: 1 }}
                >
                  © 2026 Umbrella Intelligence Private Limited. All Rights Reserved.
                </Typography>
              </Box>
              <Button
                component={RouterLink}
                to="/dashboard/about"
                variant="outlined"
                color="info"
                size="small"
                startIcon={<Iconify icon="solar:shield-check-bold" />}
              >
                View System License & Ownership
              </Button>
            </Card>

            <Card sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Iconify
                  icon="solar:database-bold-duotone"
                  width={28}
                  sx={{ color: 'primary.main' }}
                />
                <Typography variant="h6">Database Backup & Disaster Recovery</Typography>
              </Box>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
                Generate and download full SQL Server (.bak) database backup archives or JSON
                snapshots on demand for emergency recovery and offsite storage.
              </Typography>
              <Button
                component={RouterLink}
                to="/dashboard/database-backup"
                variant="contained"
                color="primary"
                startIcon={<Iconify icon="solar:download-square-bold" />}
              >
                Manage & Download Database Backup
              </Button>
            </Card>
          </Stack>
        </Grid>
      </Grid>
    </DashboardContent>
  );
}
