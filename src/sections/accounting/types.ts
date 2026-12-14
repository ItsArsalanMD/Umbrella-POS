/*
 * Project: Umbrella-POS
 * Enterprise Accounting & General Ledger TypeScript Contracts
 */

export interface AccountGroupDto {
  accountGroupId: number;
  groupCode: string;
  groupName: string;
  normalBalance: string;
  statementType: string;
}

export interface AccountDto {
  accountId: string;
  companyId: string;
  accountGroupId: number;
  groupCode: string;
  groupName: string;
  parentAccountId?: string | null;
  accountCode: string;
  accountName: string;
  accountType: string;
  normalBalance: string;
  isControlAccount: boolean;
  isSystemAccount: boolean;
  isPostable: boolean;
  isActive: boolean;
  mappingKey: string;
  currentBalance: number;
  createdAtUtc: string;
}

export interface CreateAccountRequest {
  accountCode: string;
  accountName: string;
  accountType: string;
  accountGroupId?: number | null;
  groupCode?: string | null;
  parentAccountId?: string | null;
  normalBalance?: string | null;
  isControlAccount: boolean;
  isPostable: boolean;
}

export interface UpdateAccountRequest {
  accountName: string;
  accountType?: string | null;
  accountGroupId?: number | null;
  groupCode?: string | null;
  parentAccountId?: string | null;
  normalBalance?: string | null;
  isPostable?: boolean | null;
  isActive?: boolean | null;
}

export interface JournalLineDto {
  journalLineId: number;
  journalId: string;
  lineNumber: number;
  accountId: string;
  accountCode: string;
  accountName: string;
  description: string;
  debit: number;
  credit: number;
  currencyCode: string;
  partyType?: string | null;
  partyId?: string | null;
  costCenter?: string | null;
}

export interface JournalHeaderDto {
  journalId: string;
  companyId: string;
  branchId: string;
  periodId: string;
  journalNumber: string;
  journalDate: string;
  sourceModule: string;
  sourceDocumentType: string;
  sourceDocumentId: string;
  description: string;
  currencyCode: string;
  exchangeRate: number;
  totalDebit: number;
  totalCredit: number;
  status: string;
  postedAtUtc: string;
  reversalOfJournalId?: string | null;
  createdBy: string;
  lines: JournalLineDto[];
}

export interface CreateManualJournalLineRequest {
  accountId?: string | null;
  accountCode?: string | null;
  description?: string | null;
  debit: number;
  credit: number;
  partyType?: string | null;
  partyId?: string | null;
  costCenter?: string | null;
}

export interface CreateManualJournalRequest {
  journalDate: string;
  description?: string | null;
  currencyCode?: string | null;
  exchangeRate: number;
  sourceDocumentId?: string | null;
  lines: CreateManualJournalLineRequest[];
}

export interface ReverseJournalRequest {
  reversalDate?: string | null;
  reason?: string | null;
}

export interface AgingBucketRowDto {
  partyKey: string;
  partyName: string;
  vatNumber?: string | null;
  documentId: string;
  documentNumber: string;
  documentDate: string;
  dueDate: string;
  currencyCode: string;
  grossAmount: number;
  balanceAmount: number;
  overdueDays: number;
  bucket: string;
  notDue: number;
  days0To30: number;
  days31To60: number;
  days61To90: number;
  over90: number;
  status: string;
}

export interface AgingPartySummaryDto {
  partyKey: string;
  partyName: string;
  documentCount: number;
  totalGross: number;
  totalOutstanding: number;
  notDue: number;
  days0To30: number;
  days31To60: number;
  days61To90: number;
  over90: number;
}

export interface AgingReportDto {
  type: 'AR' | 'AP' | string;
  asOfDate: string;
  controlAccountCode: string;
  controlAccountBalance: number;
  totalGross: number;
  totalOutstanding: number;
  notDueTotal: number;
  days0To30Total: number;
  days31To60Total: number;
  days61To90Total: number;
  over90Total: number;
  rows: AgingBucketRowDto[];
  partySummaries: AgingPartySummaryDto[];
}

export interface TrialBalanceRowDto {
  accountId: string;
  accountCode: string;
  accountName: string;
  groupCode: string;
  accountType: string;
  normalBalance: string;
  totalDebit: number;
  totalCredit: number;
  netDebit: number;
  netCredit: number;
}

export interface TrialBalanceDto {
  companyId: string;
  periodId?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
  rows: TrialBalanceRowDto[];
}

export interface AccountBalanceSummaryDto {
  accountId: string;
  accountCode: string;
  accountName: string;
  groupCode: string;
  accountType: string;
  normalBalance: string;
  debit: number;
  credit: number;
  balance: number;
}

export interface ProfitAndLossDto {
  companyId: string;
  startDate: string;
  endDate: string;
  totalRevenue: number;
  totalCogs: number;
  grossProfit: number;
  totalOperatingExpenses: number;
  netProfit: number;
  revenueAccounts: AccountBalanceSummaryDto[];
  cogsAccounts: AccountBalanceSummaryDto[];
  expenseAccounts: AccountBalanceSummaryDto[];
}

export interface BalanceSheetDto {
  companyId: string;
  asOfDate: string;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  retainedEarningsAndProfit: number;
  totalLiabilitiesAndEquity: number;
  isBalanced: boolean;
  assetAccounts: AccountBalanceSummaryDto[];
  liabilityAccounts: AccountBalanceSummaryDto[];
  equityAccounts: AccountBalanceSummaryDto[];
}

export interface VatReturnDto {
  companyId: string;
  startDate: string;
  endDate: string;
  currencyCode: string;
  standardSalesTaxable: number;
  standardSalesVat: number;
  salesReturnsTaxable: number;
  salesReturnsVat: number;
  netSalesTaxable: number;
  outputVatAmount: number;
  standardPurchasesTaxable: number;
  inputVatAmount: number;
  netVatDue: number;
  isRecoverable: boolean;
}

export interface AccountingPeriodDto {
  periodId: string;
  companyId: string;
  financialYearId: string;
  yearCode: string;
  periodNumber: number;
  periodName: string;
  startDate: string;
  endDate: string;
  status: string;
  closedAtUtc?: string | null;
  isOpen: boolean;
}

export interface BankStatementLineDto {
  bankLineId: string;
  companyId: string;
  lineDate: string;
  description: string;
  amount: number;
  matchedJournalId?: string | null;
  matchedJournalNumber: string;
  isMatched: boolean;
  createdAt: string;
}

export interface ImportBankLinesRequest {
  lines?: { lineDate: string; description: string; amount: number }[];
  lineDate?: string;
  description?: string;
  amount?: number;
  autoMatch: boolean;
}

export interface BankAutoMatchResultDto {
  matchedCount: number;
  totalUnmatchedBefore: number;
  remainingUnmatched: number;
}

export interface OutboxEntryDto {
  id: number;
  companyId?: number | null;
  ticketId: string;
  number: string;
  tender: string;
  totalCents: number;
  totalAmount: number;
  sourceDocumentType: string;
  status: string;
  createdAt: string;
  processedAt?: string | null;
  retryCount: number;
  lastError?: string | null;
}

export interface OutboxDrainResultDto {
  pickedUpCount: number;
  processedCount: number;
  alreadyPostedSkippedCount: number;
  failedCount: number;
  processedIds: number[];
  errors: string[];
}

export interface AccountingDashboardSummaryDto {
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  cashInDrawer: number;
  bankBalance: number;
  cardClearingPending: number;
  accountsReceivable: number;
  accountsPayable: number;
  inventoryValue: number;
  vatLiability: number;
  inputVatRecoverable: number;
  pendingOutboxCount: number;
  unmatchedBankLinesCount: number;
  activePeriodName: string;
  isPeriodOpen: boolean;
}

export function formatSar(value: number | string | null | undefined, currency = 'SAR'): string {
  const num = Number(value ?? 0);
  const safe = Number.isFinite(num) ? num : 0;
  return `${currency} ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
