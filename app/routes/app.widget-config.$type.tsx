import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData, useSubmit, useParams } from "@remix-run/react";
import { useState } from "react";
import {
  Page, Card, BlockStack, Text, InlineStack, Button,
  Checkbox, Select, Box,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import db from "../db.server";

const WIDGET_NAMES: Record<string, string> = {
  FBT_LIST:       "Frequently bought together (List)",
  FBT_AMAZON:     "Frequently bought together (Amazon)",
  FBT_CLASSIC:    "Frequently bought together (Classic)",
  ADDON_LIST:     "Product add-ons (List)",
  ADDON_CAROUSEL: "Product add-ons (Carousel)",
  ADDON_GRID:     "Product add-ons (Grid)",
  FBT_ATC_POPUP:  "Frequently bought together (Popup)",
};

const SHORT_NAMES: Record<string, string> = {
  FBT_LIST:       "FBT List",
  FBT_AMAZON:     "FBT Amazon",
  FBT_CLASSIC:    "FBT Classic",
  ADDON_LIST:     "Addon List",
  ADDON_CAROUSEL: "Addon Carousel",
  ADDON_GRID:     "Addon Grid",
  FBT_ATC_POPUP:  "FBT Popup",
};

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = await db.shop.findUnique({ where: { shop: session.shop } });

  const allConfigs: Record<string, any> = (shop as any)?.widgetConfigs ?? {};
  const type = params.type ?? "";
  const config = allConfigs[type] ?? {};

  return {
    type,
    config: {
      useCSSSelectors: config.useCSSSelectors ?? false,
      actionAfterAdd:  config.actionAfterAdd  ?? "cart_drawer",
      imageResolution: config.imageResolution ?? "standard",
      hideWidget:      config.hideWidget      ?? false,
    },
  };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const form = await request.formData();
  const incoming = JSON.parse(String(form.get("payload") || "{}"));
  const type = params.type ?? "";

  const shop = await db.shop.findUnique({ where: { shop: session.shop } });
  const existing: Record<string, any> = (shop as any)?.widgetConfigs ?? {};
  existing[type] = incoming;

  await (db.shop as any).update({
    where: { shop: session.shop },
    data: { widgetConfigs: existing },
  });

  return { ok: true };
};

export default function WidgetConfigPage() {
  const { type } = useParams();
  const { config } = useLoaderData<typeof loader>();
  const submit = useSubmit();

  const widgetName = WIDGET_NAMES[type ?? ""] ?? "Widget";
  const shortName  = SHORT_NAMES[type  ?? ""] ?? "Widget";

  const [useCSSSelectors, setUseCSSSelectors] = useState(config.useCSSSelectors);
  const [actionAfterAdd,  setActionAfterAdd]  = useState(config.actionAfterAdd);
  const [imageResolution, setImageResolution] = useState(config.imageResolution);
  const [hideWidget,      setHideWidget]      = useState(config.hideWidget);

  const handleSave = () => {
    const fd = new FormData();
    fd.append("payload", JSON.stringify({ useCSSSelectors, actionAfterAdd, imageResolution, hideWidget }));
    submit(fd, { method: "post" });
  };

  return (
    <Page
      title={widgetName}
      backAction={{ content: "Customize", url: "/app/customize" }}
      primaryAction={{ content: "Save", onAction: handleSave }}
    >
      <TitleBar title={widgetName} />
      <BlockStack gap="400">

        {/* Widget position */}
        <Card>
          <BlockStack gap="300">
            <Text as="h3" variant="headingSm">Widget position</Text>
            <div style={{ background: "#fff8f0", border: "1px solid #f5d0a9", borderRadius: 8, padding: "12px 14px" }}>
              <BlockStack gap="200">
                <InlineStack gap="200" blockAlign="center">
                  <span style={{ color: "#b45309", fontSize: 16 }}>ℹ</span>
                  <Text as="span" tone="caution">
                    "{shortName}" app block missing. Add it to your theme or position it using CSS selectors.
                  </Text>
                </InlineStack>
                <Box paddingInlineStart="600">
                  <Button
                    variant="plain"
                    icon={<span>↗</span>}
                    url={`https://admin.shopify.com/themes`}
                    target="_blank"
                  >
                    Add "{shortName}" block
                  </Button>
                </Box>
              </BlockStack>
            </div>
            <Text as="p" tone="subdued">
              Please ignore this if you have added the app block in a draft theme or custom product template.
            </Text>
            <Checkbox
              label="Use CSS selectors"
              helpText="Customize the position of the widget using CSS selectors."
              checked={useCSSSelectors}
              onChange={setUseCSSSelectors}
            />
          </BlockStack>
        </Card>

        {/* Widget appearance */}
        <Card>
          <BlockStack gap="300">
            <Text as="h3" variant="headingSm">Widget appearance</Text>
            <Text as="p" tone="subdued">
              Customize colors, sizes, and text to match your store's theme and branding.
            </Text>
            <div style={{ border: "1px solid #e3e3e3", borderRadius: 8, padding: "12px 16px" }}>
              <InlineStack align="space-between" blockAlign="center">
                <InlineStack gap="300" blockAlign="center">
                  <div style={{ width: 64, height: 52, background: "#f8f0e8", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>
                    🎨
                  </div>
                  <Text as="span" fontWeight="medium">{widgetName}</Text>
                </InlineStack>
                <InlineStack gap="200">
                  <Button variant="plain">Reset</Button>
                  <Button url="/app/widget-settings">⊕ Customize</Button>
                </InlineStack>
              </InlineStack>
            </div>
          </BlockStack>
        </Card>

        {/* Other settings */}
        <Card>
          <BlockStack gap="400">
            <Text as="h3" variant="headingSm">Other settings</Text>
            <Select
              label="Action after offer is added"
              options={[
                { label: "Open cart drawer",       value: "cart_drawer" },
                { label: "Navigate to cart page",  value: "cart_page"   },
                { label: "Stay on page",           value: "stay"        },
              ]}
              value={actionAfterAdd}
              onChange={setActionAfterAdd}
            />
            <Select
              label="Image resolution"
              options={[
                { label: "Standard resolution - (400 x 400)", value: "standard" },
                { label: "High resolution - (800 x 800)",     value: "high"     },
              ]}
              value={imageResolution}
              onChange={setImageResolution}
            />
            <Checkbox
              label="Hide the widget in online store"
              helpText="Offers from this widget will be hidden on the online store, but discounts remain active."
              checked={hideWidget}
              onChange={setHideWidget}
            />
            <div style={{ opacity: 0.5 }}>
              <Checkbox
                label="Show all valid campaigns. Upgrade to Pro plan"
                helpText="If enabled, all valid campaigns of this widget will be shown."
                checked={false}
                onChange={() => {}}
                disabled
              />
            </div>
          </BlockStack>
        </Card>

      </BlockStack>
    </Page>
  );
}

