import { notFound } from "next/navigation";

import { requireAdminOwner } from "@/lib/admin/access";
import { loadPublicationDetails } from "@/lib/admin/publish/status/publication-details";

import { PublicationDetailsView } from "./publication-details-view";

export default async function PublicationDetails({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  await requireAdminOwner();
  const { number } = await params;
  const details = await loadPublicationDetails(number);
  if (!details) notFound();

  return <PublicationDetailsView details={details} />;
}
