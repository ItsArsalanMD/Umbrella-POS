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
import type { RouteObject } from 'react-router';

import { lazy, Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import LinearProgress, { linearProgressClasses } from '@mui/material/LinearProgress';

import { AuthLayout } from 'src/layouts/auth';
import { DashboardLayout } from 'src/layouts/dashboard';

import { StoreLauncherView } from 'src/sections/administration/view/store-launcher-view';

import { PublicRoute, ProtectedRoute } from 'src/auth/auth-context';

const OfflinePage = lazy(() => import('src/pages/dashboard/offline'));

// ----------------------------------------------------------------------

export const DashboardPage = lazy(() => import('src/pages/dashboard'));
export const BlogPage = lazy(() => import('src/pages/blog'));
export const UserPage = lazy(() => import('src/pages/user'));
export const SignInPage = lazy(() => import('src/pages/sign-in'));
export const SignUpPage = lazy(() => import('../pages/sign-up'));
export const ForgotPasswordPage = lazy(() => import('src/pages/forgot-password'));
export const ProductsPage = lazy(() => import('src/pages/products'));
export const Page404 = lazy(() => import('src/pages/page-not-found'));

// New Pages
export const CustomersPage = lazy(() => import('src/pages/customers'));

// Suppliers
export const SupplierListPage = lazy(() => import('src/pages/suppliers/index'));
export const AddSupplierPage = lazy(() => import('src/pages/suppliers/add-supplier'));

// Purchase Module
export const ManagePurchasePage = lazy(() => import('src/pages/purchase/manage'));
export const CreatePurchasePage = lazy(() => import('src/pages/purchase/create'));

export const CreateOrderPage = lazy(() => import('src/pages/orders/create'));
export const NewOrderPage = lazy(() => import('src/pages/new-order'));
export const OrderManagePage = lazy(() => import('src/pages/orders/manage'));
export const EditOrderPage = lazy(() => import('../pages/orders/edit'));
export const ReturnsPage = lazy(() => import('src/pages/orders/returns'));
export const QuotationsPage = lazy(() => import('src/pages/orders/quotations'));
export const AccountingPage = lazy(() => import('src/pages/accounting'));
export const ExpensesPage = lazy(() => import('src/pages/expenses/index'));
export const SettingsPage = lazy(() => import('src/pages/settings'));
export const AboutPage = lazy(() => import('src/pages/about'));
export const TerminalSettingsPage = lazy(() => import('src/pages/terminal-settings/index'));
export const CashierShiftsPage = lazy(() => import('src/pages/terminal-settings/cashier-shifts'));
export const TerminalListPage = lazy(() => import('../pages/terminal-list/index'));
export const DatabaseBackupPage = lazy(() => import('src/pages/database-backup'));
export const ComponentsPage = lazy(() => import('src/pages/components'));
export const UserManagementPage = lazy(() => import('src/pages/administration/users'));
export const RoleManagementPage = lazy(() => import('src/pages/administration/roles'));
export const CompanyMasterPage = lazy(() => import('src/pages/administration/company-master'));
export const LicenseManagementPage = lazy(() => import('src/pages/administration/license'));
export const StoreLauncherPage = lazy(() => import('src/pages/administration/store-launcher'));
export const StoreCategoriesPage = lazy(() => import('src/pages/store/categories'));
export const StoreProductsPage = lazy(() => import('src/pages/store/products'));
export const ProfilePage = lazy(() => import('src/pages/profile'));
export const GeneralMasterFormPage = lazy(() => import('src/pages/general-master/general-master-form-page'));
export const GeneralMasterPage = lazy(() => import('src/pages/general-master/general-master-list-page'));
export const GeneralDetailFormPage = lazy(() => import('src/pages/general-detail/general-detail-form-page'));
export const GeneralDetailPage = lazy(() => import('src/pages/general-detail/general-detail-list-page'));
// Stocks
export const ItemAlertPage = lazy(() => import('src/pages/stocks/item-alert'));
export const PurchasePage = lazy(() => import('src/pages/stocks/purchase'));
export const CategoryPage = lazy(() => import('src/pages/stocks/category'));
export const CreateLabelPage = lazy(() => import('src/pages/stocks/create-label'));

// Reports
export const SalesReportPage = lazy(() => import('src/pages/reports/sales'));
export const TopSalesPage = lazy(() => import('src/pages/reports/top-sales'));
export const ReturnReportPage = lazy(() => import('src/pages/reports/return'));
export const TaxReportPage = lazy(() => import('src/pages/reports/tax'));
export const StockReportPage = lazy(() => import('src/pages/reports/stock'));
export const ExpenseReportPage = lazy(() => import('src/pages/reports/expense'));
export const DayWisePurchaseReportPage = lazy(() => import('src/pages/reports/daywise-purchase'));
export const CustomerReportPage = lazy(() => import('src/pages/reports/customer'));
export const SupplierReportPage = lazy(() => import('src/pages/reports/supplier'));

const CustomerAddPage = lazy(() => import('src/pages/customer/add'));
const CustomerManagePage = lazy(() => import('src/pages/customer/manage'));

const renderFallback = () => (
  <Box
    sx={{
      display: 'flex',
      flex: '1 1 auto',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <LinearProgress
      sx={{
        width: 1,
        maxWidth: 320,
        bgcolor: (theme) => varAlpha(theme.vars.palette.text.primaryChannel, 0.16),
        [`& .${linearProgressClasses.bar}`]: { bgcolor: 'text.primary' },
      }}
    />
  </Box>
);

export const routesSection: RouteObject[] = [
  {
    path: '/',
    element: (
      <PublicRoute>
        <AuthLayout>
          <SignInPage />
        </AuthLayout>
      </PublicRoute>
    ),
  },
  {
    path: 'dashboard',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <Outlet />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'user', element: <UserPage /> },
      { path: 'products', element: <ProductsPage /> },
      { path: 'blog', element: <BlogPage /> },
      { path: 'customers', element: <CustomersPage /> },
      { path: 'suppliers', element: <SupplierListPage /> },
      { path: 'new-order', element: <NewOrderPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'settings/terminal', element: <TerminalSettingsPage /> },
      { path: 'settings/terminal/:id/edit', element: <TerminalSettingsPage /> },
      { path: 'settings/terminal-list', element: <TerminalListPage /> },
      { path: 'settings/cashier-shifts', element: <CashierShiftsPage /> },
      { path: 'database-backup', element: <DatabaseBackupPage /> },
      { path: 'store-launcher', element: <StoreLauncherPage /> },
      { path: 'store-categories', element: <StoreCategoriesPage /> },
      { path: 'store-products', element: <StoreProductsPage /> },
      {
        path: 'store',
        children: [
          { index: true, element: <StoreCategoriesPage /> },
          { path: 'categories', element: <StoreCategoriesPage /> },
          { path: 'products', element: <StoreProductsPage /> },
        ],
      },
      { path: 'components', element: <ComponentsPage /> },
      { path: 'expenses', element: <ExpensesPage /> },
      { path: 'accounting', element: <AccountingPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'offline', element: <OfflinePage /> },

      {
        path: 'customer',
        children: [
          { index: true, element: <CustomerManagePage /> },
          { path: 'manage', element: <CustomerManagePage /> },
          { path: 'add', element: <CustomerAddPage /> },
          { path: 'edit/:id', element: <CustomerAddPage /> },
        ],
      },
      {
        path: 'order',
        children: [
          { index: true, element: <OrderManagePage /> },
          { path: 'manage', element: <OrderManagePage /> },
          { path: 'create', element: <CreateOrderPage /> },
          { path: 'view/:id', element: <CreateOrderPage /> },
          { path: 'edit/:id', element: <EditOrderPage /> },
          { path: 'quotations', element: <QuotationsPage /> },
          { path: 'returns', element: <ReturnsPage /> },
        ],
      },
      {
        path: 'stocks',
        children: [
          { path: 'item-alert', element: <ItemAlertPage /> },
          { path: 'purchase', element: <PurchasePage /> },
          { path: 'category', element: <CategoryPage /> },
          { path: 'create-label', element: <CreateLabelPage /> },
        ],
      },

      {
        path: 'reports',
        children: [
          { path: 'sales', element: <SalesReportPage /> },
          { path: 'top-sales', element: <TopSalesPage /> },
          { path: 'return', element: <ReturnReportPage /> },
          { path: 'tax', element: <TaxReportPage /> },
          { path: 'stock', element: <StockReportPage /> },
          { path: 'expense', element: <ExpenseReportPage /> },
          { path: 'daywise-purchase', element: <DayWisePurchaseReportPage /> },
          { path: 'customer', element: <CustomerReportPage /> },
          { path: 'supplier', element: <SupplierReportPage /> },
        ],
      },
      { path: '*', element: <Page404 /> },
    ],
  },
  {
    path: 'suppliers',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <Outlet />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <SupplierListPage /> },
      { path: 'add', element: <AddSupplierPage /> },
      { path: 'edit/:id', element: <AddSupplierPage /> },
    ],
  },
  {
    path: 'orders',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <Outlet />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <OrderManagePage /> },
      { path: 'create', element: <CreateOrderPage /> },
      { path: 'manage', element: <OrderManagePage /> },
      { path: 'quotations', element: <QuotationsPage /> },
      { path: 'returns', element: <ReturnsPage /> },
      { path: 'edit/:id', element: <EditOrderPage /> },
    ],
  },
  {
    path: 'purchase',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <Outlet />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <ManagePurchasePage /> },
      { path: 'manage', element: <ManagePurchasePage /> },
      { path: 'create', element: <CreatePurchasePage /> },
      { path: 'edit/:id', element: <CreatePurchasePage /> },
    ],
  },
  {
    path: 'administration/users',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <UserManagementPage />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: 'administration/roles',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <RoleManagementPage />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: 'administration/company-master',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <CompanyMasterPage />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: 'administration/license',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <LicenseManagementPage />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: 'accounting',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <AccountingPage />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: '/administration/store-launcher',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <StoreLauncherView />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute >
    ),
  },
  {
    path: 'administration/general-master',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <GeneralMasterPage />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: 'administration/general-master/add',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <GeneralMasterFormPage />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: 'administration/general-detail',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <GeneralDetailPage />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: 'administration/general-detail/add',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <GeneralDetailFormPage />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: 'administration/general-detail/edit/:id',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <GeneralDetailFormPage />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: 'administration/general-master/edit/:id',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <GeneralMasterFormPage />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: 'dashboard/store/categories',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <StoreCategoriesPage />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: 'store/categories',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <StoreCategoriesPage />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
  },
  {
    path: 'profile',
    element: (
      <ProtectedRoute>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <ProfilePage />
          </Suspense>
        </DashboardLayout>
      </ProtectedRoute>
    ),
  },

  {
    path: 'sign-in',
    element: (
      <PublicRoute>
        <AuthLayout>
          <SignInPage />
        </AuthLayout>
      </PublicRoute>
    ),
  },
  {
    path: 'sign-up',
    element: (
      <PublicRoute>
        <AuthLayout>
          <SignUpPage />
        </AuthLayout>
      </PublicRoute>
    ),
  },
  {
    path: 'forgot-password',
    element: (
      <PublicRoute>
        <AuthLayout>
          <ForgotPasswordPage />
        </AuthLayout>
      </PublicRoute>
    ),
  },
  {
    path: '404',
    element: (
      <Suspense fallback={renderFallback()}>
        <Page404 />
      </Suspense>
    ),
  },
  {
    path: '*',
    element: (
      <Suspense fallback={renderFallback()}>
        <Page404 />
      </Suspense>
    ),
  },
];
