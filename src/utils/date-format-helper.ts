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
import type { Dayjs } from 'dayjs';

import dayjs from 'dayjs';

/**
 * Converts a YYYY-MM-DD string to a Dayjs object for MUI DatePicker.
 * Returns null if the string is empty or invalid.
 */
export function parseDateString(dateStr: string | null | undefined): Dayjs | null {
  if (!dateStr || typeof dateStr !== 'string' || !dateStr.trim()) {
    return null;
  }
  const parsed = dayjs(dateStr.trim());
  return parsed.isValid() ? parsed : null;
}

/**
 * Converts a Dayjs object from MUI DatePicker to a YYYY-MM-DD string.
 * Returns empty string if date is null or invalid.
 */
export function formatDateString(date: Dayjs | null | undefined): string {
  if (!date || !dayjs.isDayjs(date) || !date.isValid()) {
    return '';
  }
  return date.format('YYYY-MM-DD');
}
