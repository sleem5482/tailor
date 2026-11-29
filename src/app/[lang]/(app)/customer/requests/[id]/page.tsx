import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { RequestDetail } from "@/components/views/customer/request-detail";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("Request", "الطلب");

export default function Page({ params }: PageProps<"/[lang]/customer/requests/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>{params.then(({ id }) => <RequestDetail key={id} id={id} />)}</Suspense>
  );
}
