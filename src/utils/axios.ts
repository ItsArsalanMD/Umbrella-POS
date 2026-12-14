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
import type { AxiosInstance, AxiosResponse, AxiosRequestConfig } from 'axios';

import axios from 'axios';

import { CONFIG } from 'src/config-global';

import { authService } from 'src/auth/auth-service';

// ----------------------------------------------------------------------

const axiosInstance: AxiosInstance = axios.create({
  baseURL: CONFIG.serverUrl,
});

let isRefreshing = false;
let pendingRequests: Array<() => void> = [];

const processQueue = (error?: unknown) => {
  pendingRequests.forEach((callback) => callback());
  pendingRequests = [];

  if (error) {
    throw error;
  }
};

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      config.headers['x-access-token'] = token;
      config.headers['X-Access-Token'] = token;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };
    const status = error.response?.status;
    const url = (originalRequest?.url || '').toLowerCase();

    if (
      status === 401 &&
      !url.includes('/auth/login') &&
      !url.includes('/auth/register') &&
      !originalRequest._retry
    ) {
      if (isRefreshing) {
        await new Promise<void>((resolve, reject) => {
          pendingRequests.push(() => {
            if (localStorage.getItem('accessToken')) {
              resolve();
            } else {
              reject(new Error('Session expired'));
            }
          });
        });

        return axiosInstance(originalRequest);
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const newToken = await authService.refreshAccessToken();
        if (newToken) {
          processQueue();
          return axiosInstance(originalRequest);
        }

        processQueue(new Error('Session expired'));
      } catch (refreshError) {
        processQueue(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    if (status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
      authService.logout();
    }

    const data = error.response?.data;
    let message = 'Something went wrong';

    if (typeof data === 'string') {
      message = data;
    } else if (data && typeof data === 'object') {
      message =
        (data as any).detailed ||
        (data as any).message ||
        (data as any).error ||
        (data as any).detail ||
        'Something went wrong';
    }

    const customError = new Error(message) as any;
    customError.status = status;
    customError.response = error.response;

    return Promise.reject(customError);
  }
);

export default axiosInstance;
