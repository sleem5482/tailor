import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { OfferDetail } from "@/components/views/tailor/offer-detail";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("Offer", "العرض");

export default function Page({ params }: PageProps<"/[lang]/tailor/offers/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>{params.then(({ id }) => <OfferDetail key={id} id={id} />)}</Suspense>
  );
}
