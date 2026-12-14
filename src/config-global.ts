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
import packageJson from '../package.json';

// ----------------------------------------------------------------------

export type ConfigValue = {
  appName: string;
  appVersion: string;
  serverUrl: string;
};

const fallbackServerUrl = 'https://umbrellaposapi.runasp.net/';
const normalizedServerUrl = import.meta.env.VITE_API_URL?.trim() || fallbackServerUrl;

export const CONFIG: ConfigValue = {
  appName: 'Umbrella-POS',
  appVersion: packageJson.version,
  serverUrl: normalizedServerUrl.endsWith('/') ? normalizedServerUrl : `${normalizedServerUrl}/`,
};
