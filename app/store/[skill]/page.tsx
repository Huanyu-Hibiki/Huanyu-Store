import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SkillDetail } from "../../../components/skill-detail";
import { getStorefrontProduct } from "../../../lib/storefront-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ skill: string }>;
}): Promise<Metadata> {
  const { skill } = await params;
  const product = await getStorefrontProduct(skill);
  if (!product) return {};
  return {
    title: product.title,
    description: product.summary,
  };
}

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
