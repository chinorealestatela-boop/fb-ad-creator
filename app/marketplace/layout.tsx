import type { Metadata } from "next";
import MarketplaceShell from "./components/MarketplaceShell";

export const metadata: Metadata = {
  title: "Marketplace Listing Studio",
  description: "Manage products, listings, scheduling, and inventory for Facebook Marketplace",
};

export default function MarketplaceLayout({ children }: { children: React.ReactNode }) {
  return <MarketplaceShell>{children}</MarketplaceShell>;
}
