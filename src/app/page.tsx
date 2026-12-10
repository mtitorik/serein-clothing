import { HomepageClient } from "@/components/storefront/HomepageClient";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";

export default function HomePage() {
  return (
    <StorefrontShell>
      <HomepageClient />
    </StorefrontShell>
  );
}
