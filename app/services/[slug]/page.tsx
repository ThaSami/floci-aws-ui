import { notFound } from "next/navigation";
import { COMING_SOON_SERVICES, getService } from "@/lib/services";
import { ComingSoonService } from "@/components/common/coming-soon-service";

export function generateStaticParams() {
  return COMING_SOON_SERVICES.map((s) => ({ slug: s.slug }));
}

export const dynamicParams = false;

export default async function ServicePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service || service.active) notFound();
  return <ComingSoonService service={service} />;
}
