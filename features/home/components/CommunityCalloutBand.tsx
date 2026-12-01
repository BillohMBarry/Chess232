import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/layout/PageContainer";

export function CommunityCalloutBand() {
  return (
    <section className="bg-primary text-on-primary py-10 md:py-14">
      <PageContainer className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-8 items-center">
        <div className="md:col-span-8 flex flex-col gap-3">
          <h2 className="font-headline type-headline-lg-mobile md:type-headline-lg text-on-primary">
            Chess is better together.
          </h2>
          <p className="font-body type-body-md md:type-body-lg text-on-primary/85 max-w-prose">
            Register with your Chess.com username, verify account ownership in
            under a minute, and join Sierra Leone&apos;s unified Rapid, Blitz,
            and Bullet rankings.
          </p>
        </div>

        <div className="md:col-span-4 flex md:justify-end">
          <Button
            asChild
            className="w-full md:w-auto h-11 px-6 rounded-[6px] bg-accent text-on-accent hover:bg-accent/90 font-label type-label-lg"
          >
            <Link href="/join">Become a Member</Link>
          </Button>
        </div>
      </PageContainer>
    </section>
  );
}
