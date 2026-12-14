import { useMemo, useState } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Switch from '@mui/material/Switch';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import InputAdornment from '@mui/material/InputAdornment';
import TableContainer from '@mui/material/TableContainer';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

import { accountingApi } from './accounting-api';
import { formatSar, type AccountDto, type AccountGroupDto } from './types';

interface Props {
  companyId: number;
  accounts: AccountDto[];
  accountGroups: AccountGroupDto[];
  onRefresh: () => Promise<void> | void;
  onNotify: (msg: string, severity?: 'success' | 'error' | 'info' | 'warning') => void;
}

const ACCOUNT_TYPES = [
  'ASSET',
  'LIABILITY',
  'EQUITY',
  'REVENUE',
  'EXPENSE',
  'CONTRA_ASSET',
  'CONTRA_REVENUE',
];

function deriveAccountType(groupCode: string): string {
  switch (groupCode.toUpperCase()) {
    case 'ASSET':
      return 'ASSET';
    case 'LIAB':
      return 'LIABILITY';
    case 'EQUITY':
      return 'EQUITY';
    case 'REV':
      return 'REVENUE';
    default:
      return 'EXPENSE';
  }
}

export function AccountingCoaTab({
  companyId,
  accounts,
  accountGroups,
  onRefresh,
  onNotify,
}: Props) {
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [showInactive, setShowInactive] = useState(true);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AccountDto | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [accountCode, setAccountCode] = useState('');
  const [accountName, setAccountName] = useState('');
  const [groupCode, setGroupCode] = useState('EXP');
  const [accountGroupId, setAccountGroupId] = useState<number | ''>('');
  const [accountType, setAccountType] = useState('EXPENSE');
  const [normalBalance, setNormalBalance] = useState<'D' | 'C'>('D');
  const [isPostable, setIsPostable] = useState(true);
  const [isControlAccount, setIsControlAccount] = useState(false);
  const [isActive, setIsActive] = useState(true);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts
      .filter((a) => {
        if (!showInactive && !a.isActive) return false;
        if (groupFilter !== 'ALL' && a.groupCode.toUpperCase() !== groupFilter) return false;
        if (!q) return true;
        return (
          a.accountCode.toLowerCase().includes(q) ||
          a.accountName.toLowerCase().includes(q) ||
          (a.mappingKey || '').toLowerCase().includes(q) ||
          (a.groupName || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.accountCode.localeCompare(b.accountCode));
  }, [accounts, search, groupFilter, showInactive]);

  const openCreateModal = () => {
    const defaultGroup =
      accountGroups.find((g) => g.groupCode.toUpperCase() === 'EXP') || accountGroups[0];
    setEditingAccount(null);
    setAccountCode('');
    setAccountName('');
    setGroupCode(defaultGroup?.groupCode || 'EXP');
    setAccountGroupId(defaultGroup?.accountGroupId ?? '');
    setAccountType(deriveAccountType(defaultGroup?.groupCode || 'EXP'));
    setNormalBalance((defaultGroup?.normalBalance as 'D' | 'C') || 'D');
    setIsPostable(true);
    setIsControlAccount(false);
    setIsActive(true);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (acc: AccountDto) => {
    setEditingAccount(acc);
    setAccountCode(acc.accountCode);
    setAccountName(acc.accountName);
    setGroupCode(acc.groupCode);
    setAccountGroupId(acc.accountGroupId);
    setAccountType(acc.accountType);
    setNormalBalance((acc.normalBalance?.toUpperCase() === 'C' ? 'C' : 'D') as 'D' | 'C');
    setIsPostable(acc.isPostable);
    setIsControlAccount(acc.isControlAccount);
    setIsActive(acc.isActive);
    setFormError('');
    setModalOpen(true);
  };

  const handleGroupChange = (newGroupId: number) => {
    setAccountGroupId(newGroupId);
    const grp = accountGroups.find((g) => g.accountGroupId === newGroupId);
    if (grp) {
      setGroupCode(grp.groupCode);
      setNormalBalance(grp.normalBalance?.toUpperCase() === 'C' ? 'C' : 'D');
      setAccountType(deriveAccountType(grp.groupCode));
    }
  };

  const handleSave = async () => {
    if (!accountName.trim()) {
      setFormError('Account name is required.');
      return;
    }
    if (!editingAccount && !accountCode.trim()) {
      setFormError('Account code is required.');
      return;
    }

    try {
      setSaving(true);
      setFormError('');
      if (editingAccount) {
        await accountingApi.updateAccount(
          editingAccount.accountId,
          {
            accountName: accountName.trim(),
            accountType,
            accountGroupId: accountGroupId === '' ? null : Number(accountGroupId),
            groupCode,
            normalBalance,
            isPostable,
            isActive,
          },
          companyId
        );
        onNotify(`Account ${editingAccount.accountCode} updated.`, 'success');
      } else {
        await accountingApi.createAccount(
          {
            accountCode: accountCode.trim(),
            accountName: accountName.trim(),
            accountType,
            accountGroupId: accountGroupId === '' ? null : Number(accountGroupId),
            groupCode,
            normalBalance,
            isControlAccount,
            isPostable,
          },
          companyId
        );
        onNotify(`Account ${accountCode.trim()} created.`, 'success');
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      setFormError(err?.message || 'Failed to save account.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card sx={{ p: 2.5 }}>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        alignItems={{ xs: 'stretch', md: 'center' }}
        justifyContent="space-between"
        sx={{ mb: 2.5 }}
      >
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems="center" flex={1}>
          <TextField
            size="small"
            placeholder="Search by code, account name, mapping..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: { xs: '100%', sm: 280 } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            select
            size="small"
            label="Account Group"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            sx={{ minWidth: 190 }}
          >
            <MenuItem value="ALL">All Groups ({accounts.length})</MenuItem>
            {accountGroups.map((g) => (
              <MenuItem key={g.accountGroupId} value={g.groupCode.toUpperCase()}>
                {g.groupName} ({g.groupCode})
              </MenuItem>
            ))}
          </TextField>

          <FormControlLabel
            control={
              <Switch
                size="small"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
              />
            }
            label={<Typography variant="body2">Show Inactive</Typography>}
          />
        </Stack>

        <Button
          variant="contained"
          color="primary"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={openCreateModal}
        >
          New Account
        </Button>
      </Stack>

      <Scrollbar>
        <TableContainer sx={{ minWidth: 920 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Code</TableCell>
                <TableCell>Account Name</TableCell>
                <TableCell>Group</TableCell>
                <TableCell>Type</TableCell>
                <TableCell align="center">Normal</TableCell>
                <TableCell>Attributes</TableCell>
                <TableCell align="right">Current Balance (SAR)</TableCell>
                <TableCell align="center">Status</TableCell>
                <TableCell align="right">Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredAccounts.length > 0 ? (
                filteredAccounts.map((acc) => (
                  <TableRow key={acc.accountId} hover>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                      {acc.accountCode}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {acc.accountName}
                      </Typography>
                      {acc.mappingKey && (
                        <Typography variant="caption" color="text.secondary">
                          Key: {acc.mappingKey}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>{acc.groupName || acc.groupCode}</TableCell>
                    <TableCell>
                      <Chip label={acc.accountType} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={acc.normalBalance === 'C' ? 'Credit (C)' : 'Debit (D)'}
                        size="small"
                        color={acc.normalBalance === 'C' ? 'secondary' : 'primary'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} flexWrap="wrap">
                        {acc.isSystemAccount && (
                          <Chip
                            label="System"
                            size="small"
                            sx={{ bgcolor: '#EDF4FE', color: '#1877F2', fontWeight: 700 }}
                          />
                        )}
                        <Chip
                          label={acc.isPostable ? 'Postable' : 'Header'}
                          size="small"
                          sx={{
                            bgcolor: acc.isPostable ? '#E6F8F0' : '#FFF7E6',
                            color: acc.isPostable ? '#00A76F' : '#B76E00',
                            fontWeight: 700,
                          }}
                        />
                        {acc.isControlAccount && (
                          <Chip
                            label="Control"
                            size="small"
                            sx={{ bgcolor: '#F5EEFF', color: '#8E33FF', fontWeight: 700 }}
                          />
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      {formatSar(acc.currentBalance)}
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={acc.isActive ? 'ACTIVE' : 'INACTIVE'}
                        size="small"
                        sx={{
                          bgcolor: acc.isActive ? '#E6F8F0' : '#F4F6F8',
                          color: acc.isActive ? '#00A76F' : '#637381',
                          fontWeight: 700,
                        }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <IconButton
                        size="small"
                        onClick={() => openEditModal(acc)}
                        title="Edit Account"
                      >
                        <Iconify icon="solar:pen-bold" width={18} />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                    No accounts match your filter criteria.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Scrollbar>

      {/* Create / Edit Account Modal */}
      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingAccount ? `Edit Account ${editingAccount.accountCode}` : 'Create Ledger Account'}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            {formError && <Alert severity="error">{formError}</Alert>}

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Account Code"
                placeholder="e.g. 5150"
                value={accountCode}
                onChange={(e) => setAccountCode(e.target.value)}
                disabled={Boolean(editingAccount)}
                fullWidth
                required
              />
              <TextField
                select
                label="Account Group"
                value={accountGroupId}
                onChange={(e) => handleGroupChange(Number(e.target.value))}
                fullWidth
              >
                {accountGroups.map((g) => (
                  <MenuItem key={g.accountGroupId} value={g.accountGroupId}>
                    {g.groupName} ({g.groupCode})
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <TextField
              label="Account Name"
              placeholder="e.g. Store Utilities & Internet"
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              fullWidth
              required
            />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                select
                label="Account Type"
                value={accountType}
                onChange={(e) => setAccountType(e.target.value)}
                fullWidth
              >
                {ACCOUNT_TYPES.map((t) => (
                  <MenuItem key={t} value={t}>
                    {t}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                label="Normal Balance"
                value={normalBalance}
                onChange={(e) => setNormalBalance(e.target.value as 'D' | 'C')}
                fullWidth
              >
                <MenuItem value="D">Debit (D)</MenuItem>
                <MenuItem value="C">Credit (C)</MenuItem>
              </TextField>
            </Stack>

            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={isPostable}
                    onChange={(e) => setIsPostable(e.target.checked)}
                  />
                }
                label="Postable Account"
              />
              {!editingAccount && (
                <FormControlLabel
                  control={
                    <Switch
                      checked={isControlAccount}
                      onChange={(e) => setIsControlAccount(e.target.checked)}
                    />
                  }
                  label="Control Account"
                />
              )}
              {editingAccount && (
                <FormControlLabel
                  control={
                    <Switch
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                    />
                  }
                  label="Active"
                />
              )}
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={() => setModalOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleSave}
            disabled={saving}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            {editingAccount ? 'Save Changes' : 'Create Account'}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}
