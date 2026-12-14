# Project Structure Guide

This document provides an overview of the folder structure and the purpose of each directory in the **Invoicemanager.UI** project.

## Core Directories

### `src/routes`
- **Routing Logic**: Contains the main routing configuration for the application.
- **Key File**: `sections.tsx` - Defines all application paths and maps them to their respective page components.

### `src/pages`
- **Page Entry Points**: Contains the top-level components for each route.
- **Role**: These files are typically thin wrappers that import "Views" from the `sections` directory and wrap them with SEO-friendly elements like `Helmet`.

### `src/sections`
- **Modular UI Blocks**: This is where the core logic and UI of the application reside, organized by feature/module.
- **Structure**: Each folder (e.g., `overview`, `order`, `customer`) typically contains a `view/` subdirectory which holds the main content of the page.
- **Example**: `src/sections/overview/view/overview-analytics-view.tsx` contains the actual dashboard content.

### `src/layouts`
- **Layout Templates**: Contains common layouts used across different parts of the app (e.g., `dashboard`, `auth`, `core`).
- **Navigation Config**: Also houses the sidebar/navigation structure in files like `nav-config-dashboard.tsx`.

### `src/components`
- **Shared Components**: Reusable UI elements that are used across multiple sections (e.g., `Iconify`, `Scrollbar`, `Label`, `SvgColor`).

### `src/theme`
- **Design System**: Contains all MUI theme customizations, including color palettes, typography, shadows, and component-specific style overrides.

### `src/auth`
- **Authentication**: Logic for handling user login, logout, and session management (e.g., AuthContext, custom hooks).

### `src/utils`
- **Helpers**: Global utility and helper functions used throughout the application (e.g., formatting dates, numbers, etc.).

### `src/_mock`
- **Mock Data**: Contains fake data used for development and demonstrating UI features before the backend integration is complete.

---

## Important Files in Root

- `index.html`: The main HTML entry point.
- `package.json`: Project dependencies and scripts.
- `vite.config.ts`: Configuration for the Vite build tool.
- `.env`: Environment variables (e.g., API Base URL).
