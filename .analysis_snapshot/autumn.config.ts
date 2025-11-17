import { feature, product, featureItem, priceItem } from "atmn";

// Features
export const scrapes = feature({
  id: "scrapes",
  name: "URL Scrapes",
  type: "single_use",
});

export const publishes = feature({
  id: "publishes",
  name: "Published Reports",
  type: "single_use",
});

// Products
export const free = product({
  id: "free",
  name: "Free",
  items: [
    featureItem({
      feature_id: scrapes.id,
      included_usage: 10,
      interval: "month",
    }),
    featureItem({
      feature_id: publishes.id,
      included_usage: 3,
      interval: "month",
    }),
  ],
});

export const pro = product({
  id: "pro",
  name: "Pro",
  items: [
    featureItem({
      feature_id: scrapes.id,
      included_usage: 100,
      interval: "month",
    }),
    featureItem({
      feature_id: publishes.id,
      included_usage: 50,
      interval: "month",
    }),
    priceItem({
      price: 29,
      interval: "month",
    }),
  ],
});

export const enterprise = product({
  id: "enterprise",
  name: "Enterprise",
  items: [
    featureItem({
      feature_id: scrapes.id,
      included_usage: 1000,
      interval: "month",
    }),
    featureItem({
      feature_id: publishes.id,
      included_usage: 500,
      interval: "month",
    }),
    priceItem({
      price: 99,
      interval: "month",
    }),
  ],
});
