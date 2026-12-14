import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Tabs from '@mui/material/Tabs';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { DashboardContent } from 'src/layouts/dashboard';
import { type Company, companyService } from 'src/services/company-service';

import { Iconify } from 'src/components/iconify';
import { SearchableAutocomplete } from 'src/components/common';

import { useAuth } from 'src/auth/auth-context';
import { PERMISSION_KEYS } from 'src/auth/auth-service';
import { PermissionGuard } from 'src/auth/permission-guard';

import { accountingApi } from '../accounting-api';
import { AccountingCoaTab } from '../accounting-coa-tab';
import { AccountingBankTab } from '../accounting-bank-tab';
import { AccountingAgingTab } from '../accounting-aging-tab';
import { AccountingPeriodsTab } from '../accounting-periods-tab';
import { AccountingJournalsTab } from '../accounting-journals-tab';
import { AccountingStatementsTab } from '../accounting-statements-tab';
import {
  formatSar,
  type AccountDto,
  type AccountGroupDto,
  type AccountingDashboardSummaryDto,
} from '../types';

type TabKey = 'coa' | 'journals' | 'aging' | 'bank' | 'statements' | 'periods';

function AccountingViewContent() {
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

  const [activeTab, setActiveTab] = useState<TabKey>('coa');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newJournalTrigger, setNewJournalTrigger] = useState(0);

  const [summary, setSummary] = useState<AccountingDashboardSummaryDto | null>(null);
  const [accounts, setAccounts] = useState<AccountDto[]>([]);
  const [accountGroups, setAccountGroups] = useState<AccountGroupDto[]>([]);

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info' | 'warning';
  }>({ open: false, message: '', severity: 'success' });

  const handleNotify = useCallback(
    (message: string, severity: 'success' | 'error' | 'info' | 'warning' = 'success') => {
      setSnackbar({ open: true, message, severity });
    },
    []
  );

  const loadCoreData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [sumData, accData, grpData] = await Promise.all([
        accountingApi.getSummary(activeCompanyId),
        accountingApi.getAccounts(activeCompanyId, true),
        accountingApi.getAccountGroups(),
      ]);
      setSummary(sumData);
      setAccounts(accData);
      setAccountGroups(grpData);
    } catch (err: any) {
      setError(err?.message || 'Failed to load accounting ledger data.');
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId]);

  useEffect(() => {
    loadCoreData();
  }, [loadCoreData]);

  const kpiCards = [
    {
      label: 'TOTAL REVENUE',
      value: formatSar(summary?.totalRevenue ?? 0),
      color: '#1877F2',
      sub: 'Sales less returns',
    },
    {
      label: 'TOTAL EXPENSES',
      value: formatSar(summary?.totalExpenses ?? 0),
      color: '#FF5630',
      sub: 'COGS + Operating Exp',
    },
    {
      label: 'NET PROFIT',
      value: formatSar(summary?.netProfit ?? 0),
      color: (summary?.netProfit ?? 0) >= 0 ? '#00A76F' : '#FF5630',
      sub: 'Bottom-line earnings',
    },
    {
      label: 'CASH ON HAND (1000)',
      value: formatSar(summary?.cashInDrawer ?? 0),
      color: '#1877F2',
      sub: 'Physical till & cash',
    },
    {
      label: 'BANK BALANCE (1010)',
      value: formatSar(summary?.bankBalance ?? 0),
      color: '#00A76F',
      sub: 'Bank account ledger',
    },
    {
      label: 'CARD CLEARING (1020)',
      value: formatSar(summary?.cardClearingPending ?? 0),
      color: '#8E33FF',
      sub: `${summary?.unmatchedBankLinesCount ?? 0} unmatched bank lines`,
    },
    {
      label: 'ACCOUNTS RECEIVABLE (1100)',
      value: formatSar(summary?.accountsReceivable ?? 0),
      color: '#1877F2',
      sub: 'Customer credit balance',
    },
    {
      label: 'ACCOUNTS PAYABLE (2000)',
      value: formatSar(summary?.accountsPayable ?? 0),
      color: '#FFAB00',
      sub: 'Supplier payable balance',
    },
    {
      label: 'INVENTORY ASSET (1200)',
      value: formatSar(summary?.inventoryValue ?? 0),
      color: '#1C252E',
      sub: 'Stock GL valuation',
    },
    {
      label: 'VAT LIABILITY (2100)',
      value: formatSar(summary?.vatLiability ?? 0),
      color: '#FFAB00',
      sub: `Input VAT (1300): ${formatSar(summary?.inputVatRecoverable ?? 0)}`,
    },
  ];

  return (
    <DashboardContent maxWidth="xl">
      {/* Header Bar */}
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', md: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
            <Typography variant="h4" fontWeight={800}>
              Enterprise Accounting & General Ledger
            </Typography>
            <Chip
              label={
                summary
                  ? `${summary.activePeriodName || 'No Active Period'} · ${summary.isPeriodOpen ? 'OPEN' : 'CLOSED'}`
                  : 'PERIOD STATUS'
              }
              size="small"
              sx={{
                fontWeight: 800,
                bgcolor: summary?.isPeriodOpen ? '#E6F8F0' : '#FFEFEA',
                color: summary?.isPeriodOpen ? '#00A76F' : '#FF5630',
              }}
            />
            <Chip
              label={`${summary?.pendingOutboxCount ?? 0} Pending Outbox`}
              size="small"
              sx={{
                fontWeight: 700,
                bgcolor: (summary?.pendingOutboxCount ?? 0) > 0 ? '#FFF7E6' : '#EDF4FE',
                color: (summary?.pendingOutboxCount ?? 0) > 0 ? '#B76E00' : '#1877F2',
              }}
            />
            <Chip
              label={`${summary?.unmatchedBankLinesCount ?? 0} Unmatched Bank`}
              size="small"
              sx={{
                fontWeight: 700,
                bgcolor: (summary?.unmatchedBankLinesCount ?? 0) > 0 ? '#FFEFEA' : '#E6F8F0',
                color: (summary?.unmatchedBankLinesCount ?? 0) > 0 ? '#FF5630' : '#00A76F',
              }}
            />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Real-time double-entry general ledger, sub-ledger aging, bank clearing, financial
            statements, and Saudi 15% VAT compliance.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
          {isSuperAdmin && companiesList.length > 0 && (
            <SearchableAutocomplete
              size="small"
              sx={{ minWidth: 220 }}
              label="Select Company (Tenant)"
              options={companiesList}
              value={selectedCompanyId}
              getOptionLabel={(comp) => `${comp.companyName} (#${comp.companyId})`}
              getOptionValue={(comp) => String(comp.companyId)}
              onChange={(val) => setSelectedCompanyId(String(val || '1'))}
              disableClearable
            />
          )}

          <Button
            variant="outlined"
            color="inherit"
            startIcon={<Iconify icon="solar:refresh-bold" />}
            onClick={loadCoreData}
          >
            Refresh Ledger
          </Button>

          <Button
            variant="contained"
            color="primary"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => {
              setActiveTab('journals');
              setNewJournalTrigger((n) => n + 1);
            }}
          >
            New Manual Journal
          </Button>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Top KPI Strip */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {kpiCards.map((card) => (
          <Grid key={card.label} size={{ xs: 12, sm: 6, md: 2.4 }}>
            <Card sx={{ p: 2, height: '100%' }}>
              <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={800}
                sx={{ display: 'block', letterSpacing: 0.3 }}
              >
                {card.label}
              </Typography>
              <Typography variant="h6" fontWeight={800} sx={{ color: card.color, my: 0.5 }}>
                {card.value}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {card.sub}
              </Typography>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* 6 Navigation Tabs */}
      <Card sx={{ mb: 2.5, px: 2 }}>
        <Tabs
          value={activeTab}
          onChange={(_, val) => setActiveTab(val)}
          variant="scrollable"
          scrollButtons="auto"
          textColor="primary"
          indicatorColor="primary"
        >
          <Tab
            value="coa"
            label="Chart of Accounts"
            icon={<Iconify icon="solar:list-bold-duotone" width={18} />}
            iconPosition="start"
          />
          <Tab
            value="journals"
            label="Journal Entries"
            icon={<Iconify icon="solar:book-2-bold-duotone" width={18} />}
            iconPosition="start"
          />
          <Tab
            value="aging"
            label="AR / AP Sub-Ledgers & Aging"
            icon={<Iconify icon="solar:users-group-rounded-bold-duotone" width={18} />}
            iconPosition="start"
          />
          <Tab
            value="bank"
            label="Bank Clearing (1020)"
            icon={<Iconify icon="solar:card-transfer-bold-duotone" width={18} />}
            iconPosition="start"
          />
          <Tab
            value="statements"
            label="Financial Statements & VAT Return"
            icon={<Iconify icon="solar:chart-square-bold-duotone" width={18} />}
            iconPosition="start"
          />
          <Tab
            value="periods"
            label="Fiscal Periods & Outbox"
            icon={<Iconify icon="solar:lock-keyhole-bold-duotone" width={18} />}
            iconPosition="start"
          />
        </Tabs>
      </Card>

      {loading && accounts.length === 0 ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {activeTab === 'coa' && (
            <AccountingCoaTab
              companyId={activeCompanyId}
              accounts={accounts}
              accountGroups={accountGroups}
              onRefresh={loadCoreData}
              onNotify={handleNotify}
            />
          )}

          {activeTab === 'journals' && (
            <AccountingJournalsTab
              companyId={activeCompanyId}
              accounts={accounts}
              newJournalTrigger={newJournalTrigger}
              onRefreshSummary={loadCoreData}
              onNotify={handleNotify}
            />
          )}

          {activeTab === 'aging' && (
            <AccountingAgingTab companyId={activeCompanyId} onNotify={handleNotify} />
          )}

          {activeTab === 'bank' && (
            <AccountingBankTab
              companyId={activeCompanyId}
              onRefreshSummary={loadCoreData}
              onNotify={handleNotify}
            />
          )}

          {activeTab === 'statements' && (
            <AccountingStatementsTab companyId={activeCompanyId} onNotify={handleNotify} />
          )}

          {activeTab === 'periods' && (
            <AccountingPeriodsTab
              companyId={activeCompanyId}
              onRefreshSummary={loadCoreData}
              onNotify={handleNotify}
            />
          )}
        </>
      )}

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4500}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          severity={snackbar.severity}
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardContent>
  );
}

export function AccountingView() {
  return (
    <PermissionGuard
      anyOf={[PERMISSION_KEYS.ACCOUNTING_MANAGE, PERMISSION_KEYS.ADMIN_ORG]}
      showAccessDenied
    >
      <AccountingViewContent />
    </PermissionGuard>
  );
}
