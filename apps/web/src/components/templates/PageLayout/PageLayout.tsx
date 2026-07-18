'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Monitor, Moon, Settings, Sun, Video } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { cn } from '@/lib/cn';
import { useTheme } from '@/contexts/ThemeContext';
import type { PageLayoutProps } from './PageLayout.types';

const navLinks = [
  { href: '/recordings', label: 'Recordings', icon: Video },
  { href: '/settings', label: 'Settings', icon: Settings },
] as const;

const themeIcons = { light: Sun, dark: Moon, system: Monitor } as const;

export const PageLayout = ({ children }: PageLayoutProps) => {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();

  const cycleTheme = () => {
    const order = ['light', 'dark', 'system'] as const;
    const currentIndex = order.indexOf(theme);
    const nextTheme = order[(currentIndex + 1) % order.length];
    if (nextTheme) setTheme(nextTheme);
  };

  const ThemeIcon = themeIcons[theme];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Video size={16} aria-hidden />
              </span>
              Padivu
            </Link>
            <nav className="hidden items-center gap-1 sm:flex" aria-label="Main navigation">
              {navLinks.map(({ href, label, icon: NavIcon }) => {
                const isActive = pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-muted text-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <NavIcon size={16} aria-hidden />
                    {label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={cycleTheme}
            aria-label={`Current theme: ${theme}. Click to change.`}
            leftIcon={<ThemeIcon size={18} aria-hidden />}
          >
            <span className="hidden sm:inline capitalize">{theme}</span>
          </Button>
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</div>
      </main>

      <footer className="border-t border-border py-6">
        <div className="mx-auto max-w-6xl px-4 text-center text-xs text-muted-foreground sm:px-6">
          Padivu — local session recordings, stored on your device.
        </div>
      </footer>
    </div>
  );
};
