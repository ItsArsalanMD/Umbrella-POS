import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Tabs from '@mui/material/Tabs';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';

import { Scrollbar } from 'src/components/scrollbar';

import { accountingApi } from './accounting-api';
import {
  formatSar,
  type VatReturnDto,
  type TrialBalanceDto,
  type BalanceSheetDto,
  type ProfitAndLossDto,
} from './types';

interface Props {
  companyId: number;
  onNotify: (msg: string, severity?: 'success' | 'error' | 'info' | 'warning') => void;
}

const monthStartIso = () => {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), 1)).toISOString().slice(0, 10);
};
const todayIso = () => new Date().toISOString().slice(0, 10);

export function AccountingStatementsTab({ companyId, onNotify }: Props) {
  const [subTab, setSubTab] = useState<'tb' | 'pnl' | 'bs' | 'vat'>('tb');
  const [startDate, setStartDate] = useState(monthStartIso());
  const [endDate, setEndDate] = useState(todayIso());
  const [asOfDate, setAsOfDate] = useState(todayIso());
  const [loading, setLoading] = useState(false);

  const [tb, setTb] = useState<TrialBalanceDto | null>(null);
  const [pnl, setPnl] = useState<ProfitAndLossDto | null>(null);
  const [bs, setBs] = useState<BalanceSheetDto | null>(null);
  const [vat, setVat] = useState<VatReturnDto | null>(null);

  const loadStatements = useCallback(async () => {
    try {
      setLoading(true);
      if (subTab === 'tb') {
        const res = await accountingApi.getTrialBalance({
          companyId,
          fromDate: startDate || undefined,
          toDate: endDate || undefined,
        });
        setTb(res);
      } else if (subTab === 'pnl') {
        const res = await accountingApi.getProfitAndLoss({
          companyId,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        });
        setPnl(res);
      } else if (subTab === 'bs') {
        const res = await accountingApi.getBalanceSheet({
          companyId,
          asOfDate: asOfDate || undefined,
        });
        setBs(res);
      } else if (subTab === 'vat') {
        const res = await accountingApi.getVatReturn({
          companyId,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        });
        setVat(res);
      }
    } catch (err: any) {
      onNotify(err?.message || 'Failed to load financial statement.', 'error');
    } finally {
      setLoading(false);
    }
  }, [companyId, subTab, startDate, endDate, asOfDate, onNotify]);

  useEffect(() => {
    loadStatements();
  }, [loadStatements]);

  return (
    <Stack spacing={2.5}>
      <Card sx={{ px: 2.5, pt: 1.5, pb: 2 }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          alignItems={{ xs: 'stretch', md: 'center' }}
          justifyContent="space-between"
        >
          <Tabs
            value={subTab}
            onChange={(_, v) => setSubTab(v)}
            textColor="primary"
            indicatorColor="primary"
          >
            <Tab value="tb" label="Trial Balance" />
            <Tab value="pnl" label="Profit & Loss" />
            <Tab value="bs" label="Balance Sheet" />
            <Tab value="vat" label="Saudi VAT Return (15%)" />
          </Tabs>

          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
            {subTab === 'bs' ? (
              <TextField
                type="date"
                size="small"
                label="As Of Date"
                value={asOfDate}
                onChange={(e) => setAsOfDate(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            ) : (
              <>
                <TextField
                  type="date"
                  size="small"
                  label="Start Date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
                <TextField
                  type="date"
                  size="small"
                  label="End Date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </>
            )}
            <Button variant="outlined" onClick={loadStatements}>
              Apply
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
          {/* TRIAL BALANCE */}
          {subTab === 'tb' && tb && (
            <Card sx={{ p: 2.5 }}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mb: 2 }}
              >
                <Typography variant="h6" fontWeight={700}>
                  Trial Balance
                </Typography>
                <Chip
                  label={
                    tb.isBalanced
                      ? `BALANCED · Debit ${formatSar(tb.totalDebit)} == Credit ${formatSar(tb.totalCredit)}`
                      : `IMBALANCE · Diff ${formatSar(Math.abs(tb.totalDebit - tb.totalCredit))}`
                  }
                  sx={{
                    fontWeight: 800,
                    bgcolor: tb.isBalanced ? '#E6F8F0' : '#FFEFEA',
                    color: tb.isBalanced ? '#00A76F' : '#FF5630',
                  }}
                />
              </Stack>

              <Scrollbar>
                <TableContainer sx={{ minWidth: 820 }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Code</TableCell>
                        <TableCell>Account Name</TableCell>
                        <TableCell>Group</TableCell>
                        <TableCell align="center">Normal</TableCell>
                        <TableCell align="right">Total Debit (SAR)</TableCell>
                        <TableCell align="right">Total Credit (SAR)</TableCell>
                        <TableCell align="right">Net Debit (SAR)</TableCell>
                        <TableCell align="right">Net Credit (SAR)</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {tb.rows.map((r) => (
                        <TableRow key={r.accountId} hover>
                          <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                            {r.accountCode}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{r.accountName}</TableCell>
                          <TableCell>{r.groupCode}</TableCell>
                          <TableCell align="center">{r.normalBalance}</TableCell>
                          <TableCell align="right">{formatSar(r.totalDebit)}</TableCell>
                          <TableCell align="right">{formatSar(r.totalCredit)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: '#1877F2' }}>
                            {r.netDebit > 0 ? formatSar(r.netDebit) : '-'}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: '#8E33FF' }}>
                            {r.netCredit > 0 ? formatSar(r.netCredit) : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                      <TableRow sx={{ bgcolor: '#F4F6F8' }}>
                        <TableCell colSpan={4} sx={{ fontWeight: 800 }}>
                          TOTALS
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800 }}>
                          {formatSar(tb.totalDebit)}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800 }}>
                          {formatSar(tb.totalCredit)}
                        </TableCell>
                        <TableCell colSpan={2} />
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
              </Scrollbar>
            </Card>
          )}

          {/* PROFIT & LOSS */}
          {subTab === 'pnl' && pnl && (
            <Card sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
                Profit & Loss Statement ({String(pnl.startDate).slice(0, 10)} to{' '}
                {String(pnl.endDate).slice(0, 10)})
              </Typography>

              <Stack spacing={2}>
                <Box>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="subtitle1" fontWeight={700}>
                        1. Operating Revenue
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Sales revenue less sales returns & allowances
                      </Typography>
                    </Box>
                    <Typography variant="h6" fontWeight={800} color="success.main">
                      {formatSar(pnl.totalRevenue)}
                    </Typography>
                  </Stack>
                  {pnl.revenueAccounts?.map((a) => (
                    <Stack
                      key={a.accountId}
                      direction="row"
                      justifyContent="space-between"
                      sx={{ pl: 2, pt: 0.5 }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {a.accountCode} - {a.accountName}
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {formatSar(a.balance)}
                      </Typography>
                    </Stack>
                  ))}
                </Box>

                <Divider />

                <Box>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="subtitle1" fontWeight={700}>
                        2. Cost of Goods Sold (COGS)
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Direct inventory cost relieved at point of sale
                      </Typography>
                    </Box>
                    <Typography variant="h6" fontWeight={800} color="error.main">
                      {formatSar(pnl.totalCogs)}
                    </Typography>
                  </Stack>
                  {pnl.cogsAccounts?.map((a) => (
                    <Stack
                      key={a.accountId}
                      direction="row"
                      justifyContent="space-between"
                      sx={{ pl: 2, pt: 0.5 }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {a.accountCode} - {a.accountName}
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {formatSar(a.balance)}
                      </Typography>
                    </Stack>
                  ))}
                </Box>

                <Box
                  sx={{
                    p: 2,
                    borderRadius: 1.5,
                    bgcolor: '#EDF4FE',
                    border: '1px solid #1877F2',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Typography variant="subtitle1" fontWeight={800} color="primary.main">
                    GROSS PROFIT
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color="primary.main">
                    {formatSar(pnl.grossProfit)}
                  </Typography>
                </Box>

                <Box>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="subtitle1" fontWeight={700}>
                        3. Operating & Store Expenses
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Rent, utilities, fees, and store operating expenses
                      </Typography>
                    </Box>
                    <Typography variant="h6" fontWeight={800} color="error.main">
                      {formatSar(pnl.totalOperatingExpenses)}
                    </Typography>
                  </Stack>
                  {pnl.expenseAccounts?.map((a) => (
                    <Stack
                      key={a.accountId}
                      direction="row"
                      justifyContent="space-between"
                      sx={{ pl: 2, pt: 0.5 }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {a.accountCode} - {a.accountName}
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {formatSar(a.balance)}
                      </Typography>
                    </Stack>
                  ))}
                </Box>

                <Box
                  sx={{
                    p: 2.5,
                    borderRadius: 1.5,
                    bgcolor: pnl.netProfit >= 0 ? '#E6F8F0' : '#FFEFEA',
                    border: '1px solid',
                    borderColor: pnl.netProfit >= 0 ? '#00A76F' : '#FF5630',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Typography
                    variant="subtitle1"
                    fontWeight={800}
                    color={pnl.netProfit >= 0 ? 'success.main' : 'error.main'}
                  >
                    NET OPERATING INCOME / PROFIT
                  </Typography>
                  <Typography
                    variant="h5"
                    fontWeight={800}
                    color={pnl.netProfit >= 0 ? 'success.main' : 'error.main'}
                  >
                    {formatSar(pnl.netProfit)}
                  </Typography>
                </Box>
              </Stack>
            </Card>
          )}

          {/* BALANCE SHEET */}
          {subTab === 'bs' && bs && (
            <Card sx={{ p: 3 }}>
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                sx={{ mb: 2.5 }}
              >
                <Typography variant="h6" fontWeight={700}>
                  Balance Sheet (As Of {String(bs.asOfDate).slice(0, 10)})
                </Typography>
                <Chip
                  label={
                    bs.isBalanced
                      ? 'EQUATION BALANCED (Assets == Liab + Equity)'
                      : 'EQUATION IMBALANCE'
                  }
                  sx={{
                    fontWeight: 800,
                    bgcolor: bs.isBalanced ? '#E6F8F0' : '#FFEFEA',
                    color: bs.isBalanced ? '#00A76F' : '#FF5630',
                  }}
                />
              </Stack>

              <Stack spacing={2}>
                <Box>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="subtitle1" fontWeight={700}>
                      Assets
                    </Typography>
                    <Typography variant="h6" fontWeight={800} color="primary.main">
                      {formatSar(bs.totalAssets)}
                    </Typography>
                  </Stack>
                  {bs.assetAccounts?.map((a) => (
                    <Stack
                      key={a.accountId}
                      direction="row"
                      justifyContent="space-between"
                      sx={{ pl: 2, pt: 0.5 }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {a.accountCode} - {a.accountName}
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {formatSar(a.balance)}
                      </Typography>
                    </Stack>
                  ))}
                </Box>

                <Divider />

                <Box>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="subtitle1" fontWeight={700}>
                      Liabilities
                    </Typography>
                    <Typography variant="h6" fontWeight={800} color="error.main">
                      {formatSar(bs.totalLiabilities)}
                    </Typography>
                  </Stack>
                  {bs.liabilityAccounts?.map((a) => (
                    <Stack
                      key={a.accountId}
                      direction="row"
                      justifyContent="space-between"
                      sx={{ pl: 2, pt: 0.5 }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {a.accountCode} - {a.accountName}
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {formatSar(a.balance)}
                      </Typography>
                    </Stack>
                  ))}
                </Box>

                <Divider />

                <Box>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="subtitle1" fontWeight={700}>
                      Owner Equity
                    </Typography>
                    <Typography variant="h6" fontWeight={800}>
                      {formatSar(bs.totalEquity)}
                    </Typography>
                  </Stack>
                  {bs.equityAccounts?.map((a) => (
                    <Stack
                      key={a.accountId}
                      direction="row"
                      justifyContent="space-between"
                      sx={{ pl: 2, pt: 0.5 }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {a.accountCode} - {a.accountName}
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {formatSar(a.balance)}
                      </Typography>
                    </Stack>
                  ))}
                  <Stack direction="row" justifyContent="space-between" sx={{ pl: 2, pt: 0.5 }}>
                    <Typography variant="body2" fontWeight={600} color="success.main">
                      Retained Earnings & Current Profit
                    </Typography>
                    <Typography variant="body2" fontWeight={700} color="success.main">
                      {formatSar(bs.retainedEarningsAndProfit)}
                    </Typography>
                  </Stack>
                </Box>

                <Box
                  sx={{
                    p: 2.5,
                    borderRadius: 1.5,
                    bgcolor: '#E6F8F0',
                    border: '1px solid #00A76F',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Typography variant="subtitle1" fontWeight={800} color="success.main">
                    TOTAL LIABILITIES + EQUITY + RETAINED EARNINGS
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color="success.main">
                    {formatSar(bs.totalLiabilitiesAndEquity)}
                  </Typography>
                </Box>
              </Stack>
            </Card>
          )}

          {/* SAUDI VAT RETURN */}
          {subTab === 'vat' && vat && (
            <Card sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
                Saudi Standard VAT Return (15% ZATCA Declaration ·{' '}
                {String(vat.startDate).slice(0, 10)} to {String(vat.endDate).slice(0, 10)})
              </Typography>

              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>VAT Declaration Box / Category</TableCell>
                    <TableCell align="right">Taxable Amount (SAR)</TableCell>
                    <TableCell align="right">VAT Amount (SAR)</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <TableRow>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>
                        1. Standard Rated Sales (15% Output VAT)
                      </Typography>
                    </TableCell>
                    <TableCell align="right">{formatSar(vat.standardSalesTaxable)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: 'success.main' }}>
                      {formatSar(vat.standardSalesVat)}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>
                        2. Sales Returns & Credit Notes (VAT Adjustment)
                      </Typography>
                    </TableCell>
                    <TableCell align="right">-{formatSar(vat.salesReturnsTaxable)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: 'error.main' }}>
                      -{formatSar(vat.salesReturnsVat)}
                    </TableCell>
                  </TableRow>
                  <TableRow sx={{ bgcolor: '#F4F6F8' }}>
                    <TableCell sx={{ fontWeight: 700 }}>
                      3. Net Sales & Output VAT Due (Account 2100)
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      {formatSar(vat.netSalesTaxable)}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800 }}>
                      {formatSar(vat.outputVatAmount)}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>
                        4. Standard Rated Purchases & Expenses (15% Input VAT Recoverable - 1300)
                      </Typography>
                    </TableCell>
                    <TableCell align="right">{formatSar(vat.standardPurchasesTaxable)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: 'primary.main' }}>
                      {formatSar(vat.inputVatAmount)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>

              <Box
                sx={{
                  mt: 2.5,
                  p: 2.5,
                  borderRadius: 1.5,
                  bgcolor: vat.isRecoverable ? '#E6F8F0' : '#FFF7E6',
                  border: '1px solid',
                  borderColor: vat.isRecoverable ? '#00A76F' : '#FFAB00',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Box>
                  <Typography
                    variant="subtitle1"
                    fontWeight={800}
                    color={vat.isRecoverable ? 'success.main' : 'warning.dark'}
                  >
                    {vat.isRecoverable
                      ? 'NET VAT RECOVERABLE (Input > Output)'
                      : 'NET VAT DUE TO ZATCA (Output - Input)'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Computed strictly from posted GL VAT accounts (2100 & 1300)
                  </Typography>
                </Box>
                <Typography
                  variant="h5"
                  fontWeight={800}
                  color={vat.isRecoverable ? 'success.main' : 'warning.dark'}
                >
                  {formatSar(vat.netVatDue)}
                </Typography>
              </Box>
            </Card>
          )}
        </>
      )}
    </Stack>
  );
}
