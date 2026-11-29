import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { JobDetail } from "@/components/views/tailor/job-detail";
import { titled } from "@/lib/meta";

export const generateMetadata = titled("Job", "تفاصيل الشغل");

export default function Page({ params }: PageProps<"/[lang]/tailor/jobs/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>{params.then(({ id }) => <JobDetail key={id} id={id} />)}</Suspense>
  );
}
