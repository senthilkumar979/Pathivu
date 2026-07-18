'use client';

import { PageHeader } from '@/components/organisms/PageHeader';
import { PageLayout } from '@/components/templates/PageLayout';
import { SettingsForm } from './SettingsForm';

export default function SettingsPage() {
  return (
    <PageLayout>
      <PageHeader title="Settings" subtitle="Configure recording preferences" />
      <SettingsForm />
    </PageLayout>
  );
}
