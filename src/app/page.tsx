import { HomepageClient } from "@/components/storefront/HomepageClient";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { listCategories, listPublicProducts } from "@/modules/catalog/catalog.service";
import { getPublicCmsBundle } from "@/modules/cms/cms.service";
import type { Category, CmsBundle, ProductListItem } from "@/types/api-contract";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [cmsRaw, categoriesRaw, productsRaw] = await Promise.all([
    getPublicCmsBundle().catch(() => null),
    listCategories(true).catch(() => []),
    listPublicProducts({ limit: 12, sort: "newest" }).catch(() => ({
      items: [],
    })),
  ]);

  const initialCms = cmsRaw
    ? (JSON.parse(JSON.stringify(cmsRaw)) as CmsBundle)
    : null;
  const initialCategories = JSON.parse(
    JSON.stringify(categoriesRaw)
  ) as Category[];
  const initialProducts = JSON.parse(
    JSON.stringify(productsRaw.items)
  ) as ProductListItem[];

  return (
    <StorefrontShell initialCms={initialCms}>
      <HomepageClient
        initialCategories={initialCategories}
        initialProducts={initialProducts}
      />
    </StorefrontShell>
  );
}
