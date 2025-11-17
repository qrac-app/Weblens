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
    const isOwner = ws.ownerId === userId;
    if (isOwner) return { ...ws, isOwner: true };
    const member = await ctx.db
      .query("members")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();
    if (!member) return null;
    return { ...ws, isOwner: false };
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

    const members = await ctx.db
      .query("members")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .collect();

    const users = await Promise.all(members.map((m) => ctx.db.get(m.userId)));

    return members.map((m: any, idx: number) => {
      const u: any = users[idx];
      const email =
        (u && (u.email ?? u.name ?? u.username ?? null)) ?? null;
      return {
        _id: m._id,
        workspaceId: m.workspaceId,
        userId: m.userId,
        role: m.role,
        isOwner: ws ? ws.ownerId === m.userId : false,
        email,
      };
    });
  },
});

export const creditsByWorkspace = query({
  args: { workspaceId: v.id("workspaces") },
  handler: async (ctx, { workspaceId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const ws = await ctx.db.get(workspaceId);
    if (!ws) return null;

    if (ws.ownerId !== userId) {
      const member = await ctx.db
        .query("members")
        .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
        .filter((q) => q.eq(q.field("userId"), userId))
        .first();
      if (!member) return null;
    }

    const credits = await ctx.db
      .query("credits")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .first();

    if (!credits) return { balance: 0 };

    return { balance: credits.balance };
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

export const inviteMemberByEmail = mutation({
  args: {
    workspaceId: v.id("workspaces"),
    email: v.string(),
    role: v.optional(v.string()),
  },
  handler: async (ctx, { workspaceId, email, role }) => {
    const caller = await getAuthUserId(ctx);
    if (!caller) throw new Error("not authenticated");
    const ws = await ctx.db.get(workspaceId);
    if (!ws) throw new Error("workspace not found");
    if (ws.ownerId !== caller) throw new Error("forbidden");

    const normalized = email.trim().toLowerCase();
    const allUsers: any[] = await ctx.db.query("users").collect();
    const user = allUsers.find((u) => {
      const userEmail = (u.email ?? "") as string;
      return userEmail.toLowerCase() === normalized;
    });

    if (!user) {
      return {
        ok: false,
        reason: "not_found" as const,
        message: "No user with that email. Ask them to sign in at least once, then try again.",
      };
    }

    const existing = await ctx.db
      .query("members")
      .withIndex("by_workspace", (q) => q.eq("workspaceId", workspaceId))
      .filter((q) => q.eq(q.field("userId"), user._id))
      .first();

    if (existing) {
      return {
        ok: true,
        reason: "already_member" as const,
        message: "That user is already a member of this workspace.",
      };
    }

    await ctx.db.insert("members", {
      workspaceId,
      userId: user._id,
      role: role ?? "editor",
    });

    return {
      ok: true,
      reason: "added" as const,
      message: "Member added to this workspace.",
    };
  },
});
