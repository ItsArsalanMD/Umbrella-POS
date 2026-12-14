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
import type { Theme, Components } from '@mui/material/styles';

import { varAlpha } from 'minimal-shared/utils';

import SvgIcon from '@mui/material/SvgIcon';

// ----------------------------------------------------------------------

const SOLID_HOVER_OVERLAY = 'linear-gradient(rgba(0, 0, 0, 0.10), rgba(0, 0, 0, 0.10))';
const SOLID_ACTIVE_OVERLAY = 'linear-gradient(rgba(0, 0, 0, 0.20), rgba(0, 0, 0, 0.20))';

const MuiBackdrop: Components<Theme>['MuiBackdrop'] = {
  styleOverrides: {
    root: {
      backgroundColor: 'rgba(20, 26, 33, 0.8)',
    },
    invisible: {
      background: 'transparent',
    },
  },
};

const MuiDialog: Components<Theme>['MuiDialog'] = {
  styleOverrides: {
    paper: ({ theme }) => ({
      borderRadius: 16,
      boxShadow: theme.vars.customShadows.dialog,
      border: `1px solid ${theme.vars.palette.divider}`,
    }),
  },
};

const MuiDialogTitle: Components<Theme>['MuiDialogTitle'] = {
  styleOverrides: {
    root: ({ theme }) => ({
      padding: theme.spacing(2.5, 3),
      fontWeight: 700,
    }),
  },
};

const MuiDialogContent: Components<Theme>['MuiDialogContent'] = {
  styleOverrides: {
    root: ({ theme }) => ({
      padding: theme.spacing(2.5, 3),
    }),
  },
};

const MuiDialogActions: Components<Theme>['MuiDialogActions'] = {
  styleOverrides: {
    root: ({ theme }) => ({
      padding: theme.spacing(2, 3),
      gap: theme.spacing(1),
    }),
  },
};

const MuiButton: Components<Theme>['MuiButton'] = {
  defaultProps: {
    disableElevation: true,
  },
  styleOverrides: {
    root: {
      fontWeight: 600,
      borderRadius: 8,
      textTransform: 'none',
    },
    // CRITICAL HOVER RULE: Solid contained buttons NEVER replace background with #F4F6F8 on hover.
    // They apply a non-destructive dark overlay so solid background and crisp white text remain intact.
    contained: {
      '&:hover': {
        backgroundImage: SOLID_HOVER_OVERLAY,
      },
      '&:active': {
        backgroundImage: SOLID_ACTIVE_OVERLAY,
      },
    },
    containedPrimary: ({ theme }) => ({
      color: '#FFFFFF',
      backgroundColor: theme.vars.palette.primary.main,
      '&:hover': {
        color: '#FFFFFF',
        backgroundColor: theme.vars.palette.primary.dark,
        backgroundImage: SOLID_HOVER_OVERLAY,
      },
      '&:active': {
        color: '#FFFFFF',
        backgroundColor: theme.vars.palette.primary.darker,
      },
    }),
    containedSecondary: ({ theme }) => ({
      color: '#FFFFFF',
      backgroundColor: theme.vars.palette.secondary.main,
      '&:hover': {
        color: '#FFFFFF',
        backgroundColor: theme.vars.palette.secondary.main,
        backgroundImage: SOLID_HOVER_OVERLAY,
      },
      '&:active': {
        backgroundImage: SOLID_ACTIVE_OVERLAY,
      },
    }),
    containedSuccess: ({ theme }) => ({
      color: '#FFFFFF',
      backgroundColor: theme.vars.palette.success.main,
      '&:hover': {
        color: '#FFFFFF',
        backgroundColor: theme.vars.palette.success.main,
        backgroundImage: SOLID_HOVER_OVERLAY,
      },
      '&:active': {
        backgroundImage: SOLID_ACTIVE_OVERLAY,
      },
    }),
    containedError: ({ theme }) => ({
      color: '#FFFFFF',
      backgroundColor: theme.vars.palette.error.main,
      '&:hover': {
        color: '#FFFFFF',
        backgroundColor: theme.vars.palette.error.main,
        backgroundImage: SOLID_HOVER_OVERLAY,
      },
      '&:active': {
        backgroundImage: SOLID_ACTIVE_OVERLAY,
      },
    }),
    containedWarning: ({ theme }) => ({
      color: theme.vars.palette.warning.contrastText,
      backgroundColor: theme.vars.palette.warning.main,
      '&:hover': {
        color: theme.vars.palette.warning.contrastText,
        backgroundColor: theme.vars.palette.warning.main,
        backgroundImage: SOLID_HOVER_OVERLAY,
      },
      '&:active': {
        backgroundImage: SOLID_ACTIVE_OVERLAY,
      },
    }),
    containedInfo: ({ theme }) => ({
      color: '#FFFFFF',
      backgroundColor: theme.vars.palette.info.main,
      '&:hover': {
        color: '#FFFFFF',
        backgroundColor: theme.vars.palette.info.main,
        backgroundImage: SOLID_HOVER_OVERLAY,
      },
      '&:active': {
        backgroundImage: SOLID_ACTIVE_OVERLAY,
      },
    }),
    containedInherit: ({ theme }) => ({
      color: '#FFFFFF',
      backgroundColor: theme.vars.palette.grey[800],
      '&:hover': {
        color: '#FFFFFF',
        backgroundColor: '#2D3A47',
        backgroundImage: SOLID_HOVER_OVERLAY,
      },
      '&:active': {
        color: '#FFFFFF',
        backgroundColor: theme.vars.palette.grey[900],
      },
    }),
    outlinedInherit: ({ theme }) => ({
      color: theme.vars.palette.text.primary,
      borderColor: theme.vars.palette.grey[300],
      '&:hover': {
        borderColor: theme.vars.palette.grey[500],
        backgroundColor: 'rgba(28, 37, 46, 0.04)',
      },
    }),
    outlinedPrimary: ({ theme }) => ({
      color: theme.vars.palette.primary.main,
      borderColor: varAlpha(theme.vars.palette.primary.mainChannel, 0.48),
      '&:hover': {
        borderColor: theme.vars.palette.primary.main,
        backgroundColor: varAlpha(theme.vars.palette.primary.mainChannel, 0.08),
      },
    }),
    sizeSmall: {
      minHeight: 36,
      padding: '4px 12px',
    },
    sizeMedium: {
      minHeight: 40,
      padding: '6px 16px',
    },
    sizeLarge: {
      minHeight: 46,
      padding: '8px 22px',
    },
  },
};

const MuiCard: Components<Theme>['MuiCard'] = {
  styleOverrides: {
    root: ({ theme }) => ({
      zIndex: 0,
      position: 'relative',
      boxShadow: theme.vars.customShadows.card,
      borderRadius: 16,
      border: `1px solid ${theme.vars.palette.divider}`,
    }),
  },
};

const MuiCardHeader: Components<Theme>['MuiCardHeader'] = {
  defaultProps: {
    titleTypographyProps: { variant: 'h6', fontWeight: 700 },
    subheaderTypographyProps: { variant: 'body2' },
  },
  styleOverrides: {
    root: ({ theme }) => ({
      padding: theme.spacing(2.5, 3, 0),
    }),
  },
};

const MuiOutlinedInput: Components<Theme>['MuiOutlinedInput'] = {
  styleOverrides: {
    root: ({ theme }) => ({
      borderRadius: 8,
      backgroundColor: theme.vars.palette.background.paper,
      '&:not(.MuiInputBase-multiline):not(.MuiInputBase-sizeSmall)': {
        minHeight: 40,
      },
      '&.MuiInputBase-sizeSmall:not(.MuiInputBase-multiline)': {
        minHeight: 38,
      },
      '&:hover .MuiOutlinedInput-notchedOutline': {
        borderColor: theme.vars.palette.grey[500],
      },
      '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
        borderColor: theme.vars.palette.primary.main,
        borderWidth: 1.5,
      },
    }),
    notchedOutline: ({ theme }) => ({
      borderColor: theme.vars.palette.grey[300],
      borderRadius: 8,
    }),
    input: {
      padding: '8px 12px',
    },
    inputSizeSmall: {
      padding: '7px 10px',
    },
  },
};

const MuiTextField: Components<Theme>['MuiTextField'] = {
  defaultProps: {
    size: 'small',
  },
};

const MuiSelect: Components<Theme>['MuiSelect'] = {
  defaultProps: {
    size: 'small',
  },
  styleOverrides: {
    select: {
      display: 'flex',
      alignItems: 'center',
    },
  },
};

const MuiPaper: Components<Theme>['MuiPaper'] = {
  defaultProps: { elevation: 0 },
  styleOverrides: {
    root: { backgroundImage: 'none' },
    outlined: ({ theme }) => ({
      borderColor: theme.vars.palette.divider,
    }),
  },
};

const MuiTableCell: Components<Theme>['MuiTableCell'] = {
  styleOverrides: {
    root: ({ theme }) => ({
      fontSize: theme.typography.pxToRem(13.5),
      color: theme.vars.palette.text.primary,
      borderBottom: `1px solid ${theme.vars.palette.divider}`,
    }),
    head: ({ theme }) => ({
      height: 40,
      paddingTop: 8,
      paddingBottom: 8,
      fontSize: theme.typography.pxToRem(12.5),
      color: theme.vars.palette.text.secondary,
      fontWeight: theme.typography.fontWeightSemiBold,
      backgroundColor: theme.vars.palette.background.neutral,
      borderBottom: `1px solid ${theme.vars.palette.divider}`,
    }),
    body: ({ theme }) => ({
      color: theme.vars.palette.text.primary,
      borderBottom: `1px solid ${theme.vars.palette.divider}`,
    }),
    footer: ({ theme }) => ({
      color: theme.vars.palette.text.secondary,
      borderBottom: `1px solid ${theme.vars.palette.divider}`,
    }),
  },
};

const MuiTableHead: Components<Theme>['MuiTableHead'] = {
  styleOverrides: {
    root: ({ theme }) => ({
      backgroundColor: theme.vars.palette.background.neutral,
      '& .MuiTableCell-root': {
        height: 40,
        color: theme.vars.palette.text.secondary,
        fontWeight: theme.typography.fontWeightSemiBold,
        backgroundColor: theme.vars.palette.background.neutral,
        borderBottom: `1px solid ${theme.vars.palette.divider}`,
      },
    }),
  },
};

const MuiTableRow: Components<Theme>['MuiTableRow'] = {
  styleOverrides: {
    root: ({ theme }) => ({
      '&.MuiTableRow-root:not(.MuiTableRow-head)': {
        minHeight: 44,
      },
      '&:last-child .MuiTableCell-root': {
        borderBottom: 0,
      },
      '&.Mui-selected': {
        backgroundColor: theme.vars.palette.action.selected,
        '& .MuiTableCell-root': {
          color: theme.vars.palette.primary.main,
        },
        '&:hover': {
          backgroundColor: theme.vars.palette.action.selected,
        },
      },
      '&.MuiTableRow-hover:hover': {
        backgroundColor: theme.vars.palette.action.hover,
      },
    }),
  },
};

const MuiTablePagination: Components<Theme>['MuiTablePagination'] = {
  defaultProps: {
    backIconButtonProps: {
      size: 'small',
    },
    nextIconButtonProps: {
      size: 'small',
    },
  },
  styleOverrides: {
    root: ({ theme }) => ({
      color: theme.vars.palette.text.primary,
      borderTop: `1px solid ${theme.vars.palette.divider}`,
    }),
    toolbar: {
      minHeight: 56,
    },
    select: ({ theme }) => ({
      color: theme.vars.palette.text.primary,
      '&:focus': {
        borderRadius: theme.shape.borderRadius,
      },
    }),
    selectIcon: ({ theme }) => ({
      color: theme.vars.palette.text.secondary,
    }),
    selectLabel: ({ theme }) => ({
      color: theme.vars.palette.text.secondary,
    }),
    displayedRows: ({ theme }) => ({
      color: theme.vars.palette.text.primary,
    }),
    actions: ({ theme }) => ({
      color: theme.vars.palette.text.secondary,
      '& .MuiIconButton-root': {
        color: theme.vars.palette.text.secondary,
        '&:hover': {
          color: theme.vars.palette.text.primary,
          backgroundColor: theme.vars.palette.action.hover,
        },
        '&.Mui-disabled': {
          color: theme.vars.palette.action.disabled,
        },
      },
    }),
  },
};

const MuiTableSortLabel: Components<Theme>['MuiTableSortLabel'] = {
  styleOverrides: {
    root: ({ theme }) => ({
      color: theme.vars.palette.text.secondary,
      '&:hover': {
        color: theme.vars.palette.text.primary,
      },
      '&.Mui-active': {
        color: theme.vars.palette.text.primary,
        fontWeight: theme.typography.fontWeightSemiBold,
        '& .MuiTableSortLabel-icon': {
          color: `${theme.vars.palette.text.primary} !important`,
          opacity: 1,
        },
      },
    }),
    icon: ({ theme }) => ({
      color: `${theme.vars.palette.text.secondary} !important`,
    }),
  },
};

const MuiTableContainer: Components<Theme>['MuiTableContainer'] = {
  styleOverrides: {
    root: ({ theme }) => ({
      position: 'relative',
      borderBottomColor: theme.vars.palette.divider,
    }),
  },
};

const MuiIconButton: Components<Theme>['MuiIconButton'] = {
  styleOverrides: {
    root: ({ theme }) => ({
      color: theme.vars.palette.text.secondary,
      '&:hover': {
        color: theme.vars.palette.text.primary,
        backgroundColor: theme.vars.palette.action.hover,
      },
    }),
    colorPrimary: ({ theme }) => ({
      color: theme.vars.palette.primary.main,
      '&:hover': {
        backgroundColor: varAlpha(theme.vars.palette.primary.mainChannel, 0.08),
      },
    }),
    colorSecondary: ({ theme }) => ({
      color: theme.vars.palette.secondary.main,
      '&:hover': {
        backgroundColor: varAlpha(theme.vars.palette.secondary.mainChannel, 0.08),
      },
    }),
    colorInfo: ({ theme }) => ({
      color: theme.vars.palette.info.main,
      '&:hover': {
        backgroundColor: varAlpha(theme.vars.palette.info.mainChannel, 0.08),
      },
    }),
    colorSuccess: ({ theme }) => ({
      color: theme.vars.palette.success.main,
      '&:hover': {
        backgroundColor: varAlpha(theme.vars.palette.success.mainChannel, 0.08),
      },
    }),
    colorWarning: ({ theme }) => ({
      color: theme.vars.palette.warning.main,
      '&:hover': {
        backgroundColor: varAlpha(theme.vars.palette.warning.mainChannel, 0.08),
      },
    }),
    colorError: ({ theme }) => ({
      color: theme.vars.palette.error.main,
      '&:hover': {
        backgroundColor: varAlpha(theme.vars.palette.error.mainChannel, 0.08),
      },
    }),
  },
};

const MuiMenuItem: Components<Theme>['MuiMenuItem'] = {
  styleOverrides: {
    root: ({ theme }) => ({
      ...theme.typography.body2,
      borderRadius: 6,
      color: theme.vars.palette.text.primary,
      '&:hover': {
        backgroundColor: theme.vars.palette.background.neutral,
      },
      '&.Mui-selected': {
        backgroundColor: theme.vars.palette.action.selected,
        color: theme.vars.palette.primary.main,
        fontWeight: theme.typography.fontWeightSemiBold,
        '&:hover': {
          backgroundColor: theme.vars.palette.action.selected,
        },
      },
    }),
  },
};

const MuiLink: Components<Theme>['MuiLink'] = {
  defaultProps: { underline: 'hover' },
};

const MuiFormControlLabel: Components<Theme>['MuiFormControlLabel'] = {
  styleOverrides: {
    label: ({ theme }) => ({
      ...theme.typography.body2,
    }),
  },
};

const MuiCheckbox: Components<Theme>['MuiCheckbox'] = {
  defaultProps: {
    size: 'small',
    icon: (
      <SvgIcon>
        <path d="M17.9 2.318A5 5 0 0 1 22.895 7.1l.005.217v10a5 5 0 0 1-4.783 4.995l-.217.005h-10a5 5 0 0 1-4.995-4.783l-.005-.217v-10a5 5 0 0 1 4.783-4.996l.217-.004h10Zm-.5 1.5h-9a4 4 0 0 0-4 4v9a4 4 0 0 0 4 4h9a4 4 0 0 0 4-4v-9a4 4 0 0 0-4-4Z" />
      </SvgIcon>
    ),
    checkedIcon: (
      <SvgIcon>
        <path d="M17 2a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm-1.625 7.255-4.13 4.13-1.75-1.75a.881.881 0 0 0-1.24 0c-.34.34-.34.89 0 1.24l2.38 2.37c.17.17.39.25.61.25.23 0 .45-.08.62-.25l4.75-4.75c.34-.34.34-.89 0-1.24a.881.881 0 0 0-1.24 0Z" />
      </SvgIcon>
    ),
    indeterminateIcon: (
      <SvgIcon>
        <path d="M17,2 C19.7614,2 22,4.23858 22,7 L22,7 L22,17 C22,19.7614 19.7614,22 17,22 L17,22 L7,22 C4.23858,22 2,19.7614 2,17 L2,17 L2,7 C2,4.23858 4.23858,2 7,2 L7,2 Z M15,11 L9,11 C8.44772,11 8,11.4477 8,12 C8,12.5523 8.44772,13 9,13 L15,13 C15.5523,13 16,12.5523 16,12 C16,11.4477 15.5523,11 15,11 Z" />
      </SvgIcon>
    ),
  },
};

const MuiRadio: Components<Theme>['MuiRadio'] = {
  defaultProps: {
    size: 'small',
    icon: (
      <SvgIcon>
        <path
          d="M12 2C13.9778 2 15.9112 2.58649 17.5557 3.6853C19.2002 4.78412 20.4819 6.3459 21.2388 8.17317C21.9957 10.0004 22.1937 12.0111 21.8079 13.9509C21.422 15.8907 20.4696 17.6725 19.0711 19.0711C17.6725 20.4696 15.8907 21.422 13.9509 21.8079C12.0111 22.1937 10.0004 21.9957 8.17317 21.2388C6.3459 20.4819 4.78412 19.2002 3.6853 17.5557C2.58649 15.9112 2 13.9778 2 12C2 6.477 6.477 2 12 2ZM12 3.5C9.74566 3.5 7.58365 4.39553 5.98959 5.98959C4.39553 7.58365 3.5 9.74566 3.5 12C3.5 14.2543 4.39553 16.4163 5.98959 18.0104C7.58365 19.6045 9.74566 20.5 12 20.5C14.2543 20.5 16.4163 19.6045 18.0104 18.0104C19.6045 16.4163 20.5 14.2543 20.5 12C20.5 9.74566 19.6045 7.58365 18.0104 5.98959C16.4163 4.39553 14.2543 3.5 12 3.5Z"
          fill="currentColor"
        />
      </SvgIcon>
    ),
    checkedIcon: (
      <SvgIcon>
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2C6.477 2 2 6.477 2 12C2 17.523 6.477 22 12 22C17.523 22 22 17.523 22 12C22 6.477 17.523 2 12 2ZM12 8C10.9391 8 9.92172 8.42143 9.17157 9.17157C8.42143 9.92172 8 10.9391 8 12C8 13.0609 8.42143 14.0783 9.17157 14.8284C9.92172 15.5786 10.9391 16 12 16C13.0609 16 14.0783 15.5786 14.8284 14.8284C15.5786 14.0783 16 13.0609 16 12C16 10.9391 15.5786 9.92172 14.8284 9.17157C14.0783 8.42143 13.0609 8 12 8Z"
          fill="currentColor"
        />
      </SvgIcon>
    ),
  },
};

const MuiChip: Components<Theme>['MuiChip'] = {
  styleOverrides: {
    root: {
      fontWeight: 600,
      borderRadius: 8,
    },
    outlined: ({ theme }) => ({
      borderColor: theme.vars.palette.divider,
    }),
  },
};

const MuiSkeleton: Components<Theme>['MuiSkeleton'] = {
  styleOverrides: {
    root: ({ theme }) => ({
      backgroundColor: theme.vars.palette.action.hover,
    }),
  },
};

// ----------------------------------------------------------------------

export const components = {
  MuiCard,
  MuiChip,
  MuiLink,
  MuiPaper,
  MuiRadio,
  MuiButton,
  MuiDialog,
  MuiSelect,
  MuiBackdrop,
  MuiMenuItem,
  MuiCheckbox,
  MuiTextField,
  MuiTableCell,
  MuiTableHead,
  MuiTableRow,
  MuiDialogTitle,
  MuiDialogContent,
  MuiDialogActions,
  MuiTablePagination,
  MuiTableSortLabel,
  MuiTableContainer,
  MuiIconButton,
  MuiSkeleton,
  MuiCardHeader,
  MuiOutlinedInput,
  MuiFormControlLabel,
};
