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
import type { Theme, SxProps } from '@mui/material/styles';
import type { AutocompleteRenderOptionState } from '@mui/material/Autocomplete';

import { useMemo } from 'react';

import TextField from '@mui/material/TextField';
import Autocomplete from '@mui/material/Autocomplete';
import CircularProgress from '@mui/material/CircularProgress';

// ----------------------------------------------------------------------

export interface SearchableAutocompleteOption {
  id?: string | number;
  value?: string | number;
  label?: string;
  name?: string;
  code?: string;
  companyId?: string | number;
  [key: string]: any;
}

export interface SearchableAutocompleteProps<T = any> {
  options: readonly T[];
  value?: string | number | T | null;
  onChange: (value: any, option: T | null) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  loading?: boolean;
  error?: boolean;
  helperText?: React.ReactNode;
  getOptionLabel?: (option: T) => string;
  getOptionValue?: (option: T) => any;
  isOptionEqualToValue?: (option: T, value: any) => boolean;
  clearable?: boolean;
  disableClearable?: boolean;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  sx?: SxProps<Theme>;
  name?: string;
  id?: string;
  noOptionsText?: React.ReactNode;
  loadingText?: React.ReactNode;
  renderOption?: (
    props: React.HTMLAttributes<HTMLLIElement>,
    option: T,
    state: AutocompleteRenderOptionState
  ) => React.ReactNode;
  startAdornment?: React.ReactNode;
  autoHighlight?: boolean;
}

// ----------------------------------------------------------------------

export function SearchableAutocomplete<T = any>({
  options = [],
  value,
  onChange,
  label,
  placeholder,
  required = false,
  disabled = false,
  loading = false,
  error = false,
  helperText,
  getOptionLabel: customGetOptionLabel,
  getOptionValue: customGetOptionValue,
  isOptionEqualToValue: customIsOptionEqualToValue,
  clearable = true,
  disableClearable,
  size = 'small',
  fullWidth = true,
  sx,
  name,
  id,
  noOptionsText = 'No options found',
  loadingText = 'Loading options...',
  renderOption,
  startAdornment,
  autoHighlight = true,
}: SearchableAutocompleteProps<T>) {
  // Default label extractor
  const defaultGetOptionLabel = (option: any): string => {
    if (option === null || option === undefined) return '';
    if (typeof option === 'string' || typeof option === 'number') return String(option);
    return (
      option.label ??
      option.name ??
      option.companyName ??
      option.customerName ??
      option.supplierName ??
      option.title ??
      option.code ??
      option.value ??
      (option.id !== undefined ? String(option.id) : '')
    );
  };

  // Default value/ID extractor
  const defaultGetOptionValue = (option: any): any => {
    if (option === null || option === undefined) return '';
    if (typeof option === 'string' || typeof option === 'number') return option;
    if (option.id !== undefined) return option.id;
    if (option.value !== undefined) return option.value;
    if (option.code !== undefined) return option.code;
    if (option.companyId !== undefined) return option.companyId;
    return option;
  };

  const getLabel = customGetOptionLabel || defaultGetOptionLabel;
  const getValue = customGetOptionValue || defaultGetOptionValue;

  // Resolve selected option from current value (which may be an ID, string, or object)
  const selectedOption = useMemo<T | null>(() => {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value === 'object' && value !== null) return value as T;

    const strValue = String(value);
    const found = options.find((opt: any) => {
      if (opt === null || opt === undefined) return false;
      const optVal = getValue(opt);
      const optLabel = getLabel(opt);
      return (
        optVal === value ||
        String(optVal) === strValue ||
        optLabel === value ||
        String(optLabel).toLowerCase() === strValue.toLowerCase()
      );
    });

    return found ?? null;
  }, [value, options, getValue, getLabel]);

  // Option equality check
  const isOptionEqual = (option: T, val: any): boolean => {
    if (customIsOptionEqualToValue) {
      return customIsOptionEqualToValue(option, val);
    }
    if (val === null || val === undefined) return false;
    const optVal = getValue(option);
    const valVal = typeof val === 'object' && val !== null ? getValue(val) : val;
    return optVal === valVal || String(optVal) === String(valVal);
  };

  return (
    <Autocomplete<T, false, boolean, false>
      id={id}
      size={size}
      fullWidth={fullWidth}
      disabled={disabled}
      loading={loading}
      options={options}
      value={selectedOption}
      disableClearable={disableClearable !== undefined ? disableClearable : !clearable}
      autoHighlight={autoHighlight}
      noOptionsText={noOptionsText}
      loadingText={loadingText}
      getOptionLabel={(opt) => getLabel(opt)}
      isOptionEqualToValue={isOptionEqual}
      renderOption={renderOption}
      onChange={(_, newValue) => {
        if (newValue === null) {
          onChange('', null);
        } else {
          const val = getValue(newValue);
          onChange(val, newValue);
        }
      }}
      sx={{
        '& .MuiOutlinedInput-root': {
          borderRadius: 1,
        },
        ...sx,
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          name={name}
          label={label}
          placeholder={placeholder}
          required={required}
          error={error}
          helperText={helperText}
          InputProps={{
            ...params.InputProps,
            startAdornment: (
              <>
                {startAdornment}
                {params.InputProps.startAdornment}
              </>
            ),
            endAdornment: (
              <>
                {loading ? <CircularProgress color="inherit" size={18} sx={{ mr: 1 }} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
    />
  );
}
