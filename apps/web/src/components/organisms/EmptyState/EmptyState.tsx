import { Icon } from '@/components/atoms/Icon';
import type { EmptyStateProps } from './EmptyState.types';

export const EmptyState = ({ icon, title, description, action }: EmptyStateProps) => (
  <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
    <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
      <Icon icon={icon} size={32} className="text-muted-foreground" />
    </div>
    <h3 className="mb-2 text-lg font-semibold text-foreground">{title}</h3>
    <p className="mb-6 max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>
    {action}
  </div>
);
