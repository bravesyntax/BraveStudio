import { VaaniStudioClient } from '@/components/VaaniStudioClient';
import type { StudioStep } from '@/components/HeaderBar';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ autostart?: string; step?: string }>;
}) {
  const params = await searchParams;
  const autostart = params?.autostart === '1';
  const parsedStep = Number(params?.step);
  const initialStep: StudioStep =
    parsedStep === 1 || parsedStep === 2 || parsedStep === 3 || parsedStep === 4
      ? parsedStep
      : 1;

  return (
    <VaaniStudioClient
      initialViewMode={autostart ? 'studio' : 'home'}
      initialStep={initialStep}
    />
  );
}
