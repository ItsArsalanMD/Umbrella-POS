import { useState, useEffect, useCallback } from 'react';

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
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';

import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

import { accountingApi } from './accounting-api';
import {
  formatSar,
  type JournalHeaderDto,
  type BankStatementLineDto,
} from './types';

interface Props {
  companyId: number;
  onRefreshSummary: () => Promise<void> | void;
  onNotify: (msg: string, severity?: 'success' | 'error' | 'info' | 'warning') => void;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

export function AccountingBankTab({ companyId, onRefreshSummary, onNotify }: Props) {
  const [lines, setLines] = useState<BankStatementLineDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [matchedFilter, setMatchedFilter] = useState<'all' | 'matched' | 'unmatched'>('all');

  // Add/Import Bank Line Modal
  const [addOpen, setAddOpen] = useState(false);
  const [lineDate, setLineDate] = useState(todayIso());
  const [description, setDescription] = useState('POS Batch Settlement - Bank Inward');
  const [amount, setAmount] = useState('');
  const [autoMatchOnImport, setAutoMatchOnImport] = useState(true);
  const [savingLine, setSavingLine] = useState(false);
  const [addError, setAddError] = useState('');

  // Auto-match
  const [autoMatching, setAutoMatching] = useState(false);

  // Manual Match Modal
  const [matchTarget, setMatchTarget] = useState<BankStatementLineDto | null>(null);
  const [candidateJournals, setCandidateJournals] = useState<JournalHeaderDto[]>([]);
  const [selectedJournalId, setSelectedJournalId] = useState('');
  const [matchingManual, setMatchingManual] = useState(false);

  const loadLines = useCallback(async () => {
    try {
      setLoading(true);
      const matchedOnly =
        matchedFilter === 'matched' ? true : matchedFilter === 'unmatched' ? false : undefined;
      const data = await accountingApi.getBankLines(companyId, matchedOnly);
      setLines(data);
    } catch (err: any) {
      onNotify(err?.message || 'Failed to load bank statement lines.', 'error');
    } finally {
      setLoading(false);
    }
  }, [companyId, matchedFilter, onNotify]);

  useEffect(() => {
    loadLines();
  }, [loadLines]);

  const handleImportLine = async () => {
    const amt = Number(amount);
    if (!description.trim()) {
      setAddError('Description is required.');
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setAddError('Amount must be greater than 0.');
      return;
    }

    try {
      setSavingLine(true);
      setAddError('');
      await accountingApi.importBankLines(
        {
          lines: [
            {
              lineDate,
              description: description.trim(),
              amount: Math.round((amt + Number.EPSILON) * 100) / 100,
            },
          ],
          autoMatch: autoMatchOnImport,
        },
        companyId
      );
      setAddOpen(false);
      onNotify('Bank statement line imported.', 'success');
      await loadLines();
      await onRefreshSummary();
    } catch (err: any) {
      setAddError(err?.message || 'Failed to import bank statement line.');
    } finally {
      setSavingLine(false);
    }
  };

  const handleAutoMatch = async () => {
    try {
      setAutoMatching(true);
      const res = await accountingApi.autoMatchBankLines(companyId);
      onNotify(
        `Auto-match complete: ${res.matchedCount} matched, ${res.remainingUnmatched} remaining unmatched.`,
        'success'
      );
      await loadLines();
      await onRefreshSummary();
    } catch (err: any) {
      onNotify(err?.message || 'Auto-match failed.', 'error');
    } finally {
      setAutoMatching(false);
    }
  };

  const openManualMatchModal = async (line: BankStatementLineDto) => {
    setMatchTarget(line);
    setSelectedJournalId('');
    try {
      const journals = await accountingApi.getJournals({
        companyId,
        limit: 100,
        status: 'POSTED',
      });
      setCandidateJournals(journals);
      const exactAmountMatch = journals.find(
        (j) =>
          Math.abs(j.totalDebit - line.amount) < 0.01 &&
          j.lines?.some((l) => l.accountCode === '1020' || l.accountCode === '1010')
      );
      if (exactAmountMatch) {
        setSelectedJournalId(exactAmountMatch.journalId);
      } else if (journals.length > 0) {
        setSelectedJournalId(journals[0].journalId);
      }
    } catch (err: any) {
      onNotify(err?.message || 'Failed to load journals for matching.', 'error');
    }
  };

  const handleManualMatch = async () => {
    if (!matchTarget || !selectedJournalId) return;
    try {
      setMatchingManual(true);
      await accountingApi.matchBankLine(matchTarget.bankLineId, selectedJournalId, companyId);
      setMatchTarget(null);
      onNotify('Bank line matched to journal.', 'success');
      await loadLines();
      await onRefreshSummary();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to match bank line.', 'error');
    } finally {
      setMatchingManual(false);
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
        <Box>
          <Typography variant="subtitle1" fontWeight={700}>
            Bank Clearing & Statement Reconciliation (Account 1020)
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Reconcile Mada / Visa terminal batches and bank deposits with posted ledger journals.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5} flexWrap="wrap" alignItems="center">
          <TextField
            select
            size="small"
            value={matchedFilter}
            onChange={(e) => setMatchedFilter(e.target.value as any)}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="all">All Lines</MenuItem>
            <MenuItem value="unmatched">Unmatched Only</MenuItem>
            <MenuItem value="matched">Matched Only</MenuItem>
          </TextField>

          <Button
            variant="outlined"
            color="secondary"
            disabled={autoMatching}
            onClick={handleAutoMatch}
            startIcon={
              autoMatching ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <Iconify icon="solar:magic-stick-3-bold" />
              )
            }
          >
            Auto-Match
          </Button>

          <Button
            variant="contained"
            color="primary"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => {
              setLineDate(todayIso());
              setDescription('POS Batch Settlement - Bank Inward');
              setAmount('');
              setAutoMatchOnImport(true);
              setAddError('');
              setAddOpen(true);
            }}
          >
            Add Statement Line
          </Button>
        </Stack>
      </Stack>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Scrollbar>
          <TableContainer sx={{ minWidth: 820 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Description / Batch Memo</TableCell>
                  <TableCell align="right">Amount (SAR)</TableCell>
                  <TableCell align="center">Status</TableCell>
                  <TableCell>Matched Journal #</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {lines.length > 0 ? (
                  lines.map((line) => (
                    <TableRow key={line.bankLineId} hover>
                      <TableCell>{String(line.lineDate).slice(0, 10)}</TableCell>
                      <TableCell sx={{ fontWeight: 500 }}>{line.description}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {formatSar(line.amount)}
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          label={line.isMatched ? 'Matched' : 'Unmatched'}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            bgcolor: line.isMatched ? '#E6F8F0' : '#FFEFEA',
                            color: line.isMatched ? '#00A76F' : '#FF5630',
                          }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                        {line.matchedJournalNumber || '-'}
                      </TableCell>
                      <TableCell align="right">
                        {!line.isMatched && (
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => openManualMatchModal(line)}
                          >
                            Match to Journal
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                      No bank statement lines found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Scrollbar>
      )}

      {/* Add Bank Line Modal */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Add / Import Bank Statement Line</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            {addError && <Alert severity="error">{addError}</Alert>}
            <TextField
              type="date"
              label="Statement Date"
              value={lineDate}
              onChange={(e) => setLineDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              fullWidth
            />
            <TextField
              label="Description / Batch Reference"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              fullWidth
            />
            <TextField
              label="Amount (SAR)"
              type="number"
              inputProps={{ min: 0.01, step: '0.01' }}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              fullWidth
            />
            <FormControlLabel
              control={
                <Switch
                  checked={autoMatchOnImport}
                  onChange={(e) => setAutoMatchOnImport(e.target.checked)}
                />
              }
              label="Auto-match with clearing journals immediately"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={() => setAddOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="primary"
            disabled={savingLine}
            onClick={handleImportLine}
            startIcon={savingLine ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            Import Line
          </Button>
        </DialogActions>
      </Dialog>

      {/* Manual Match Modal */}
      <Dialog
        open={Boolean(matchTarget)}
        onClose={() => setMatchTarget(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Match Bank Line to Posted Journal</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 0.5 }}>
            <Box sx={{ p: 1.5, borderRadius: 1, bgcolor: '#F4F6F8' }}>
              <Typography variant="body2" fontWeight={700}>
                {matchTarget?.description}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Date: {String(matchTarget?.lineDate || '').slice(0, 10)} · Amount:{' '}
                <strong>{formatSar(matchTarget?.amount ?? 0)}</strong>
              </Typography>
            </Box>

            <TextField
              select
              label="Select Posted Journal"
              value={selectedJournalId}
              onChange={(e) => setSelectedJournalId(e.target.value)}
              fullWidth
            >
              {candidateJournals.map((j) => (
                <MenuItem key={j.journalId} value={j.journalId}>
                  {j.journalNumber} ({String(j.journalDate).slice(0, 10)}) —{' '}
                  {formatSar(j.totalDebit)} — {j.description}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" color="inherit" onClick={() => setMatchTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="primary"
            disabled={!selectedJournalId || matchingManual}
            onClick={handleManualMatch}
          >
            Confirm Match
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}
