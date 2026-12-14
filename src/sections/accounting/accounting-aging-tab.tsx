import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { Scrollbar } from 'src/components/scrollbar';

import { accountingApi } from './accounting-api';
import { formatSar, type AgingReportDto } from './types';

interface Props {
  companyId: number;
  onNotify: (msg: string, severity?: 'success' | 'error' | 'info' | 'warning') => void;
}

export function AccountingAgingTab({ companyId, onNotify }: Props) {
  const [ledgerType, setLedgerType] = useState<'AR' | 'AP'>('AR');
  const [asOfDate, setAsOfDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [aging, setAging] = useState<AgingReportDto | null>(null);

  const loadAging = useCallback(async () => {
    try {
      setLoading(true);
      const data = await accountingApi.getAging({
        companyId,
        type: ledgerType,
        asOfDate: asOfDate || undefined,
      });
      setAging(data);
    } catch (err: any) {
      onNotify(err?.message || 'Failed to load aging report.', 'error');
    } finally {
      setLoading(false);
    }
  }, [companyId, ledgerType, asOfDate, onNotify]);

  useEffect(() => {
    loadAging();
  }, [loadAging]);

  return (
    <Stack spacing={2.5}>
      <Card sx={{ p: 2.5 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          alignItems={{ xs: 'stretch', sm: 'center' }}
          justifyContent="space-between"
        >
          <ToggleButtonGroup
            size="small"
            exclusive
            value={ledgerType}
            onChange={(_, val) => {
              if (val) setLedgerType(val);
            }}
            color="primary"
          >
            <ToggleButton value="AR">Accounts Receivable (1100 - Customers)</ToggleButton>
            <ToggleButton value="AP">Accounts Payable (2000 - Suppliers)</ToggleButton>
          </ToggleButtonGroup>

          <Stack direction="row" spacing={1.5} alignItems="center">
            <TextField
              type="date"
              size="small"
              label="As Of Date"
              value={asOfDate}
              onChange={(e) => setAsOfDate(e.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <Button variant="outlined" onClick={loadAging}>
              Refresh
            </Button>
          </Stack>
        </Stack>
      </Card>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* Summary & Bucket Cards */}
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card sx={{ p: 2 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  CONTROL ACCOUNT ({aging?.controlAccountCode || (ledgerType === 'AR' ? '1100' : '2000')})
                </Typography>
                <Typography variant="h6" fontWeight={800} color="primary.main" sx={{ mt: 0.5 }}>
                  {formatSar(aging?.controlAccountBalance ?? 0)}
                </Typography>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card sx={{ p: 2 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  TOTAL OUTSTANDING
                </Typography>
                <Typography variant="h6" fontWeight={800} color="error.main" sx={{ mt: 0.5 }}>
                  {formatSar(aging?.totalOutstanding ?? 0)}
                </Typography>
              </Card>
            </Grid>
            <Grid size={{ xs: 6, sm: 3, md: 1.2 }}>
              <Card sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  Not Due
                </Typography>
                <Typography variant="subtitle2" fontWeight={800} sx={{ mt: 0.5 }}>
                  {formatSar(aging?.notDueTotal ?? 0)}
                </Typography>
              </Card>
            </Grid>
            <Grid size={{ xs: 6, sm: 3, md: 1.2 }}>
              <Card sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  0–30 Days
                </Typography>
                <Typography variant="subtitle2" fontWeight={800} color="info.main" sx={{ mt: 0.5 }}>
                  {formatSar(aging?.days0To30Total ?? 0)}
                </Typography>
              </Card>
            </Grid>
            <Grid size={{ xs: 6, sm: 3, md: 1.2 }}>
              <Card sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  31–60 Days
                </Typography>
                <Typography variant="subtitle2" fontWeight={800} color="warning.main" sx={{ mt: 0.5 }}>
                  {formatSar(aging?.days31To60Total ?? 0)}
                </Typography>
              </Card>
            </Grid>
            <Grid size={{ xs: 6, sm: 3, md: 1.2 }}>
              <Card sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  61–90 Days
                </Typography>
                <Typography variant="subtitle2" fontWeight={800} color="warning.dark" sx={{ mt: 0.5 }}>
                  {formatSar(aging?.days61To90Total ?? 0)}
                </Typography>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 3, md: 1.2 }}>
              <Card sx={{ p: 2, textAlign: 'center', bgcolor: '#FFEFEA' }}>
                <Typography variant="caption" color="error.main" fontWeight={700}>
                  90+ Days
                </Typography>
                <Typography variant="subtitle2" fontWeight={800} color="error.main" sx={{ mt: 0.5 }}>
                  {formatSar(aging?.over90Total ?? 0)}
                </Typography>
              </Card>
            </Grid>
          </Grid>

          {/* Party Summary Table */}
          <Card sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
              {ledgerType === 'AR' ? 'Customer' : 'Supplier'} Aging Summary
            </Typography>
            <Scrollbar>
              <TableContainer sx={{ minWidth: 820 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>{ledgerType === 'AR' ? 'Customer' : 'Supplier'}</TableCell>
                      <TableCell align="center">Docs</TableCell>
                      <TableCell align="right">Not Due</TableCell>
                      <TableCell align="right">0–30</TableCell>
                      <TableCell align="right">31–60</TableCell>
                      <TableCell align="right">61–90</TableCell>
                      <TableCell align="right">90+</TableCell>
                      <TableCell align="right">Outstanding (SAR)</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {aging?.partySummaries && aging.partySummaries.length > 0 ? (
                      aging.partySummaries.map((p) => (
                        <TableRow key={p.partyKey} hover>
                          <TableCell sx={{ fontWeight: 600 }}>{p.partyName}</TableCell>
                          <TableCell align="center">{p.documentCount}</TableCell>
                          <TableCell align="right">{formatSar(p.notDue)}</TableCell>
                          <TableCell align="right">{formatSar(p.days0To30)}</TableCell>
                          <TableCell align="right">{formatSar(p.days31To60)}</TableCell>
                          <TableCell align="right">{formatSar(p.days61To90)}</TableCell>
                          <TableCell align="right" sx={{ color: p.over90 > 0 ? 'error.main' : 'inherit' }}>
                            {formatSar(p.over90)}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            {formatSar(p.totalOutstanding)}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                          No open {ledgerType} balances as of {asOfDate}.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Scrollbar>
          </Card>

          {/* Document Detail Rows */}
          <Card sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
              Open {ledgerType === 'AR' ? 'Invoices' : 'Supplier Bills'} ({aging?.rows?.length || 0})
            </Typography>
            <Scrollbar>
              <TableContainer sx={{ minWidth: 900 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Doc #</TableCell>
                      <TableCell>{ledgerType === 'AR' ? 'Customer' : 'Supplier'}</TableCell>
                      <TableCell>Doc Date</TableCell>
                      <TableCell>Due Date</TableCell>
                      <TableCell align="right">Gross (SAR)</TableCell>
                      <TableCell align="right">Balance (SAR)</TableCell>
                      <TableCell align="center">Overdue Days</TableCell>
                      <TableCell>Bucket</TableCell>
                      <TableCell align="center">Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {aging?.rows && aging.rows.length > 0 ? (
                      aging.rows.map((r) => (
                        <TableRow key={r.documentId} hover>
                          <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                            {r.documentNumber}
                          </TableCell>
                          <TableCell>{r.partyName}</TableCell>
                          <TableCell>{String(r.documentDate).slice(0, 10)}</TableCell>
                          <TableCell>{String(r.dueDate).slice(0, 10)}</TableCell>
                          <TableCell align="right">{formatSar(r.grossAmount)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            {formatSar(r.balanceAmount)}
                          </TableCell>
                          <TableCell align="center">{r.overdueDays}</TableCell>
                          <TableCell>
                            <Chip label={r.bucket} size="small" variant="outlined" />
                          </TableCell>
                          <TableCell align="center">
                            <Chip label={r.status} size="small" />
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={9} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                          No open {ledgerType === 'AR' ? 'customer invoices' : 'supplier bills'}.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Scrollbar>
          </Card>
        </>
      )}
    </Stack>
  );
}
