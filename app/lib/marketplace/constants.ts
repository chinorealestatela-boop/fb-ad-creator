export const PRODUCT_CATEGORIES = [
  "Furniture",
  "Electronics",
  "Vehicles",
  "Real Estate",
  "Phones & Tablets",
  "Appliances",
  "Clothing & Accessories",
  "Collectibles",
  "Sporting Goods",
  "Tools & Equipment",
  "Home & Garden",
  "Services",
  "Rentals",
  "Other",
] as const;

export const PRODUCT_CONDITIONS = [
  { value: "new", label: "New" },
  { value: "like_new", label: "Like New" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "poor", label: "Poor" },
] as const;

export const INVENTORY_STATUSES = [
  { value: "available", label: "Available", color: "#10b981" },
  { value: "reserved", label: "Reserved", color: "#f59e0b" },
  { value: "sold", label: "Sold", color: "#6366f1" },
  { value: "returned", label: "Returned", color: "#ef4444" },
  { value: "archived", label: "Archived", color: "#6b7280" },
  { value: "out_of_stock", label: "Out of Stock", color: "#ef4444" },
] as const;

export const LISTING_STATUSES = [
  { value: "draft", label: "Draft", color: "#6b7280" },
  { value: "scheduled", label: "Scheduled", color: "#f59e0b" },
  { value: "active", label: "Active", color: "#10b981" },
  { value: "sold", label: "Sold", color: "#6366f1" },
  { value: "expired", label: "Expired", color: "#ef4444" },
  { value: "archived", label: "Archived", color: "#6b7280" },
] as const;

export const SCHEDULE_STATUSES = [
  { value: "pending", label: "Pending", color: "#f59e0b" },
  { value: "ready", label: "Ready", color: "#10b981" },
  { value: "completed", label: "Completed", color: "#6366f1" },
  { value: "paused", label: "Paused", color: "#6b7280" },
  { value: "failed", label: "Failed", color: "#ef4444" },
] as const;

export const TIMEZONES = [
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "America/Anchorage",
  "Pacific/Honolulu",
  "UTC",
] as const;

export function statusMeta(
  list: readonly { value: string; label: string; color: string }[],
  value: string
) {
  return list.find((s) => s.value === value) ?? { value, label: value, color: "#6b7280" };
}

export function conditionLabel(value: string) {
  return PRODUCT_CONDITIONS.find((c) => c.value === value)?.label ?? value;
}

export const LISTING_EXPIRY_DAYS = 7; // Facebook Marketplace listings surface best when refreshed weekly
