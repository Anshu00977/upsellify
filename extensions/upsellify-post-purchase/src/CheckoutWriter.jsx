import '@shopify/ui-extensions/preact';
import { render } from "preact";
import { useEffect } from "preact/hooks";

export default async () => {
  render(<CheckoutWriter />, document.body);
};

// Invisible extension — runs during checkout, reads the pp_offer product metafield
// and copies it to a cart metafield. Shopify converts cart metafields → order
// metafields at checkout completion, making the data available on the thank-you page.
function CheckoutWriter() {
  useEffect(() => {
    writeCartMetafield();
  }, []);

  async function writeCartMetafield() {
    try {
      const metafields = shopify.appMetafields?.value ?? [];
      console.log("[upsellify-pp-writer] metafields count:", metafields.length);

      const ppMeta = metafields.find(
        (m) =>
          m.target?.type === "product" &&
          m.metafield?.namespace === "upsellify" &&
          m.metafield?.key === "pp_offer",
      );

      if (!ppMeta) {
        console.log("[upsellify-pp-writer] no pp_offer metafield on cart products");
        return;
      }

      let offerData;
      try {
        offerData = JSON.parse(ppMeta.metafield.value);
      } catch {
        return;
      }

      const { offerVariantId, offerPriceCents, offerTitle, offerImage, discountPct, discountType } = offerData;
      if (!offerVariantId) {
        console.log("[upsellify-pp-writer] no variantId in payload — re-save the campaign");
        return;
      }

      const storefrontUrl = (
        shopify.shop?.storefrontUrl ??
        shopify.shop?.value?.storefrontUrl ??
        ""
      ).replace(/\/$/, "");

      // Write to cart metafield — Shopify persists this as an order metafield
      await shopify.applyMetafieldChange({
        type: "updateCartMetafield",
        metafield: {
          namespace: "upsellify",
          key: "pp_offer_data",
          value: JSON.stringify({
            offerTitle,
            offerImage,
            variantId: offerVariantId,
            priceCents: offerPriceCents,
            discountPct,
            discountType,
            storefrontUrl,
          }),
          type: "json",
        },
      });

      console.log("[upsellify-pp-writer] cart metafield written for variant:", offerVariantId);
    } catch (e) {
      console.error("[upsellify-pp-writer]", e);
    }
  }

  return null; // No visible UI during checkout
}
