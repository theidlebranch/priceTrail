import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { toAccountListEntries } from "@/app/review/account-list";
import { requireAllowedReviewer } from "@/app/review/require-reviewer";
import { AccountList } from "@/components/account-list";
import { AccountsPageSkeleton } from "@/components/page-skeletons";
import { getAppDb } from "@/server/db/app-db";
import { listAccounts } from "@/server/db/repositories/accounts";

export const metadata: Metadata = {
  title: "Accounts · PriceTrail",
};

export default function ReviewAccountsPage() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-10">
      <Suspense fallback={<AccountsPageSkeleton />}>
        <AccountListLoader />
      </Suspense>
    </section>
  );
}

async function AccountListLoader() {
  await connection();
  await requireAllowedReviewer();
  const db = getAppDb();

  const rows = await listAccounts(db);
  return <AccountList entries={toAccountListEntries(rows)} />;
}
