'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FolderOpen, Upload } from 'lucide-react';
import { cn } from '@/lib/cn';
import { PageLayout } from '@/components/templates/PageLayout';
import type { RecordingsLayoutProps } from './RecordingsLayout.types';

const recordingsNav = [
  { href: '/recordings', label: 'Library', icon: FolderOpen },
  { href: '/recordings/import', label: 'Import', icon: Upload },
] as const;

export const RecordingsLayout = ({ children }: RecordingsLayoutProps) => {
  const pathname = usePathname();

  return (
    <PageLayout>
      <nav
        className="mb-6 flex gap-1 border-b border-border pb-px"
        aria-label="Recordings navigation"
      >
        {recordingsNav.map(({ href, label, icon: NavIcon }) => {
          const isCurrent = pathname === href;

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors -mb-px',
                isCurrent
                  ? 'border-accent text-foreground'
                  : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
              )}
              aria-current={isCurrent ? 'page' : undefined}
            >
              <NavIcon size={16} aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
      {children}
    </PageLayout>
  );
};
