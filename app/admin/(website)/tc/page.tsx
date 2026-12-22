import { requireAdminPage } from "@/lib/guards";
import { TcManager } from "@/components/admin/website/tc/tc-manager";

export default async function AdminTcPage() {
  await requireAdminPage({
    permission: "cms.content.view",
    module: "tcVerification",
  });

  return <TcManager />;
}