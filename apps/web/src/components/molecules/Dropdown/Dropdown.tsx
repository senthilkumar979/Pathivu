'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { cn } from '@/lib/cn';
import type { DropdownProps } from './Dropdown.types';

export const Dropdown = ({ trigger, items, align = 'end', label = 'Open menu' }: DropdownProps) => (
  <DropdownMenu.Root>
    <DropdownMenu.Trigger asChild aria-label={label}>
      {trigger}
    </DropdownMenu.Trigger>
    <DropdownMenu.Portal>
      <DropdownMenu.Content
        align={align}
        sideOffset={6}
        className={cn(
          'z-50 min-w-[10rem] overflow-hidden rounded-xl border border-border bg-card p-1 shadow-lg animate-zoom-in',
        )}
      >
        {items.map((item) => (
          <DropdownMenu.Item
            key={item.label}
            disabled={item.disabled}
            onSelect={item.onSelect}
            className={cn(
              'flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none transition-colors',
              'focus:bg-muted data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
              item.destructive ? 'text-destructive focus:text-destructive' : 'text-foreground',
            )}
          >
            {item.icon}
            {item.label}
          </DropdownMenu.Item>
        ))}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>
);
