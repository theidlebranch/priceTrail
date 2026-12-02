import { connection } from "next/server";
import { Suspense } from "react";
import { toLandingPriceView } from "@/app/landing/landing-price-view";
import { FinalCtaSection } from "@/components/landing-page/final-cta-section";
import { HeroSection } from "@/components/landing-page/hero-section";
import { HonestSection } from "@/components/landing-page/honest-section";
import { HowItWorksSection } from "@/components/landing-page/how-it-works-section";
import { ProblemStrip } from "@/components/landing-page/problem-strip";
import { ReceiptsSection } from "@/components/landing-page/receipts-section";
import { ReviewSection } from "@/components/landing-page/review-section";
import { createDb } from "@/server/db/client";
import { findLandingPrice } from "@/server/db/repositories/landing-price";
import { parseDatabaseEnv } from "@/server/env";

export default function HomePage() {
  return (
    <Suspense fallback={<LandingFallback />}>
      <LandingLoader />
    </Suspense>
  );
}

function LandingFallback() {
  return (
    <>
      <HeroSection
        view={{
          kind: "empty",
          emptyText: "No prices are published yet.",
        }}
      />
      <ProblemStrip />
      <ReceiptsSection
        view={{
          kind: "empty",
          emptyText: "No prices are published yet.",
        }}
      />
      <HowItWorksSection />
      <ReviewSection />
      <HonestSection />
      <FinalCtaSection />
    </>
  );
}

async function LandingLoader() {
  await connection();
  const { databaseUrl } = parseDatabaseEnv(process.env);
  const { db, close } = createDb(databaseUrl);

  try {
    const read = await findLandingPrice(db);
    const asOf = new Date();
    const view = toLandingPriceView(read, asOf);

    return (
      <>
        <HeroSection view={view} />
        <ProblemStrip />
        <ReceiptsSection view={view} />
        <HowItWorksSection />
        <ReviewSection />
        <HonestSection />
        <FinalCtaSection />
      </>
    );
  } finally {
    await close();
  }
}