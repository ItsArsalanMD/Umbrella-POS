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
import { useState, useEffect, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Accordion from '@mui/material/Accordion';
import Typography from '@mui/material/Typography';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';
import CardContent from '@mui/material/CardContent';
import LinearProgress from '@mui/material/LinearProgress';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';

import { fDateTime } from 'src/utils/format-time';
import { fNumber } from 'src/utils/format-number';

import { DashboardContent } from 'src/layouts/dashboard';
import { type DatabaseInfo, databaseBackupService } from 'src/services/databaseBackupService';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { Scrollbar } from 'src/components/scrollbar';

// ----------------------------------------------------------------------

export function DatabaseBackupView() {
  const [dbInfo, setDbInfo] = useState<DatabaseInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [downloadingBak, setDownloadingBak] = useState<boolean>(false);
  const [downloadingJson, setDownloadingJson] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState<boolean>(false);

  const fetchDatabaseInfo = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage(null);
      const data = await databaseBackupService.getDatabaseInfo();
      setDbInfo(data);
    } catch (err: any) {
      console.error('Failed to fetch database info:', err);
      setErrorMessage(
        err?.response?.data?.message ||
          'Failed to connect to database server. Please check your network or credentials.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDatabaseInfo();
  }, [fetchDatabaseInfo]);

  const handleDownloadBak = async () => {
    try {
      setDownloadingBak(true);
      setSuccessMessage(null);
      setErrorMessage(null);

      const fileName = await databaseBackupService.downloadSqlBackup();
      setSuccessMessage(`Database backup "${fileName}" was generated and downloaded successfully.`);
      // Refresh DB info
      fetchDatabaseInfo();
    } catch (err: any) {
      console.error('Download SQL backup failed:', err);
      setErrorMessage(
        err?.response?.data?.message ||
          'Failed to generate SQL Server backup file. You can still download the Emergency JSON snapshot.'
      );
    } finally {
      setDownloadingBak(false);
    }
  };

  const handleDownloadJson = async () => {
    try {
      setDownloadingJson(true);
      setSuccessMessage(null);
      setErrorMessage(null);

      const fileName = await databaseBackupService.downloadJsonExport();
      setSuccessMessage(
        `Emergency snapshot "${fileName}" was generated and downloaded successfully.`
      );
    } catch (err: any) {
      console.error('Download JSON backup failed:', err);
      setErrorMessage(err?.response?.data?.message || 'Failed to export JSON data snapshot.');
    } finally {
      setDownloadingJson(false);
    }
  };

  const copyRestoreScript = () => {
    const dbName = dbInfo?.databaseName || 'InvoiceManagerWeb';
    const script = `-- SQL Server Database Restore Script
USE master;
ALTER DATABASE [${dbName}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
RESTORE DATABASE [${dbName}] 
FROM DISK = N'C:\\Path\\To\\Your\\BackupFile.bak' 
WITH FILE = 1, NOUNLOAD, REPLACE, STATS = 5;
ALTER DATABASE [${dbName}] SET MULTI_USER;
GO`;
    navigator.clipboard.writeText(script);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 3000);
  };

  return (
    <DashboardContent>
      {/* Header */}
      <Box
        sx={{
          mb: 4,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4">Database Backup & Disaster Recovery</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            Create and download on-demand full database backup archives for emergency safekeeping
            and system restoration.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          color="inherit"
          startIcon={<Iconify icon="solar:refresh-linear" />}
          onClick={fetchDatabaseInfo}
          disabled={loading}
          sx={{ flexShrink: 0 }}
        >
          Refresh Status
        </Button>
      </Box>

      {/* Notifications */}
      {successMessage && (
        <Alert
          severity="success"
          sx={{ mb: 3 }}
          onClose={() => setSuccessMessage(null)}
          icon={<Iconify icon="solar:check-circle-bold" />}
        >
          {successMessage}
        </Alert>
      )}

      {errorMessage && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          onClose={() => setErrorMessage(null)}
          icon={<Iconify icon="solar:danger-triangle-bold" />}
        >
          {errorMessage}
        </Alert>
      )}

      {/* Emergency Notice Banner */}
      <Alert
        severity="info"
        variant="outlined"
        sx={{
          mb: 4,
          bgcolor: 'background.neutral',
          borderColor: 'primary.light',
          '& .MuiAlert-icon': { color: 'primary.main' },
        }}
      >
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
          Emergency Client Backup Protocol
        </Typography>
        <Typography variant="body2">
          In emergency situations, hardware failures, or scheduled maintenance, you can download the
          full raw SQL Server (.bak) backup file below. This backup contains the entire database
          structure, transactional orders, inventory stock, customer & supplier ledgers, expenses,
          and security configurations.
        </Typography>
      </Alert>

      {loading && <LinearProgress sx={{ mb: 3, borderRadius: 1 }} />}

      {/* Metric Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: 2,
                bgcolor: 'primary.lighter',
                color: 'primary.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Iconify icon="solar:database-bold-duotone" width={28} />
            </Box>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                DATABASE NAME
              </Typography>
              <Typography variant="h6">{dbInfo?.databaseName || 'InvoiceManagerWeb'}</Typography>
              <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                {dbInfo?.serverName || 'localhost\\SQLEXPRESS'}
              </Typography>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: 2,
                bgcolor: 'info.lighter',
                color: 'info.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Iconify icon="solar:hard-drive-bold-duotone" width={28} />
            </Box>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                DATABASE SIZE
              </Typography>
              <Typography variant="h6">
                {dbInfo ? `${dbInfo.databaseSizeMB.toFixed(1)} MB` : '--'}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                Allocated Space
              </Typography>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: 2,
                bgcolor: 'warning.lighter',
                color: 'warning.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Iconify icon="solar:document-text-bold-duotone" width={28} />
            </Box>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                TOTAL DATA RECORDS
              </Typography>
              <Typography variant="h6">
                {dbInfo ? fNumber(dbInfo.totalRecordsCount) : '--'}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                Across {dbInfo?.totalTablesCount || 0} Core Tables
              </Typography>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: 2,
                bgcolor: 'success.lighter',
                color: 'success.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Iconify icon="solar:shield-check-bold-duotone" width={28} />
            </Box>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                SYSTEM STATUS
              </Typography>
              <Typography variant="h6" sx={{ color: 'success.main' }}>
                {dbInfo?.status || 'Online'}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                {dbInfo?.lastBackupDate
                  ? `Last: ${fDateTime(dbInfo.lastBackupDate)}`
                  : 'Ready to Backup'}
              </Typography>
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* Main Download Action Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* Option 1: Full SQL Server Backup (.bak) */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              border: 1,
              borderColor: 'primary.light',
              boxShadow: (theme) => theme.customShadows?.z8,
            }}
          >
            <CardHeader
              title={
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Iconify
                    icon="solar:server-square-bold-duotone"
                    width={24}
                    sx={{ color: 'primary.main' }}
                  />
                  <Typography variant="h6">Full SQL Server Backup (.bak)</Typography>
                  <Label color="primary">Recommended</Label>
                </Stack>
              }
              subheader="Native Microsoft SQL Server database backup archive"
            />
            <CardContent sx={{ pt: 1 }}>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                Generates a complete native SQL Server backup file containing all schemas, tables,
                constraints, stored views, and transaction history.
              </Typography>

              <Stack spacing={1} sx={{ mb: 3, pl: 1 }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Iconify
                    icon="solar:check-circle-bold"
                    width={18}
                    sx={{ color: 'success.main' }}
                  />
                  <Typography variant="caption">100% complete transactional consistency</Typography>
                </Stack>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Iconify
                    icon="solar:check-circle-bold"
                    width={18}
                    sx={{ color: 'success.main' }}
                  />
                  <Typography variant="caption">
                    Directly restorable in SSMS or SQL Server Azure / Express
                  </Typography>
                </Stack>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Iconify
                    icon="solar:check-circle-bold"
                    width={18}
                    sx={{ color: 'success.main' }}
                  />
                  <Typography variant="caption">
                    Includes all historical invoices, stock journals, & users
                  </Typography>
                </Stack>
              </Stack>

              <Button
                fullWidth
                size="large"
                variant="contained"
                color="primary"
                startIcon={
                  downloadingBak ? (
                    <CircularProgress size={20} color="inherit" />
                  ) : (
                    <Iconify icon="solar:download-square-bold" />
                  )
                }
                onClick={handleDownloadBak}
                disabled={downloadingBak || downloadingJson}
              >
                {downloadingBak
                  ? 'Generating & Downloading Backup...'
                  : 'Download Full SQL Backup (.bak)'}
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Option 2: Portable JSON Snapshot */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              border: 1,
              borderColor: 'divider',
            }}
          >
            <CardHeader
              title={
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Iconify
                    icon="solar:code-file-bold-duotone"
                    width={24}
                    sx={{ color: 'info.main' }}
                  />
                  <Typography variant="h6">Emergency JSON Data Export</Typography>
                  <Label color="info">Universal Format</Label>
                </Stack>
              }
              subheader="Human-readable and portable JSON data snapshot"
            />
            <CardContent sx={{ pt: 1 }}>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                Exports all system tables into a structured JSON file. Ideal for quick inspection,
                disaster auditing, custom scripting, or importing into other databases.
              </Typography>

              <Stack spacing={1} sx={{ mb: 3, pl: 1 }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Iconify
                    icon="solar:check-circle-bold"
                    width={18}
                    sx={{ color: 'success.main' }}
                  />
                  <Typography variant="caption">
                    Opens in any text editor or spreadsheet parser
                  </Typography>
                </Stack>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Iconify
                    icon="solar:check-circle-bold"
                    width={18}
                    sx={{ color: 'success.main' }}
                  />
                  <Typography variant="caption">
                    Works independent of SQL Server host version
                  </Typography>
                </Stack>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Iconify
                    icon="solar:check-circle-bold"
                    width={18}
                    sx={{ color: 'success.main' }}
                  />
                  <Typography variant="caption">Lightweight and instantly transferable</Typography>
                </Stack>
              </Stack>

              <Button
                fullWidth
                size="large"
                variant="outlined"
                color="info"
                startIcon={
                  downloadingJson ? (
                    <CircularProgress size={20} color="inherit" />
                  ) : (
                    <Iconify icon="solar:file-download-bold" />
                  )
                }
                onClick={handleDownloadJson}
                disabled={downloadingBak || downloadingJson}
              >
                {downloadingJson ? 'Exporting Snapshot...' : 'Export JSON Data Snapshot'}
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Database Tables Breakdown */}
      <Card sx={{ mb: 4 }}>
        <CardHeader
          title="Database Tables & Record Breakdown"
          subheader="Live record counts currently stored in the active database"
          action={
            <Label color="default" sx={{ mr: 1 }}>
              {dbInfo?.tableBreakdowns?.length || 0} Tables
            </Label>
          }
        />
        <TableContainer sx={{ position: 'relative' }}>
          <Scrollbar>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Table Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Module Category</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    Stored Records
                  </TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700 }}>
                    Backup Status
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {dbInfo?.tableBreakdowns && dbInfo.tableBreakdowns.length > 0 ? (
                  dbInfo.tableBreakdowns.map((table) => (
                    <TableRow key={table.tableName} hover>
                      <TableCell sx={{ fontWeight: 600 }}>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <Iconify
                            icon="solar:database-linear"
                            width={16}
                            sx={{ color: 'text.secondary' }}
                          />
                          <Typography variant="body2">{table.tableName}</Typography>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Label
                          color={
                            table.category === 'Sales'
                              ? 'success'
                              : table.category === 'Procurement'
                                ? 'warning'
                                : table.category === 'Inventory'
                                  ? 'info'
                                  : table.category === 'Security'
                                    ? 'error'
                                    : 'default'
                          }
                        >
                          {table.category}
                        </Label>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="subtitle2">{fNumber(table.recordCount)}</Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Label color="success" variant="soft">
                          Included
                        </Label>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                      {loading ? 'Loading table information...' : 'No table data available.'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Scrollbar>
        </TableContainer>
      </Card>

      {/* Database Restoration Guide */}
      <Card>
        <CardHeader
          title="Disaster Recovery & Restoration Instructions"
          subheader="Follow these steps to restore a .bak file into Microsoft SQL Server"
        />
        <CardContent>
          <Accordion defaultExpanded>
            <AccordionSummary expandIcon={<Iconify icon="solar:alt-arrow-down-linear" />}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                How to restore the database in SQL Server Management Studio (SSMS)
              </Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2" paragraph>
                1. Open <strong>SQL Server Management Studio (SSMS)</strong> and connect to your
                database instance.
              </Typography>
              <Typography variant="body2" paragraph>
                2. Right-click the <strong>Databases</strong> node in Object Explorer and select{' '}
                <strong>Restore Database...</strong>
              </Typography>
              <Typography variant="body2" paragraph>
                3. Under <i>Source</i>, choose <strong>Device</strong>, click <strong>...</strong>,
                and select the downloaded <code>.bak</code> file.
              </Typography>
              <Typography variant="body2" paragraph>
                4. Set the destination database name (e.g. <code>InvoiceManagerWeb</code>).
              </Typography>
              <Typography variant="body2">
                5. Under <i>Options</i>, check{' '}
                <strong>Overwrite the existing database (WITH REPLACE)</strong> and click{' '}
                <strong>OK</strong>.
              </Typography>
            </AccordionDetails>
          </Accordion>

          <Accordion>
            <AccordionSummary expandIcon={<Iconify icon="solar:alt-arrow-down-linear" />}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                T-SQL Command-Line Restoration Script
              </Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Box
                sx={{
                  p: 2,
                  bgcolor: 'grey.900',
                  color: 'grey.100',
                  borderRadius: 1,
                  fontFamily: 'monospace',
                  fontSize: 13,
                  position: 'relative',
                }}
              >
                <Tooltip title={copiedSql ? 'Copied!' : 'Copy Script'}>
                  <IconButton
                    size="small"
                    onClick={copyRestoreScript}
                    sx={{ position: 'absolute', top: 8, right: 8, color: 'common.white' }}
                  >
                    <Iconify icon={copiedSql ? 'solar:check-circle-bold' : 'solar:copy-linear'} />
                  </IconButton>
                </Tooltip>
                <pre style={{ margin: 0, overflowX: 'auto' }}>
                  {`-- SQL Server Database Restore Script
USE master;
ALTER DATABASE [${dbInfo?.databaseName || 'InvoiceManagerWeb'}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
RESTORE DATABASE [${dbInfo?.databaseName || 'InvoiceManagerWeb'}] 
FROM DISK = N'C:\\Path\\To\\Your\\BackupFile.bak' 
WITH FILE = 1, NOUNLOAD, REPLACE, STATS = 5;
ALTER DATABASE [${dbInfo?.databaseName || 'InvoiceManagerWeb'}] SET MULTI_USER;
GO`}
                </pre>
              </Box>
            </AccordionDetails>
          </Accordion>
        </CardContent>
      </Card>
    </DashboardContent>
  );
}
