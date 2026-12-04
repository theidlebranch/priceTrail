import type { Metadata } from "next";
import { Suspense } from "react";
import { ReviewPlaceholder } from "@/app/review/review-placeholder";
import { PlaceholderPageSkeleton } from "@/components/page-skeletons";

export const metadata: Metadata = {
  title: "Price reports · PriceTrail",
};

export default function PriceReportsPage() {
  return (
    <Suspense
      fallback={
        <PlaceholderPageSkeleton
          title="Price reports"
          sentence="Price reports are claims that a published price is wrong."
        />
      }
    >
      <ReviewPlaceholder
        title="Price reports"
        sentence="Price reports are claims that a published price is wrong."
      />
    </Suspense>
  );
}
