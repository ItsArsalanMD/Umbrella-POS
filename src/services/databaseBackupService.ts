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
import axiosInstance from 'src/utils/axios';

export interface TableRecordCount {
  tableName: string;
  category: string;
  recordCount: number;
}

export interface DatabaseInfo {
  databaseName: string;
  serverName: string;
  serverVersion: string;
  databaseSizeMB: number;
  totalTablesCount: number;
  totalRecordsCount: number;
  lastBackupDate: string | null;
  status: string;
  tableBreakdowns: TableRecordCount[];
}

export const databaseBackupService = {
  getDatabaseInfo: async (): Promise<DatabaseInfo> => {
    const res = await axiosInstance.get('/api/DatabaseBackup/info');
    return res.data;
  },

  downloadSqlBackup: async (): Promise<string> => {
    try {
      const response = await axiosInstance.get('/api/DatabaseBackup/download', {
        responseType: 'blob',
      });

      // Extract filename from header or fallback
      let fileName = `Umbrella-POS_FullBackup_${new Date().toISOString().replace(/[:.]/g, '-')}.bak`;
      const contentDisposition = response.headers['content-disposition'];
      if (contentDisposition) {
        const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
        if (match && match[1]) {
          fileName = match[1].replace(/['"]/g, '');
        }
      }

      // Trigger browser file download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return fileName;
    } catch (err: any) {
      if (err?.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const json = JSON.parse(text);
          if (json?.message) {
            throw new Error(json.message);
          }
        } catch (parseErr: any) {
          if (parseErr.message && parseErr.message !== 'Unexpected token') {
            throw parseErr;
          }
        }
      }
      throw err;
    }
  },

  downloadJsonExport: async (): Promise<string> => {
    try {
      const response = await axiosInstance.get('/api/DatabaseBackup/export-json', {
        responseType: 'blob',
      });

      let fileName = `Umbrella-POS_EmergencySnapshot_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      const contentDisposition = response.headers['content-disposition'];
      if (contentDisposition) {
        const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
        if (match && match[1]) {
          fileName = match[1].replace(/['"]/g, '');
        }
      }

      const url = window.URL.createObjectURL(
        new Blob([response.data], { type: 'application/json' })
      );
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return fileName;
    } catch (err: any) {
      if (err?.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const json = JSON.parse(text);
          if (json?.message) {
            throw new Error(json.message);
          }
        } catch (parseErr: any) {
          if (parseErr.message && parseErr.message !== 'Unexpected token') {
            throw parseErr;
          }
        }
      }
      throw err;
    }
  },
};
