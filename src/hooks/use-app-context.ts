/*
 * Project: Umbrella-POS 
 * Company: Umbrella Intelligence Private Limited
 * Copyright (c) 2026 Umbrella Intelligence Private Limited
 * All Rights Reserved.
 */
import type { AuthUser, AuthContextValue, StorageVariables } from 'src/auth/auth-context';

import { useApp, useAuth, useAppContext } from 'src/auth/auth-context';

export { useApp, useAuth, useAppContext };
export type { AuthUser, AuthContextValue, StorageVariables };
export default useAppContext;
