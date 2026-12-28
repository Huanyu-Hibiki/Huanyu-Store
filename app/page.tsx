import { Storefront } from "../components/storefront";
import { getStorefrontCatalog } from "../lib/storefront-data";

export const dynamic = "force-dynamic";

export default async function Home() {
  const products = await getStorefrontCatalog();
  return <Storefront initialProducts={products} />;
}
