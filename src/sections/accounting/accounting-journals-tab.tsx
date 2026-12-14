import { useMemo, Fragment, useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Collapse from '@mui/material/Collapse';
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
import CircularProgress from '@mui/material/CircularProgress';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

import { accountingApi } from './accounting-api';
import {
  formatSar,
  type AccountDto,
  type JournalHeaderDto,
  type CreateManualJournalLineRequest,
} from './types';

interface Props {
  companyId: number;
  accounts: AccountDto[];
  newJournalTrigger?: number;
  onRefreshSummary: () => Promise<void> | void;
  onNotify: (msg: string, severity?: 'success' | 'error' | 'info' | 'warning') => void;
}

interface DraftJournalLine {
  key: string;
  accountId: string;
  description: string;
  debit: string;
  credit: string;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

function makeLine(idx: number): DraftJournalLine {
  return {
    key: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    accountId: '',
    description: '',
    debit: '',
    credit: '',
  };
}

export function AccountingJournalsTab({
  companyId,
  accounts,
  newJournalTrigger = 0,
  onRefreshSummary,
  onNotify,
}: Props) {
  const [journals, setJournals] = useState<JournalHeaderDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // New Manual Journal Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [journalDate, setJournalDate] = useState(todayIso());
  const [journalDesc, setJournalDesc] = useState('');
  const [sourceDocumentId, setSourceDocumentId] = useState('');
  const [lines, setLines] = useState<DraftJournalLine[]>([makeLine(1), makeLine(2)]);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  // Reverse Journal Modal
  const [reverseTarget, setReverseTarget] = useState<JournalHeaderDto | null>(null);
  const [reversalDate, setReversalDate] = useState(todayIso());
  const [reversalReason, setReversalReason] = useState('');
  const [reversing, setReversing] = useState(false);
  const [reverseError, setReverseError] = useState('');

  const postableAccounts = useMemo(
    () =>
      accounts
        .filter((a) => a.isActive && a.isPostable)
        .sort((a, b) => a.accountCode.localeCompare(b.accountCode)),
    [accounts]
  );

  const loadJournals = useCallback(async () => {
    try {
      setLoading(true);
      const data = await accountingApi.getJournals({
        companyId,
        limit: 200,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
      });
      setJournals(data);
    } catch (err: any) {
      onNotify(err?.message || 'Failed to load journals.', 'error');
    } finally {
      setLoading(false);
    }
  }, [companyId, fromDate, toDate, statusFilter, onNotify]);

  useEffect(() => {
    loadJournals();
  }, [loadJournals]);

  const openNewJournalModal = useCallback(() => {
    setJournalDate(todayIso());
    setJournalDesc('');
    setSourceDocumentId('');
    setLines([
      {
        ...makeLine(1),
        accountId: postableAccounts[0]?.accountId || '',
      },
      {
        ...makeLine(2),
        accountId: postableAccounts[1]?.accountId || postableAccounts[0]?.accountId || '',
      },
    ]);
    setModalError('');
    setCreateOpen(true);
  }, [postableAccounts]);

  useEffect(() => {
    if (newJournalTrigger > 0) {
      openNewJournalModal();
    }
  }, [newJournalTrigger, openNewJournalModal]);

  const filteredJournals = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return journals;
    return journals.filter(
      (j) =>
        j.journalNumber.toLowerCase().includes(q) ||
        (j.description || '').toLowerCase().includes(q) ||
        (j.sourceModule || '').toLowerCase().includes(q) ||
        (j.sourceDocumentType || '').toLowerCase().includes(q) ||
        (j.createdBy || '').toLowerCase().includes(q)
    );
  }, [journals, search]);

  // Real-time balance calculations for New Manual Journal
  const balanceStats = useMemo(() => {
    let totalDebit = 0;
    let totalCredit = 0;
    let invalidLine = false;
    let filledLines = 0;

    for (const l of lines) {
      const d = Number(l.debit || 0);
      const c = Number(l.credit || 0);
      if (d < 0 || c < 0 || (d > 0 && c > 0)) {
        invalidLine = true;
      }
      if (d > 0 || c > 0) {
        if (!l.accountId) invalidLine = true;
        filledLines += 1;
      }
      totalDebit += Number.isFinite(d) ? d : 0;
      totalCredit += Number.isFinite(c) ? c : 0;
    }

    totalDebit = Math.round(totalDebit * 100) / 100;
    totalCredit = Math.round(totalCredit * 100) / 100;
    const outOfBalance = Math.round((totalDebit - totalCredit) * 100) / 100;
    const isBalanced =
      !invalidLine &&
      filledLines >= 2 &&
      totalDebit > 0 &&
      Math.abs(outOfBalance) < 0.005;

    return { totalDebit, totalCredit, outOfBalance, isBalanced, filledLines, invalidLine };
  }, [lines]);

  const handleLineChange = (
    key: string,
    field: keyof DraftJournalLine,
    value: string
  ) => {
    setLines((prev) =>
      prev.map((item) => {
        if (item.key !== key) return item;
        const next = { ...item, [field]: value };
        if (field === 'debit' && Number(value) > 0) {
          next.credit = '';
        } else if (field === 'credit' && Number(value) > 0) {
          next.debit = '';
        }
        return next;
      })
    );
  };

  const handleSubmitJournal = async () => {
    if (!balanceStats.isBalanced) {
      setModalError(
        'Journal must have at least 2 valid lines, positive amounts, and TotalDebit === TotalCredit.'
      );
      return;
    }

    const requestLines: CreateManualJournalLineRequest[] = lines
      .filter((l) => Number(l.debit || 0) > 0 || Number(l.credit || 0) > 0)
      .map((l) => ({
        accountId: l.accountId,
        description: l.description.trim() || journalDesc.trim() || 'Manual journal line',
        debit: Math.round((Number(l.debit || 0) + Number.EPSILON) * 100) / 100,
        credit: Math.round((Number(l.credit || 0) + Number.EPSILON) * 100) / 100,
      }));

    try {
      setSubmitting(true);
      setModalError('');
      const created = await accountingApi.createManualJournal(
        {
          journalDate,
          description: journalDesc.trim() || 'Manual adjustment journal',
          currencyCode: 'SAR',
          exchangeRate: 1,
          sourceDocumentId: sourceDocumentId.trim() || null,
          lines: requestLines,
        },
        companyId
      );
      setCreateOpen(false);
      onNotify(`Journal ${created.journalNumber} posted.`, 'success');
      await loadJournals();
      await onRefreshSummary();
    } catch (err: any) {
      setModalError(err?.message || 'Failed to post manual journal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReverse = async () => {
    if (!reverseTarget) return;
    try {
      setReversing(true);
      setReverseError('');
      const rev = await accountingApi.reverseJournal(
        reverseTarget.journalId,
        {
          reversalDate: reversalDate || todayIso(),
          reason: reversalReason.trim() || 'Manual reversal',
        },
        companyId
      );
      setReverseTarget(null);
      onNotify(
        `Journal ${reverseTarget.journalNumber} reversed by ${rev.journalNumber}.`,
        'success'
      );
      await loadJournals();
      await onRefreshSummary();
    } catch (err: any) {
      setReverseError(err?.message || 'Failed to reverse journal.');
    } finally {
      setReversing(false);
    }
  };

  return (
    <Card sx={{ p: 2.5 }}>
      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        spacing={1.5}
        alignItems={{ xs: 'stretch', lg: 'center' }}
        justifyContent="space-between"
        sx={{ mb: 2.5 }}
      >
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} flexWrap="wrap" flex={1}>
          <TextField
            size="small"
            placeholder="Search Journal #, description, module..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: { xs: '100%', sm: 240 } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            type="date"
            size="small"
            label="From Date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ width: 155 }}
          />
          <TextField
            type="date"
            size="small"
            label="To Date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ width: 155 }}
          />
          <TextField
            select
            size="small"
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            sx={{ width: 140 }}
          >
            <MenuItem value="ALL">All Status</MenuItem>
            <MenuItem value="POSTED">POSTED</MenuItem>
            <MenuItem value="REVERSED">REVERSED</MenuItem>
            <MenuItem value="DRAFT">DRAFT</MenuItem>
          </TextField>

          <Button
            variant="outlined"
            color="inherit"
            onClick={() => {
              setFromDate('');
              setToDate('');
              setStatusFilter('ALL');
              setSearch('');
            }}
          >
            Reset
          </Button>
        </Stack>

        <Button
          variant="contained"
          color="primary"
          startIcon={<Iconify icon="mingcute:add-line" />}
          onClick={openNewJournalModal}
        >
          New Manual Journal
        </Button>
      </Stack>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Scrollbar>
          <TableContainer sx={{ minWidth: 920 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell width={40} />
                  <TableCell>Journal #</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Source</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell align="right">Total Debit</TableCell>
                  <TableCell align="right">Total Credit</TableCell>
                  <TableCell align="center">Status</TableCell>
                  <TableCell>Created By</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredJournals.length > 0 ? (
                  filteredJournals.map((j) => {
                    const isExpanded = expandedId === j.journalId;
                    const canReverse =
                      j.status?.toUpperCase() === 'POSTED' && !j.reversalOfJournalId;

                    return (
                      <Fragment key={j.journalId}>
                        <TableRow hover>
                          <TableCell>
                            <IconButton
                              size="small"
                              onClick={() => setExpandedId(isExpanded ? null : j.journalId)}
                            >
                              <Iconify
                                icon={
                                  isExpanded
                                    ? 'eva:chevron-up-fill'
                                    : 'eva:chevron-down-fill'
                                }
                                width={18}
                              />
                            </IconButton>
                          </TableCell>
                          <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                            {j.journalNumber}
                          </TableCell>
                          <TableCell>{String(j.journalDate).slice(0, 10)}</TableCell>
                          <TableCell>
                            <Typography variant="caption" fontWeight={700} display="block">
                              {j.sourceModule}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {j.sourceDocumentType}
                            </Typography>
                          </TableCell>
                          <TableCell sx={{ maxWidth: 280 }}>{j.description}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            {formatSar(j.totalDebit, j.currencyCode || 'SAR')}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            {formatSar(j.totalCredit, j.currencyCode || 'SAR')}
                          </TableCell>
                          <TableCell align="center">
                            <Chip
                              label={j.status}
                              size="small"
                              sx={{
                                fontWeight: 700,
                                bgcolor:
                                  j.status === 'POSTED'
                                    ? '#E6F8F0'
                                    : j.status === 'REVERSED'
                                      ? '#FFEFEA'
                                      : '#FFF7E6',
                                color:
                                  j.status === 'POSTED'
                                    ? '#00A76F'
                                    : j.status === 'REVERSED'
                                      ? '#FF5630'
                                      : '#B76E00',
                              }}
                            />
                          </TableCell>
                          <TableCell>{j.createdBy || '-'}</TableCell>
                          <TableCell align="right">
                            {canReverse && (
                              <Button
                                size="small"
                                variant="outlined"
                                color="error"
                                onClick={() => {
                                  setReverseTarget(j);
                                  setReversalDate(todayIso());
                                  setReversalReason('');
                                  setReverseError('');
                                }}
                              >
                                Reverse
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>

                        {/* Expandable Journal Lines */}
                        <TableRow>
                          <TableCell colSpan={10} sx={{ py: 0, borderBottom: isExpanded ? undefined : 0 }}>
                            <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                              <Box sx={{ p: 2, bgcolor: '#F9FAFB', borderRadius: 1.5, my: 1 }}>
                                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                                  Journal Lines ({j.lines?.length || 0})
                                </Typography>
                                <Table size="small">
                                  <TableHead>
                                    <TableRow>
                                      <TableCell>#</TableCell>
                                      <TableCell>Account</TableCell>
                                      <TableCell>Description</TableCell>
                                      <TableCell align="right">Debit (SAR)</TableCell>
                                      <TableCell align="right">Credit (SAR)</TableCell>
                                    </TableRow>
                                  </TableHead>
                                  <TableBody>
                                    {(j.lines || []).map((line) => (
                                      <TableRow key={line.journalLineId}>
                                        <TableCell>{line.lineNumber}</TableCell>
                                        <TableCell sx={{ fontWeight: 600 }}>
                                          {line.accountCode} - {line.accountName}
                                        </TableCell>
                                        <TableCell>{line.description || '-'}</TableCell>
                                        <TableCell align="right" sx={{ color: '#1877F2', fontWeight: 600 }}>
                                          {line.debit > 0 ? formatSar(line.debit) : '-'}
                                        </TableCell>
                                        <TableCell align="right" sx={{ color: '#8E33FF', fontWeight: 600 }}>
                                          {line.credit > 0 ? formatSar(line.credit) : '-'}
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </Box>
                            </Collapse>
                          </TableCell>
                        </TableRow>
                      </Fragment>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={10} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                      No journal entries found for the selected filters.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Scrollbar>
      )}

      {/* New Manual Journal Modal */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>New Manual Double-Entry Journal</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            {modalError && <Alert severity="error">{modalError}</Alert>}

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                type="date"
                label="Journal Date"
                value={journalDate}
                onChange={(e) => setJournalDate(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
                sx={{ width: { xs: '100%', sm: 180 } }}
              />
              <TextField
                label="Description / Memo"
                placeholder="e.g. Monthly depreciation or manual adjustment"
                value={journalDesc}
                onChange={(e) => setJournalDesc(e.target.value)}
                fullWidth
              />
              <TextField
                label="Reference Doc #"
                placeholder="Optional"
                value={sourceDocumentId}
                onChange={(e) => setSourceDocumentId(e.target.value)}
                sx={{ width: { xs: '100%', sm: 170 } }}
              />
            </Stack>

            <Box>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mb: 1 }}
              >
                <Typography variant="subtitle2" fontWeight={700}>
                  Journal Lines (minimum 2 lines)
                </Typography>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<Iconify icon="mingcute:add-line" />}
                  onClick={() => setLines((prev) => [...prev, makeLine(prev.length + 1)])}
                >
                  Add Line
                </Button>
              </Stack>

              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Account</TableCell>
                    <TableCell>Line Memo</TableCell>
                    <TableCell width={135}>Debit (SAR)</TableCell>
                    <TableCell width={135}>Credit (SAR)</TableCell>
                    <TableCell width={44} />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {lines.map((line, idx) => (
                    <TableRow key={line.key}>
                      <TableCell sx={{ minWidth: 230 }}>
                        <TextField
                          select
                          size="small"
                          fullWidth
                          value={line.accountId}
                          onChange={(e) =>
                            handleLineChange(line.key, 'accountId', e.target.value)
                          }
                          placeholder={`Select account #${idx + 1}`}
                        >
                          {postableAccounts.map((acc) => (
                            <MenuItem key={acc.accountId} value={acc.accountId}>
                              {acc.accountCode} - {acc.accountName}
                            </MenuItem>
                          ))}
                        </TextField>
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          fullWidth
                          placeholder="Line description"
                          value={line.description}
                          onChange={(e) =>
                            handleLineChange(line.key, 'description', e.target.value)
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          type="number"
                          inputProps={{ min: 0, step: '0.01' }}
                          value={line.debit}
                          onChange={(e) => handleLineChange(line.key, 'debit', e.target.value)}
                          fullWidth
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          type="number"
                          inputProps={{ min: 0, step: '0.01' }}
                          value={line.credit}
                          onChange={(e) => handleLineChange(line.key, 'credit', e.target.value)}
                          fullWidth
                        />
                      </TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          color="error"
                          disabled={lines.length <= 2}
                          onClick={() =>
                            setLines((prev) => prev.filter((item) => item.key !== line.key))
                          }
                        >
                          <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>

            {/* Real-time Balance Indicator */}
            <Box
              sx={{
                p: 2,
                borderRadius: 1.5,
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 1.5,
                bgcolor: balanceStats.isBalanced ? '#E6F8F0' : '#FFEFEA',
                border: '1px solid',
                borderColor: balanceStats.isBalanced ? '#00A76F' : '#FF5630',
              }}
            >
              <Stack direction="row" spacing={3}>
                <Typography variant="body2" fontWeight={700}>
                  Total Debit: {formatSar(balanceStats.totalDebit)}
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  Total Credit: {formatSar(balanceStats.totalCredit)}
                </Typography>
                <Typography
                  variant="body2"
                  fontWeight={700}
                  color={Math.abs(balanceStats.outOfBalance) < 0.005 ? 'success.main' : 'error.main'}
                >
                  Out of Balance: {formatSar(Math.abs(balanceStats.outOfBalance))}
                </Typography>
              </Stack>

              <Chip
                label={balanceStats.isBalanced ? 'BALANCED (READY)' : 'OUT OF BALANCE'}
                size="small"
                sx={{
                  fontWeight: 800,
                  bgcolor: balanceStats.isBalanced ? '#00A76F' : '#FF5630',
                  color: '#FFFFFF',
                }}
              />
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={() => setCreateOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="primary"
            disabled={!balanceStats.isBalanced || submitting}
            onClick={handleSubmitJournal}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            Post Journal
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reverse Journal Modal */}
      <Dialog
        open={Boolean(reverseTarget)}
        onClose={() => setReverseTarget(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Reverse Journal {reverseTarget?.journalNumber}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            {reverseError && <Alert severity="error">{reverseError}</Alert>}
            <Typography variant="body2" color="text.secondary">
              Posting a reversal creates an equal and opposite counter-entry journal for{' '}
              <strong>{formatSar(reverseTarget?.totalDebit ?? 0)}</strong>.
            </Typography>
            <TextField
              type="date"
              label="Reversal Date"
              value={reversalDate}
              onChange={(e) => setReversalDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              fullWidth
            />
            <TextField
              label="Reason for Reversal"
              placeholder="e.g. Posted to wrong expense account"
              value={reversalReason}
              onChange={(e) => setReversalReason(e.target.value)}
              multiline
              rows={2}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={() => setReverseTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            disabled={reversing}
            onClick={handleConfirmReverse}
            startIcon={reversing ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            Confirm Reversal
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}
