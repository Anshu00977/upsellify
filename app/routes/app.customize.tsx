import type { LoaderFunctionArgs } from "@remix-run/node";
import { Page, Card, BlockStack, Text, InlineStack, Button, Box, Select, Badge } from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { useState } from "react";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  return null;
};

const SECTIONS = [
  {
    label: "Product page",
    widgets: [
      { key: "FBT_LIST",       title: "Frequently bought together (List)",    desc: "A pre-selected bundle in list format an alternative to single product purchase" },
      { key: "FBT_AMAZON",     title: "Frequently bought together (Amazon)",  desc: "A pre-selected bundle in Amazon style an alternative to single product purchase" },
      { key: "FBT_CLASSIC",    title: "Frequently bought together (Classic)", desc: "A pre-selected bundle in classic style an alternative to single product purchase" },
      { key: "ADDON_LIST",     title: "Product add-ons (List)",               desc: "Display add-ons in a list format along with the main product" },
      { key: "ADDON_CAROUSEL", title: "Product add-ons (Carousel)",           desc: "Display add-ons in a carousel format along with the main product" },
      { key: "ADDON_GRID",     title: "Product add-ons (Grid)",               desc: "Display add-ons in a grid format along with the main product" },
    ],
  },
  {
    label: "Popups",
    widgets: [
      { key: "FBT_ATC_POPUP", title: "Frequently bought together (Popup)", desc: "Shown as a popup when shoppers click Add to cart" },
    ],
  },
  {
    label: "Cart",
    widgets: [
      { key: "CART_UPSELL", title: "Cart drawer upsell", desc: "Show upsell product recommendations inside the cart drawer" },
    ],
  },
];

const POST_PURCHASE_WIDGETS = [
  {
    key: "POST_PURCHASE_UPSELL",
    title: "Post purchase upsell",
    desc: "Display up to 3 upsell products after order confirmation and payment.",
    shopifyPaymentsOnly: true,
    mockupType: "countdown" as const,
  },
  {
    key: "POST_PURCHASE_DOWNSELL",
    title: "Post purchase upsell / down-sell",
    desc: "Display upsell products one by one after order confirmation",
    shopifyPaymentsOnly: true,
    mockupType: "countdown" as const,
  },
  {
    key: "THANK_YOU_PAGE_UPSELL",
    title: "Thank you & order status page upsell",
    desc: "Upsells on Thank you / Order status page via checkout extensibility",
    shopifyPaymentsOnly: false,
    mockupType: "thankyou" as const,
  },
];

function CountdownMockup() {
  return (
    <div style={{ width: "100%", maxWidth: "190px" }}>
      <div style={{ display: "flex", gap: "6px", marginBottom: "10px", justifyContent: "center" }}>
        {["0", "4", "3", "8"].map((digit, i) => (
          <span key={i}>
            {i === 2 && <span style={{ fontSize: "14px", fontWeight: 700, color: "#71717a", margin: "0 2px" }}>:</span>}
            <span style={{
              display: "inline-flex", alignItems: "center", justifyContent: "center",
              width: "22px", height: "26px", background: "#e4e4e7", borderRadius: "4px",
              fontSize: "13px", fontWeight: 700, color: "#3f3f46",
            }}>{digit}</span>
          </span>
        ))}
      </div>
      <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
        <div style={{ width: "56px", height: "56px", background: "#e4e4e7", borderRadius: "6px", flexShrink: 0 }} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "5px", paddingTop: "4px" }}>
          <div style={{ height: "7px", background: "#d4d4d8", borderRadius: "4px", width: "90%" }} />
          <div style={{ height: "7px", background: "#d4d4d8", borderRadius: "4px", width: "65%" }} />
          <div style={{ height: "7px", background: "#d4d4d8", borderRadius: "4px", width: "50%" }} />
        </div>
      </div>
      <div style={{ background: "#18181b", color: "white", borderRadius: "4px", padding: "5px 10px", fontSize: "10px", textAlign: "center", marginTop: "10px" }}>
        Pay now
      </div>
      <div style={{ fontSize: "10px", textAlign: "center", color: "#71717a", marginTop: "5px" }}>Decline</div>
    </div>
  );
}

function ThankYouMockup() {
  const items = [true, true, false];
  return (
    <div style={{ width: "100%", maxWidth: "190px" }}>
      {items.map((checked, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
          <div style={{
            width: "16px", height: "16px", borderRadius: "3px", flexShrink: 0,
            background: checked ? "#18181b" : "white",
            border: checked ? "none" : "2px solid #d4d4d8",
          }} />
          <div style={{ width: "34px", height: "34px", background: "#e4e4e7", borderRadius: "4px", flexShrink: 0 }} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "4px" }}>
            <div style={{ height: "6px", background: "#d4d4d8", borderRadius: "4px", width: "80%" }} />
            <div style={{ height: "6px", background: "#d4d4d8", borderRadius: "4px", width: "55%" }} />
          </div>
        </div>
      ))}
      <div style={{ background: "#18181b", color: "white", borderRadius: "4px", padding: "6px 10px", fontSize: "10px", textAlign: "center", marginTop: "6px" }}>
        Checkout 2 items
      </div>
    </div>
  );
}

function PostPurchaseCard({
  title, desc, widgetKey, shopifyPaymentsOnly, mockupType,
}: {
  title: string;
  desc: string;
  widgetKey: string;
  shopifyPaymentsOnly: boolean;
  mockupType: "countdown" | "thankyou";
}) {
  return (
    <Card padding="0">
      <BlockStack gap="0">
        <div style={{
          position: "relative", background: "#f6f6f7",
          padding: "24px 20px", minHeight: "160px",
          display: "flex", alignItems: "center", justifyContent: "center",
          borderRadius: "12px 12px 0 0",
        }}>
          {mockupType === "countdown" ? <CountdownMockup /> : <ThankYouMockup />}
          {shopifyPaymentsOnly && (
            <div style={{ position: "absolute", top: "10px", right: "10px" }}>
              <Badge tone="success">Shopify Payments only</Badge>
            </div>
          )}
        </div>
        <Box padding="400">
          <BlockStack gap="200">
            <Text as="h3" variant="headingSm">{title}</Text>
            <Text as="p" tone="subdued" variant="bodySm">{desc}</Text>
            <Box paddingBlockStart="200">
              <InlineStack align="space-between">
                <Button variant="secondary">Preview</Button>
                <Button url={`/app/campaigns/new/${widgetKey}`} variant="primary">Create</Button>
              </InlineStack>
            </Box>
          </BlockStack>
        </Box>
      </BlockStack>
    </Card>
  );
}

function WidgetCard({ title, desc, widgetKey }: { title: string; desc: string; widgetKey: string }) {
  return (
    <Card>
      <BlockStack gap="200">
        <div style={{ color: "#ea580c", fontWeight: 600, fontSize: "14px", lineHeight: 1.3 }}>{title}</div>
        <Text as="p" tone="subdued" variant="bodySm">{desc}</Text>
        <Box paddingBlockStart="100">
          <InlineStack align="end">
            <Button url={`/app/widget-config/${widgetKey}`}>Edit widget</Button>
          </InlineStack>
        </Box>
      </BlockStack>
    </Card>
  );
}

export default function CustomizeHub() {
  const [filter, setFilter] = useState("all");

  const filterOptions = [
    { label: "All widgets", value: "all" },
    { label: "Product page", value: "Product page" },
    { label: "Popups", value: "Popups" },
    { label: "Cart", value: "Cart" },
    { label: "Post purchase", value: "Post purchase" },
  ];

  const showWidgets = filter === "all" || (filter !== "Post purchase");
  const showPostPurchase = filter === "all" || filter === "Post purchase";

  const visibleSections = filter === "all" || filter === "Post purchase"
    ? SECTIONS
    : SECTIONS.filter((s) => s.label === filter);


  return (
    <Page title="Customize">
      <TitleBar title="Customize" />
      <BlockStack gap="600">

        <Card>
          <InlineStack align="space-between" blockAlign="center">
            <BlockStack gap="100">
              <Text as="h3" variant="headingSm">Common settings and customizations</Text>
              <Text as="p" tone="subdued">Common CSS styling, general settings and more.</Text>
            </BlockStack>
            <Button url="/app/widget-settings">Edit settings</Button>
          </InlineStack>
        </Card>

        <BlockStack gap="500">
          <InlineStack align="space-between" blockAlign="center">
            <Text as="h2" variant="headingMd">Widgets</Text>
            <InlineStack gap="200" blockAlign="center">
              <Text as="span" tone="subdued">Filter widgets by</Text>
              <div style={{ minWidth: 160 }}>
                <Select
                  label=""
                  labelHidden
                  options={filterOptions}
                  value={filter}
                  onChange={setFilter}
                />
              </div>
            </InlineStack>
          </InlineStack>

          {showWidgets && visibleSections.map((section) => (
            <BlockStack key={section.label} gap="300">
              <Text as="p" tone="subdued" variant="bodySm">{section.label}</Text>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                {section.widgets.map((w) => (
                  <WidgetCard key={w.key} title={w.title} desc={w.desc} widgetKey={w.key} />
                ))}
              </div>
            </BlockStack>
          ))}

          {showPostPurchase && (
            <BlockStack gap="300">
              <Text as="p" tone="subdued" variant="bodySm">Post purchase</Text>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
                {POST_PURCHASE_WIDGETS.map((w) => (
                  <PostPurchaseCard
                    key={w.key}
                    title={w.title}
                    desc={w.desc}
                    widgetKey={w.key}
                    shopifyPaymentsOnly={w.shopifyPaymentsOnly}
                    mockupType={w.mockupType}
                  />
                ))}
              </div>
            </BlockStack>
          )}
        </BlockStack>

      </BlockStack>
    </Page>
  );
}

