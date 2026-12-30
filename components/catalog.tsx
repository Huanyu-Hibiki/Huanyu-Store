"use client";
import Link from "next/link";
import { useState } from "react";
import { categoriesFor, filterSkills } from "../lib/catalog.mjs";
import { copyFor, useLocale } from "../lib/i18n";
import type { StorefrontProduct } from "../lib/storefront-data";

export function Catalog({ products }: { products: StorefrontProduct[] }) {
  const { locale } = useLocale();
  const c = copyFor(locale);
  const t = c.catalog;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("全部");
  const categories = categoriesFor(products);
  const filtered = filterSkills(products, query, category);

  return (
    <section className="catalog-section" id="skills" aria-labelledby="catalog-title">
      <div className="catalog-head">
        <h2 id="catalog-title">{t.heading}</h2>
        <span className="catalog-legend">
          <span className="meta-jade">{t.legendOss}</span>
          <span className="meta-vermilion">{t.legendPro}</span>
        </span>
      </div>

      <div className="store-toolbar">
        <div className="store-categories" role="group" aria-label={t.heading}>
          {categories.map((option) => (
            <button
              key={option}
              type="button"
              className="pill"
              aria-pressed={category === option}
              onClick={() => setCategory(option)}
            >
              {option === "全部" ? t.all : (c.categories[option] ?? option)}
            </button>
          ))}
        </div>
        <div className="store-search">
          <input
            aria-label={t.searchAria}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            autoComplete="off"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="store-empty">
          <p style={{ margin: "0 0 12px" }}>{products.length === 0 ? t.emptyStore : t.emptyFilter}</p>
          {products.length > 0 && (
            <button
              type="button"
              className="btn btn-subtle"
              onClick={() => {
                setQuery("");
                setCategory("全部");
              }}
            >
              {t.clearFilter}
            </button>
          )}
        </div>
      ) : (
        <div className="hub-grid">
          {filtered.map((product) => {
            const badgeColor =
              product.editionMode === "oss" ? "var(--accent-jade)" : "var(--accent-vermilion)";
            const badgeText =
              product.editionMode === "dual"
                ? t.modeDual
                : product.editionMode === "pro"
                  ? t.modePro
                  : t.modeOss(product.license);
            const destLabel = product.repoSlug
              ? `github.com/${product.repoSlug}`
              : product.paidSkill ?? product.id;
            const localDisplayName =
              locale === "en" ? (product.displayNameEn ?? product.displayName) : product.displayName;
            const summaryText = locale === "en" && product.summaryEn ? product.summaryEn : product.summary;

            return (
              <div className="hub-item store-product" key={product.id}>
                <Link href={product.page} className={`hub-card mode-${product.editionMode}`}>
                  <div className="hub-card-meta">
                    <span className="meta-pair" style={{ color: "var(--ink-muted)" }}>
                      <span>{c.categories[product.category] ?? product.category}</span>
                      {product.latestVersion ? <span>v{product.latestVersion}</span> : null}
                    </span>
                    <span style={{ color: badgeColor, fontWeight: 500 }}>{badgeText}</span>
                  </div>
                  <h3>
                    {localDisplayName ? (
                      <>
                        <span className="title-zh">{localDisplayName}</span>
                        <span className="title-dot" aria-hidden="true">
                          {" "}
                          ·{" "}
                        </span>
                        <span className="title-slug">{product.name}</span>
                      </>
                    ) : (
                      product.name
                    )}
                  </h3>
                  <p>{summaryText}</p>
                  <div className="hub-card-foot">
                    <span>{destLabel}</span>
                    <span style={{ color: "var(--accent-vermilion)", fontWeight: 500 }}>{t.action} ↗</span>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
