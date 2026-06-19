import {
  extend,
  BlockStack,
  Button,
  Checkbox,
  Heading,
  Image,
  Layout,
  TextBlock,
  TextContainer,
  CalloutBanner,
  View,
} from "@shopify/post-purchase-ui-extensions";

// process.env is not substituted at build time for this extension type —
// hardcode the current local dev tunnel URL here, update if it changes.
const APP_URL = "https://combining-descending-match-revolutionary.trycloudflare.com";

extend("Checkout::PostPurchase::ShouldRender", async ({ inputData, storage }) => {
  try {
    const lineItems = (inputData.initialPurchase?.lineItems ?? []).map((li) => ({
      productId: li.product?.id,
      variantId: li.variant?.id,
    }));

    const response = await fetch(`${APP_URL}/api/post-purchase/offer`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${inputData.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        referenceId: inputData.initialPurchase.referenceId,
        lineItems,
      }),
    }).then((r) => r.json());

    const offer = response.offers?.[0];
    if (!offer) {
      return { render: false };
    }

    await storage.update({
      offer,
      referenceId: inputData.initialPurchase.referenceId,
    });

    return { render: true };
  } catch (e) {
    return { render: false };
  }
});

extend(
  "Checkout::PostPurchase::Render",
  (root, { inputData, storage, applyChangeset, done }) => {
    const { offer, referenceId } = storage.initialData;
    const discountPct = offer.discountPct ?? 0;

    function priceFor(variant) {
      const original = parseFloat(variant.price ?? "0");
      const discounted = discountPct > 0 ? original * (1 - discountPct / 100) : original;
      return { original, discounted };
    }

    // Each product can be paid for or declined independently. Within a product,
    // the buyer can check any number of its variants (e.g. multiple sizes/colors).
    const products = offer.products.map((p) => ({
      ...p,
      selected: new Set([String(p.variants[0].variantId)]), // first variant pre-checked
      status: "pending", // pending | paying | paid | declined
    }));

    let currentTree = null;

    function allDecided() {
      return products.every((p) => p.status !== "pending" && p.status !== "paying");
    }

    function selectedVariants(product) {
      return product.variants.filter((v) => product.selected.has(String(v.variantId)));
    }

    function buildChanges(product) {
      return selectedVariants(product).map((v) => ({
        type: "add_variant",
        variantID: v.variantId,
        quantity: 1,
        ...(discountPct > 0
          ? { discount: { value: discountPct, valueType: "percentage", title: `${discountPct}% off` } }
          : {}),
      }));
    }

    async function payFor(product) {
      const changes = buildChanges(product);
      if (!changes.length) return;

      product.status = "paying";
      renderAll();
      try {
        const token = await fetch(`${APP_URL}/api/post-purchase/sign-changeset`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${inputData.token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ referenceId, changes }),
        })
          .then((r) => r.json())
          .then((r) => r.token);

        await applyChangeset(token);
        product.status = "paid";
      } catch (e) {
        product.status = "pending";
      }
      renderAll();
      maybeFinish();
    }

    function decline(product) {
      product.status = "declined";
      renderAll();
      maybeFinish();
    }

    function maybeFinish() {
      if (allDecided()) {
        setTimeout(() => done(), 1000);
      }
    }

    function buildProductRow(p) {
      const chosen = selectedVariants(p);
      const totalOriginal = chosen.reduce((sum, v) => sum + priceFor(v).original, 0);
      const totalDiscounted = chosen.reduce((sum, v) => sum + priceFor(v).discounted, 0);
      const hasDsct = totalDiscounted !== totalOriginal;

      const variantCheckboxes =
        p.variants.length > 1
          ? p.variants.map((v) => {
              const { original, discounted } = priceFor(v);
              const priceLabel =
                discounted !== original
                  ? `${v.title} — $${discounted.toFixed(2)} (was $${original.toFixed(2)})`
                  : `${v.title} — $${original.toFixed(2)}`;
              return root.createComponent(
                Checkbox,
                {
                  checked: p.selected.has(String(v.variantId)),
                  disabled: p.status !== "pending",
                  onChange: (checked) => {
                    if (checked) p.selected.add(String(v.variantId));
                    else p.selected.delete(String(v.variantId));
                    renderAll();
                  },
                },
                priceLabel,
              );
            })
          : null;

      const singlePriceText = !variantCheckboxes
        ? hasDsct
          ? `$${totalDiscounted.toFixed(2)} (was $${totalOriginal.toFixed(2)})`
          : `$${totalOriginal.toFixed(2)}`
        : null;

      let actionNode;
      if (p.status === "paid") {
        actionNode = root.createComponent(
          TextBlock,
          { emphasized: true, appearance: "success" },
          "Added to your order!",
        );
      } else if (p.status === "declined") {
        actionNode = root.createComponent(TextBlock, { subdued: true }, "Declined");
      } else {
        actionNode = root.createComponent(BlockStack, { spacing: "tight" }, [
          root.createComponent(
            Button,
            {
              submit: true,
              loading: p.status === "paying",
              disabled: p.status === "paying" || chosen.length === 0,
              onPress: () => payFor(p),
            },
            chosen.length
              ? `Pay now — $${totalDiscounted.toFixed(2)}`
              : "Select an option above",
          ),
          root.createComponent(
            Button,
            { disabled: p.status === "paying", onPress: () => decline(p) },
            "Decline",
          ),
        ]);
      }

      const detailChildren = [
        root.createComponent(TextContainer, {}, [
          root.createComponent(Heading, {}, p.title),
          singlePriceText ? root.createComponent(TextBlock, {}, singlePriceText) : null,
        ].filter(Boolean)),
      ];
      if (variantCheckboxes) {
        detailChildren.push(root.createComponent(BlockStack, { spacing: "tight" }, variantCheckboxes));
      }
      detailChildren.push(actionNode);

      return root.createComponent(
        Layout,
        {
          maxInlineSize: 0.95,
          media: [
            { viewportSize: "small", sizes: [1, 30, 1] },
            { viewportSize: "medium", sizes: [120, 30, 0.5] },
            { viewportSize: "large", sizes: [160, 30, 0.33] },
          ],
        },
        [
          root.createComponent(View, {}, [root.createComponent(Image, { source: p.imageURL })]),
          root.createComponent(View),
          root.createComponent(BlockStack, { spacing: "tight" }, detailChildren),
        ],
      );
    }

    function renderAll() {
      const tree = root.createComponent(BlockStack, { spacing: "loose" }, [
        root.createComponent(
          CalloutBanner,
          { title: "Wait — a special offer just for you!" },
          offer.productDescription?.[0] ||
            "Add any of these to your order now — no need to re-enter payment info.",
        ),
        root.createComponent(
          BlockStack,
          { spacing: "loose" },
          products.map(buildProductRow),
        ),
      ]);

      if (currentTree) {
        root.removeChild(currentTree);
      }
      root.appendChild(tree);
      currentTree = tree;
    }

    renderAll();
    root.mount();
  },
);
