import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

// The schema is entirely optional.
// You can delete this file (schema.ts) and the
// app will continue to work.
// The schema provides more precise TypeScript types.
export default defineSchema({
  ...authTables,
  workspaces: defineTable({
    name: v.string(),
    ownerId: v.id("users"),
    createdAt: v.number(),
  }).index("by_owner", ["ownerId"]),
  members: defineTable({
    workspaceId: v.id("workspaces"),
    userId: v.id("users"),
    role: v.string(), // owner | editor | viewer
  })
    .index("by_workspace", ["workspaceId"])
    .index("by_user", ["userId"]),
  docs: defineTable({
    workspaceId: v.id("workspaces"),
    title: v.string(),
    content: v.string(),
    status: v.string(), // draft | published
    publishedSlug: v.optional(v.string()),
    updatedAt: v.number(),
  })
    .index("by_workspace", ["workspaceId"])
    .index("by_slug", ["publishedSlug"]),
  comments: defineTable({
    docId: v.id("docs"),
    authorId: v.id("users"),
    text: v.string(),
    createdAt: v.number(),
  }).index("by_doc", ["docId"]),
  presence: defineTable({
    docId: v.id("docs"),
    userId: v.id("users"),
    cursor: v.optional(v.number()),
    ts: v.number(),
  })
    .index("by_doc", ["docId"])
    .index("by_user", ["userId"]),
  crawl_jobs: defineTable({
    docId: v.id("docs"),
    url: v.string(),
    status: v.string(), // queued | running | done | error
    resultCount: v.optional(v.number()),
    error: v.optional(v.string()),
    updatedAt: v.number(),
  }).index("by_doc", ["docId"]),
  pages: defineTable({
    crawlJobId: v.id("crawl_jobs"),
    url: v.string(),
    markdown: v.string(),
    metadata: v.optional(v.string()),
  }).index("by_job", ["crawlJobId"]),
  citations: defineTable({
    docId: v.id("docs"),
    pageId: v.id("pages"),
    start: v.optional(v.number()),
    end: v.optional(v.number()),
  }).index("by_doc", ["docId"]),
  credits: defineTable({
    workspaceId: v.id("workspaces"),
    balance: v.number(),
    updatedAt: v.number(),
  }).index("by_workspace", ["workspaceId"]),
  subscriptions: defineTable({
    workspaceId: v.id("workspaces"),
    plan: v.string(),
    updatedAt: v.number(),
  }).index("by_workspace", ["workspaceId"]),
  numbers: defineTable({
    value: v.number(),
  }),
});
