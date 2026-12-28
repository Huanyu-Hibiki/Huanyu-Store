import { notFound } from "next/navigation";
import { SkillDetail } from "../../../components/skill-detail";
import { getStorefrontProduct } from "../../../lib/storefront-data";

export const dynamic = "force-dynamic";

export default async function StoreSkillPage({
  params,
}: {
  params: Promise<{ skill: string }>;
}) {
  const { skill } = await params;
  const product = await getStorefrontProduct(skill);
  if (!product) notFound();
  return <SkillDetail product={product} />;
}
