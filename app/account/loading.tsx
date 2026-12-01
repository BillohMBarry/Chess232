import { PageContainer } from "@/components/layout/PageContainer";
import { Skeleton } from "@/components/ui/skeleton";

export default function AccountLoading() {
  return (
    <main className="flex-1 py-8 md:py-12">
      <PageContainer className="max-w-3xl flex flex-col gap-6">
        <div className="pb-6 border-b border-outline-variant">
          <h1 className="font-headline type-headline-lg-mobile md:type-headline-lg text-on-surface mb-1">
            My Account
          </h1>
          <p className="font-body type-body-md text-on-surface-variant">
            Manage your Chess232 display details and Chess.com synchronization.
          </p>
        </div>

        <div className="flex flex-col gap-6">
          <Skeleton className="h-64 w-full rounded-[8px] bg-surface-container-high" />
          <Skeleton className="h-44 w-full rounded-[8px] bg-surface-container-high" />
        </div>
      </PageContainer>
    </main>
  );
}
