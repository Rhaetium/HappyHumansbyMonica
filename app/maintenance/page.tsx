import type { Metadata } from 'next';
import MaintenanceNotice from '@/components/MaintenanceNotice';
import { getPageContent } from '@/lib/cms-content-server';
import { SITE_DEFAULTS } from '@/lib/cms-defaults/site';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getPageContent('site', SITE_DEFAULTS)).maintenance_title };
}

export default function MaintenancePage() {
  return <MaintenanceNotice />;
}
