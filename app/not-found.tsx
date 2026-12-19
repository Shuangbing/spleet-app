import { FileQuestion } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { StatePanel } from "@/components/ui/feedback";

export default function NotFound() {
  const t = useTranslations("Common");
  return (
    <main id="main" className="shell py-12">
      <StatePanel icon={<FileQuestion className="size-5" />} title={t("pageNotFound")} description={t("checkAddress")}
        actions={<Button asChild><Link href="/">{t("home")}</Link></Button>}
      />
    </main>
  );
}
