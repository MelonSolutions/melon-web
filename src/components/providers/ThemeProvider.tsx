'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { ThemeProvider as NextThemesProvider } from 'next-themes';

// Public pages people outside the organization see stay light whatever this
// browser picked: landing, public survey forms, shared reports, payments.
// Sign-in and account pages (/login, /auth/*) follow the chosen theme.
const ALWAYS_LIGHT_PREFIXES = ['/forms', '/reports/public', '/payments'];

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
