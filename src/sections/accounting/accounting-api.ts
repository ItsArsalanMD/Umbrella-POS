/*
 * Project: Umbrella-POS
 * Enterprise Accounting & General Ledger API Client
 */
import axiosInstance from 'src/utils/axios';
import { ENDPOINTS } from 'src/utils/endpoints';

import type {
  AccountDto,
  VatReturnDto,
  AgingReportDto,
  OutboxEntryDto,
  TrialBalanceDto,
  BalanceSheetDto,
  AccountGroupDto,
  ProfitAndLossDto,
  JournalHeaderDto,
  AccountingPeriodDto,
  CreateAccountRequest,
  UpdateAccountRequest,
  OutboxDrainResultDto,
  BankStatementLineDto,
  ReverseJournalRequest,
  ImportBankLinesRequest,
  BankAutoMatchResultDto,
  CreateManualJournalRequest,
  AccountingDashboardSummaryDto,
} from './types';

function unwrap<T>(data: any): T {
  return (data?.data ?? data?.result ?? data) as T;
}

export const accountingApi = {
  getSummary: async (companyId?: number | string | null): Promise<AccountingDashboardSummaryDto> => {
    const res = await axiosInstance.get(ENDPOINTS.ACCOUNTING.SUMMARY, {
      params: companyId ? { companyId } : undefined,
    });
    return unwrap<AccountingDashboardSummaryDto>(res.data);
  },

  getAccountGroups: async (): Promise<AccountGroupDto[]> => {
    const res = await axiosInstance.get(ENDPOINTS.ACCOUNTING.ACCOUNT_GROUPS);
    const data = unwrap<AccountGroupDto[]>(res.data);
    return Array.isArray(data) ? data : [];
  },

  getAccounts: async (
    companyId?: number | string | null,
    includeInactive = true
  ): Promise<AccountDto[]> => {
    const res = await axiosInstance.get(ENDPOINTS.ACCOUNTING.ACCOUNTS, {
      params: { ...(companyId ? { companyId } : {}), includeInactive },
    });
    const data = unwrap<AccountDto[]>(res.data);
    return Array.isArray(data) ? data : [];
  },

  createAccount: async (
    request: CreateAccountRequest,
    companyId?: number | string | null
  ): Promise<AccountDto> => {
    const res = await axiosInstance.post(ENDPOINTS.ACCOUNTING.ACCOUNTS, request, {
      params: companyId ? { companyId } : undefined,
    });
    return unwrap<AccountDto>(res.data);
  },

  updateAccount: async (
    accountId: string,
    request: UpdateAccountRequest,
    companyId?: number | string | null
  ): Promise<AccountDto> => {
    const res = await axiosInstance.put(ENDPOINTS.ACCOUNTING.ACCOUNT_BY_ID(accountId), request, {
      params: companyId ? { companyId } : undefined,
    });
    return unwrap<AccountDto>(res.data);
  },

  getJournals: async (params?: {
    companyId?: number | string | null;
    limit?: number;
    fromDate?: string;
    toDate?: string;
    status?: string;
  }): Promise<JournalHeaderDto[]> => {
    const res = await axiosInstance.get(ENDPOINTS.ACCOUNTING.JOURNALS, { params });
    const data = unwrap<JournalHeaderDto[]>(res.data);
    return Array.isArray(data) ? data : [];
  },

  createManualJournal: async (
    request: CreateManualJournalRequest,
    companyId?: number | string | null
  ): Promise<JournalHeaderDto> => {
    const res = await axiosInstance.post(ENDPOINTS.ACCOUNTING.JOURNALS, request, {
      params: companyId ? { companyId } : undefined,
    });
    return unwrap<JournalHeaderDto>(res.data);
  },

  reverseJournal: async (
    journalId: string,
    request: ReverseJournalRequest,
    companyId?: number | string | null
  ): Promise<JournalHeaderDto> => {
    const res = await axiosInstance.post(ENDPOINTS.ACCOUNTING.REVERSE_JOURNAL(journalId), request, {
      params: companyId ? { companyId } : undefined,
    });
    return unwrap<JournalHeaderDto>(res.data);
  },

  getAging: async (params: {
    companyId?: number | string | null;
    type: 'AR' | 'AP';
    asOfDate?: string;
  }): Promise<AgingReportDto> => {
    const res = await axiosInstance.get(ENDPOINTS.ACCOUNTING.AGING, { params });
    return unwrap<AgingReportDto>(res.data);
  },

  getTrialBalance: async (params?: {
    companyId?: number | string | null;
    periodId?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<TrialBalanceDto> => {
    const res = await axiosInstance.get(ENDPOINTS.ACCOUNTING.TRIAL_BALANCE, { params });
    return unwrap<TrialBalanceDto>(res.data);
  },

  getProfitAndLoss: async (params?: {
    companyId?: number | string | null;
    startDate?: string;
    endDate?: string;
  }): Promise<ProfitAndLossDto> => {
    const res = await axiosInstance.get(ENDPOINTS.ACCOUNTING.PROFIT_AND_LOSS, { params });
    return unwrap<ProfitAndLossDto>(res.data);
  },

  getBalanceSheet: async (params?: {
    companyId?: number | string | null;
    asOfDate?: string;
  }): Promise<BalanceSheetDto> => {
    const res = await axiosInstance.get(ENDPOINTS.ACCOUNTING.BALANCE_SHEET, { params });
    return unwrap<BalanceSheetDto>(res.data);
  },

  getVatReturn: async (params?: {
    companyId?: number | string | null;
    startDate?: string;
    endDate?: string;
  }): Promise<VatReturnDto> => {
    const res = await axiosInstance.get(ENDPOINTS.ACCOUNTING.VAT_RETURN, { params });
    return unwrap<VatReturnDto>(res.data);
  },

  getPeriods: async (companyId?: number | string | null): Promise<AccountingPeriodDto[]> => {
    const res = await axiosInstance.get(ENDPOINTS.ACCOUNTING.PERIODS, {
      params: companyId ? { companyId } : undefined,
    });
    const data = unwrap<AccountingPeriodDto[]>(res.data);
    return Array.isArray(data) ? data : [];
  },

  closePeriod: async (
    periodId: string,
    reason?: string,
    companyId?: number | string | null
  ): Promise<AccountingPeriodDto> => {
    const res = await axiosInstance.post(
      ENDPOINTS.ACCOUNTING.CLOSE_PERIOD(periodId),
      { reason: reason || null },
      { params: companyId ? { companyId } : undefined }
    );
    return unwrap<AccountingPeriodDto>(res.data);
  },

  reopenPeriod: async (
    periodId: string,
    companyId?: number | string | null
  ): Promise<AccountingPeriodDto> => {
    const res = await axiosInstance.post(
      ENDPOINTS.ACCOUNTING.REOPEN_PERIOD(periodId),
      {},
      { params: companyId ? { companyId } : undefined }
    );
    return unwrap<AccountingPeriodDto>(res.data);
  },

  getBankLines: async (
    companyId?: number | string | null,
    matchedOnly?: boolean
  ): Promise<BankStatementLineDto[]> => {
    const res = await axiosInstance.get(ENDPOINTS.ACCOUNTING.BANK_LINES, {
      params: {
        ...(companyId ? { companyId } : {}),
        ...(matchedOnly !== undefined ? { matchedOnly } : {}),
      },
    });
    const data = unwrap<BankStatementLineDto[]>(res.data);
    return Array.isArray(data) ? data : [];
  },

  importBankLines: async (
    request: ImportBankLinesRequest,
    companyId?: number | string | null
  ): Promise<BankStatementLineDto[]> => {
    const res = await axiosInstance.post(ENDPOINTS.ACCOUNTING.BANK_LINES, request, {
      params: companyId ? { companyId } : undefined,
    });
    const data = unwrap<BankStatementLineDto[]>(res.data);
    return Array.isArray(data) ? data : [];
  },

  autoMatchBankLines: async (
    companyId?: number | string | null
  ): Promise<BankAutoMatchResultDto> => {
    const res = await axiosInstance.post(
      ENDPOINTS.ACCOUNTING.BANK_AUTO_MATCH,
      {},
      { params: companyId ? { companyId } : undefined }
    );
    return unwrap<BankAutoMatchResultDto>(res.data);
  },

  matchBankLine: async (
    bankLineId: string,
    journalId: string,
    companyId?: number | string | null
  ): Promise<BankStatementLineDto> => {
    const res = await axiosInstance.post(
      ENDPOINTS.ACCOUNTING.BANK_MATCH(bankLineId),
      { journalId },
      { params: companyId ? { companyId } : undefined }
    );
    return unwrap<BankStatementLineDto>(res.data);
  },

  getOutbox: async (params?: {
    companyId?: number | string | null;
    status?: string;
    limit?: number;
  }): Promise<OutboxEntryDto[]> => {
    const res = await axiosInstance.get(ENDPOINTS.ACCOUNTING.OUTBOX, { params });
    const data = unwrap<OutboxEntryDto[]>(res.data);
    return Array.isArray(data) ? data : [];
  },

  drainOutbox: async (
    companyId?: number | string | null,
    batchSize = 50
  ): Promise<OutboxDrainResultDto> => {
    const res = await axiosInstance.post(
      ENDPOINTS.ACCOUNTING.OUTBOX_DRAIN,
      {},
      { params: { ...(companyId ? { companyId } : {}), batchSize } }
    );
    return unwrap<OutboxDrainResultDto>(res.data);
  },
};
