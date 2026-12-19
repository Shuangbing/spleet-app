"use client";

import { CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { StatePanel } from "@/components/ui/feedback";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations("Common");
  return (
    <main id="main" className="shell py-12">
      <StatePanel icon={<CircleAlert className="size-5" />} title={t("pageError")} description={t("unexpected")}
        actions={<>
          <Button onClick={reset}>{t("retry")}</Button>
          <Button asChild variant="outline"><Link href="/">{t("home")}</Link></Button>
        </>}
      />
    </main>
  );
}
