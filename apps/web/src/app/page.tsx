'use client';

import Link from 'next/link';
import { HardDrive, Lock, MonitorPlay, Video } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Card, CardBody } from '@/components/molecules/Card';
import { PageLayout } from '@/components/templates/PageLayout';

const features = [
  {
    icon: MonitorPlay,
    title: 'Capture anything',
    description: 'Record your screen, a browser tab, or a specific window with one click.',
  },
  {
    icon: HardDrive,
    title: 'Stays on your device',
    description: 'Recordings are saved locally in your browser. No cloud uploads, no accounts.',
  },
  {
    icon: Lock,
    title: 'Private by design',
    description: 'Your sessions never leave your machine. Full control over your data.',
  },
] as const;

export default function LandingPage() {
  return (
    <PageLayout>
      <section className="py-12 text-center sm:py-20">
        <Badge variant="accent" className="mb-6">
          Local-first recording
        </Badge>
        <h1 className="text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
          Record browser sessions,{' '}
          <span className="text-accent">keep them local</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
          Padivu captures screen recordings directly in your browser and stores them on your
          device. Perfect for tutorials, demos, and personal reference.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/recordings" className="gap-2">
              <Video size={20} aria-hidden />
              View recordings
            </Link>
          </Button>
          <Button asChild variant="secondary" size="lg">
            <Link href="/recordings/import" className="gap-2">
              Import a recording
            </Link>
          </Button>
          <Button asChild variant="ghost" size="lg">
            <Link href="/settings">Settings</Link>
          </Button>
        </div>
      </section>

      <section className="pb-16">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: FeatureIcon, title, description }) => (
            <Card key={title} className="transition-transform duration-200 hover:-translate-y-0.5">
              <CardBody>
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
                  <FeatureIcon size={20} className="text-accent" aria-hidden />
                </div>
                <h3 className="mb-2 font-semibold text-foreground">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
              </CardBody>
            </Card>
          ))}
        </div>
      </section>
    </PageLayout>
  );
}
