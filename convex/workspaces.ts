import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const myWorkspaces = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const owned = await ctx.db
      .query("workspaces")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .collect();
    const memberships = await ctx.db
      .query("members")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const memberWorkspaces = await Promise.all(
      memberships.map((m) => ctx.db.get(m.workspaceId))
    );
    const all = [...owned, ...memberWorkspaces.filter(Boolean) as any[]];
    const map = new Map(all.map((w) => [w!._id, w!]));
    return Array.from(map.values());
  },
});

export const createWorkspace = mutation({
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("not authenticated");
    const wsId = await ctx.db.insert("workspaces", {
      name,
      ownerId: userId,
      createdAt: Date.now(),
    });
    await ctx.db.insert("members", { workspaceId: wsId, userId, role: "owner" });
    await ctx.db.insert("credits", {
      workspaceId: wsId,
      balance: 100,
      updatedAt: Date.now(),
    });
    return wsId;
  },
});

export const workspaceById = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, { workspaceId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const ws = await ctx.db.get(workspaceId);
    if (!ws) return null;
    if (ws.ownerId === userId) return ws;
    const member = await ctx.db
      .query("members")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();
    if (!member) return null;
    return ws;
  },
});

export const listMembers = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, { workspaceId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const ws = await ctx.db.get(workspaceId);
    if (!ws) return [];
    if (ws.ownerId !== userId) {
      const member = await ctx.db
        .query("members")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
        .filter((q) => q.eq(q.field("userId"), userId))
        .first();
      if (!member) return [];
    }
    return await ctx.db
      .query("members")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .collect();
  },
});

export const addMember = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    userId: v.id("users"),
    role: v.string(),
  },
  handler: async (ctx, { workspaceId, userId, role }) => {
    const caller = await getAuthUserId(ctx);
    if (!caller) throw new Error("not authenticated");
    const ws = await ctx.db.get(workspaceId);
    if (!ws) throw new Error("workspace not found");
    if (ws.ownerId !== caller) throw new Error("forbidden");
    await ctx.db.insert("members", { workspaceId, userId, role });
  },
});
