import '@shopify/ui-extensions/preact';
import { render } from "preact";

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  // Read signal in render — Preact re-renders automatically when it updates
  const metafields = shopify.appMetafields?.value ?? [];

  console.log("[upsellify-pp] render, metafields count:", metafields.length);

  const ppMeta = metafields.find(
    (m) =>
      m.target?.type === "shop" &&
      m.metafield?.namespace === "upsellify" &&
      m.metafield?.key === "current_pp_offer",
  );

  if (!ppMeta) {
    console.log("[upsellify-pp] no shop metafield, all targets:", metafields.map(m => m.target?.type + "/" + m.metafield?.key).join(", "));
    return null;
  }

  let data;
  try {
    data = JSON.parse(ppMeta.metafield.value);
  } catch {
    return null;
  }

  const { offerTitle, offerImage, offerVariantId, offerPriceCents, discountPct, discountType, storefrontUrl } = data;
  if (!offerVariantId) return null;

  const hasDsct = discountType === "PERCENTAGE" && discountPct > 0;
  const finalCents = hasDsct
    ? Math.round(offerPriceCents * (1 - discountPct / 100))
    : offerPriceCents;

  const base = (
    storefrontUrl ??
    shopify.shop?.storefrontUrl ??
    shopify.shop?.value?.storefrontUrl ??
    ""
  ).replace(/\/$/, "");

  const cartUrl = `${base}/cart/${offerVariantId}:1`;

  const fmt = (cents) =>
    new Intl.NumberFormat("en", { style: "currency", currency: "USD" }).format(cents / 100);

  const btnLabel = hasDsct
    ? `Get ${discountPct}% off — Pay ${fmt(finalCents)}`
    : `Add to a new order — ${fmt(offerPriceCents)}`;

  return (
    <s-banner heading="Wait — a special offer just for you!" tone="info">
      <s-stack gap="base">
        <s-inline gap="base" blockAlignment="center">
          {offerImage ? (
            <img
              src={offerImage}
              alt={offerTitle}
              width="72"
              height="72"
              style="object-fit:cover;border-radius:8px;flex-shrink:0"
            />
          ) : null}
          <s-stack gap="tight">
            <s-text emphasis="bold">{offerTitle}</s-text>
            {hasDsct ? (
              <s-text subdued>
                <span style="text-decoration:line-through">{fmt(offerPriceCents)}</span>
                {" → "}
                <strong>{fmt(finalCents)}</strong>
                {` (${discountPct}% off)`}
              </s-text>
            ) : (
              <s-text emphasis="bold">{fmt(offerPriceCents)}</s-text>
            )}
            <s-text subdued size="small">
              One-time offer — completes in a new checkout
            </s-text>
          </s-stack>
        </s-inline>

        <s-button
          variant="primary"
          onClick={() => { window.location.href = cartUrl; }}
        >
          {btnLabel}
        </s-button>
      </s-stack>
    </s-banner>
  );
}
