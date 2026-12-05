'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { ThemeProvider as NextThemesProvider } from 'next-themes';

// Public, branded pages stay light whatever the visitor picked in the dashboard:
// landing, sign-in/trial auth, public survey forms, shared reports, payments.
const ALWAYS_LIGHT_PREFIXES = ['/login', '/auth', '/forms', '/reports/public', '/payments'];

const isAlwaysLight = (path: string) =>
  path === '/' ||
  ALWAYS_LIGHT_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));

/**
 * Light is the default so existing users see the dashboard they know;
 * dark and "match my device" are opt-in from the theme menu.
 */
export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  const pathname = usePathname() ?? '/';

  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
      storageKey="melon-theme"
      forcedTheme={isAlwaysLight(pathname) ? 'light' : undefined}
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}
