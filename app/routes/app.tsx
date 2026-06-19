import type { HeadersFunction, LoaderFunctionArgs } from "@remix-run/node";
import { Link, Outlet, useLoaderData, useRouteError } from "@remix-run/react";
import { boundary } from "@shopify/shopify-app-remix/server";
import { AppProvider } from "@shopify/shopify-app-remix/react";
import { NavMenu } from "@shopify/app-bridge-react";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";

import { authenticate } from "../shopify.server";

export const links = () => [{ rel: "stylesheet", href: polarisStyles }];

// Track which shops have had the webhook registered this process lifetime
const _webhookRegistered = new Set<string>();

async function ensureOrdersCreatedWebhook(admin: any, shop: string) {
  if (_webhookRegistered.has(shop)) return;
  _webhookRegistered.add(shop);

  try {
    const appUrl = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
    const callbackUrl = `${appUrl}/webhooks/orders/create`;

    const res = await admin.graphql(
      `mutation RegisterOrdersWebhook($url: URL!) {
        webhookSubscriptionCreate(
          topic: ORDERS_CREATE
          webhookSubscription: { callbackUrl: $url, format: JSON }
        ) {
          webhookSubscription { id }
          userErrors { field message }
        }
      }`,
      { variables: { url: callbackUrl } },
    );
    const json: any = await res.json();
    const errs = json.data?.webhookSubscriptionCreate?.userErrors ?? [];
    if (errs.length) {
      console.log("[webhook-setup] orders/create:", errs[0]?.message);
    } else {
      console.log("[webhook-setup] orders/create registered for", shop);
    }
  } catch (e) {
    console.error("[webhook-setup] failed:", e);
  }
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  console.log("[app-loader] shop:", session?.shop);
  await ensureOrdersCreatedWebhook(admin, session.shop);

  return { apiKey: process.env.SHOPIFY_API_KEY || "" };
};

export default function App() {
  const { apiKey } = useLoaderData<typeof loader>();

  return (
    <AppProvider isEmbeddedApp apiKey={apiKey}>
      <NavMenu>
        <Link to="/app" rel="home">Dashboard</Link>
        <Link to="/app/campaigns">Campaigns</Link>
        <Link to="/app/customize">Customize</Link>
        <Link to="/app/billing">
          Plans
        </Link>
        {/* <Link to="/app/settings">Settings</Link> */}
      </NavMenu>
      <Outlet />
    </AppProvider>
  );
}

// Shopify needs Remix to catch some thrown responses, so that their headers are included in the response.
export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
