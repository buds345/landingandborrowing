import dotenv from "dotenv";
import { join } from 'node:path';
dotenv.config({ path: join(process.cwd(), '.env.local') });
dotenv.config();

import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { serve } from "@hono/node-server";
import { kv } from "./db";
import { createToken, verifyToken, hashPassword, comparePassword } from "./auth";
import { sendPasswordResetEmail, sendContactEmail } from "./email";
import { serveStatic } from '@hono/node-server/serve-static';
import { readFile } from 'node:fs/promises';
import crypto from 'node:crypto';

// --- Default subscription tiers (fallback if not configured in KV) ---
const DEFAULT_TIERS: Record<string, any> = {
  free: { id: 'free', name: 'Free', maxItems: 5, price: 0, billingCycle: 'monthly', loanDurationDays: 3, firstNotificationDaysBefore: 2, secondNotificationDaysBefore: 0.042, hasAds: true, features: ['Up to 5 items'] },
  basic: { id: 'basic', name: 'Basic', maxItems: 10, price: 89, billingCycle: 'monthly', loanDurationDays: 90, firstNotificationDaysBefore: 60, secondNotificationDaysBefore: 1, hasAds: false, features: ['Up to 10 items'] },
  pro: { id: 'pro', name: 'Pro', maxItems: 50, price: 179, billingCycle: 'monthly', loanDurationDays: 180, firstNotificationDaysBefore: 150, secondNotificationDaysBefore: 1, hasAds: false, features: ['Up to 50 items'] },
  premium: { id: 'premium', name: 'Premium', maxItems: 100, price: 359, billingCycle: 'monthly', loanDurationDays: 365, firstNotificationDaysBefore: 330, secondNotificationDaysBefore: 1, hasAds: false, features: ['Up to 100 items'] },
};

const SUBS_KEY = 'subscription_tiers';

const loadTiers = async () => {
  try {
    const stored = await kv.get(SUBS_KEY, 'Config').catch(() => null);
    if (stored && typeof stored === 'object') return stored as Record<string, any>;
  } catch (e) {
    console.warn('[Tiers] Failed to load from KV, using defaults', e);
  }
  return DEFAULT_TIERS;
};

const saveTiers = async (tiers: Record<string, any>) => {
  try {
    await kv.set(SUBS_KEY, tiers, 'Config');
    return true;
  } catch (e) {
    console.error('[Tiers] Failed to save tiers to KV', e);
    return false;
  }
};

type Variables = {
  user: {
    id: string;
    email: string;
  };
};

const app = new Hono<{ Variables: Variables }>();

// Enable logger
app.use('*', logger());

// Global Error Handler
app.onError((err, c) => {
  console.error('Hono Error:', err);
  return c.json({ error: err.message || 'Internal Server Error' }, 500);
});

// Enable CORS
app.use("/*", cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
}));

// Helper to normalize user ID and key
const getUserKey = (id: string) => {
  const rawId = (id || '').toString().replace(/^user:/, '');
  return `user:${rawId}`;
};

// Auth Middleware
const auth = async (c: any, next: any) => {
  const authHeader = c.req.header("Authorization");
  const token = authHeader?.split(" ")[1];
  
  if (!token) {
    console.log(`[AUTH] Missing token for ${c.req.url} - Header was: ${authHeader}`);
    return c.json({ error: "Unauthorized: Missing token" }, 401);
  }
  
  const payload = await verifyToken(token) as Variables["user"];
  if (!payload) {
    console.log(`[AUTH] Invalid token for ${c.req.url} - Token: ${token.substring(0, 10)}...`);
    return c.json({ error: "Unauthorized: Invalid token" }, 401);
  }
  
  c.set("user", payload);
  await next();
};

// Health check
app.get("/health", (c) => c.json({ status: "ok" }));

// Check user existence
app.post("/api/signup/check", async (c) => {
  try {
    const { email } = await c.req.json();
    if (!email) {
      return c.json({ error: "Email is required" }, 400);
    }
    const normalizedEmail = email.toLowerCase();
    const existing = await kv.get(`user_email:${normalizedEmail}`, "Users");
    return c.json({ exists: !!existing });
  } catch (err: any) {
    return c.json({ error: err.message || "Failed to check user existence" }, 500);
  }
});

// --- Auth Endpoints ---
app.post("/api/signup", async (c) => {
  try {
    const body = await c.req.json();
    console.log("Signup attempt:", body.email);
    const { email, password, displayName, privacySettings, subscriptionTier, location, paymentReference } = body;
    
    if (!email || !password || !displayName) {
      console.log("Signup failed: Missing fields");
      return c.json({ error: "Missing fields" }, 400);
    }

    const normalizedEmail = email.toLowerCase();
    const existing = await kv.get(`user_email:${normalizedEmail}`, "Users");
    if (existing) {
      console.log("Signup failed: User exists", normalizedEmail);
      return c.json({ error: "User exists" }, 400);
    }

    const userId = crypto.randomUUID();
    const hashedPassword = await hashPassword(password);
    
    const defaultPrivacySettings = {
      showRealName: false,
      showContactInfo: true,
      showLocation: true,
      showTransactionHistory: false,
    };

    const finalPrivacySettings = { ...defaultPrivacySettings, ...(privacySettings || {}) };
    // Accept admin-configurable tiers: free, basic, pro, premium
    const allowedTiers = ['free', 'basic', 'pro', 'premium'];
    const tier = allowedTiers.includes(subscriptionTier) ? subscriptionTier : 'free';
    
    let subscriptionExpiry = null;
    
    // If it's a paid tier, verify payment reference
    if (tier !== 'free') {
      if (!paymentReference) {
        return c.json({ error: "Payment reference is required for paid subscription plans" }, 400);
      }

      // Load dynamic tiers from KV or use defaults
      const tiers = await loadTiers();
      const tierConfig = tiers[tier] || DEFAULT_TIERS[tier];
      if (!tierConfig) {
        return c.json({ error: "Selected plan configuration not found" }, 400);
      }
      const expectedAmount = tierConfig.price * 100; // in cents

      // Verify transaction with Paystack API
      const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY || "sk_test_1f361201abbabe93d719c0787dfa9a8f13324f7f";
      const resp = await fetch(`https://api.paystack.co/transaction/verify/${paymentReference}`, {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${paystackSecretKey}`,
          "Content-Type": "application/json"
        }
      });

      if (!resp.ok) {
        const errText = await resp.text();
        console.error(`[SIGNUP-PAYMENT] Paystack verification API returned error: ${errText}`);
        return c.json({ error: "Failed to verify transaction with Paystack" }, 400);
      }

      const result = await resp.json();
      if (!result.status || result.data.status !== "success") {
        console.warn(`[SIGNUP-PAYMENT] Paystack transaction was not successful:`, result.data?.gateway_response);
        return c.json({ error: `Transaction not successful: ${result.data?.gateway_response || 'Unknown error'}` }, 400);
      }

      const actualAmount = result.data.amount;
      if (actualAmount < expectedAmount) {
        console.warn(`[SIGNUP-PAYMENT] Paid amount ${actualAmount} is less than expected ${expectedAmount}`);
        return c.json({ error: "Paid amount mismatch" }, 400);
      }

      // Set expiry date to 30 days from now
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + 30);
      subscriptionExpiry = expiryDate.toISOString();
      console.log(`[SIGNUP-PAYMENT] Payment verified successfully for signup: ${paymentReference}`);
    }
    
    const profile = { 
      id: userId, 
      email: normalizedEmail, 
      password: hashedPassword, 
      displayName, 
      privacySettings: finalPrivacySettings, 
      verificationLevel: 'none',
      subscriptionTier: tier,
      subscriptionExpiry,
      location: location && typeof location.lat === 'number' && typeof location.lng === 'number'
        ? { lat: location.lat, lng: location.lng }
        : null,
      createdAt: new Date().toISOString() 
    };
    
    console.log("Saving user:", `user:${userId}`);
    await kv.set(`user:${userId}`, profile, "Users");
    await kv.set(`user_email:${normalizedEmail}`, { userId }, "Users");

    const token = await createToken({ id: userId, email: normalizedEmail });
    console.log("Signup successful:", normalizedEmail);
    return c.json({ success: true, token, user: { id: userId, email: normalizedEmail, displayName, subscriptionTier: tier, subscriptionExpiry } });
  } catch (e: any) { 
    console.error("Signup error:", e.message);
    return c.json({ error: e.message }, 500); 
  }
});

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

app.post("/api/contact", async (c) => {
  try {
    const { name, email, subject, message } = await c.req.json();

    if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
      return c.json({ error: "All fields are required" }, 400);
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.trim())) {
      return c.json({ error: "Please enter a valid email address" }, 400);
    }

    const inquiry = {
      id: crypto.randomUUID(),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
      status: "new",
      createdAt: new Date().toISOString(),
    };

    await kv.set(inquiry.id, inquiry, "Contacts");
    console.log(`[CONTACT] Inquiry saved: ${inquiry.id}`);

    try {
      await sendContactEmail({
        name: inquiry.name,
        email: inquiry.email,
        subject: inquiry.subject,
        message: inquiry.message,
      });
    } catch (mailErr: any) {
      console.warn("[CONTACT] Email notification failed (inquiry still saved):", mailErr.message);
    }

    return c.json({ success: true, message: "Your message has been sent. We will get back to you soon." });
  } catch (e: any) {
    console.error("[CONTACT] Failed to save message:", e.message);
    return c.json({ error: "Failed to send your message. Please try again later." }, 500);
  }
});

app.post("/api/auth/forgot-password", async (c) => {
  try {
    const { email } = await c.req.json();
    if (!email || typeof email !== "string") {
      return c.json({ error: "Email is required" }, 400);
    }

    const normalizedEmail = email.toLowerCase().trim();
    const emailMap = await kv.get(`user_email:${normalizedEmail}`, "Users");

    // Always return success to avoid revealing whether the email exists.
    if (emailMap?.userId) {
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString();

      await kv.set(
        `password_reset:${token}`,
        { userId: emailMap.userId, email: normalizedEmail, expiresAt },
        "Users"
      );

      const getRequestOrigin = (ctx: any) => {
        const proto = ctx.req.header("x-forwarded-proto") || new URL(ctx.req.url).protocol.replace(":", "");
        const host = ctx.req.header("x-forwarded-host") || ctx.req.header("host") || new URL(ctx.req.url).host;
        return `${proto}://${host}`;
      };
      const origin = getRequestOrigin(c);
      const frontendUrl = (process.env.FRONTEND_URL || process.env.VITE_API_URL || origin).replace(/\/$/, "");
      const resetLink = `${frontendUrl}/reset-password?resetToken=${token}`;

      try {
        await sendPasswordResetEmail(normalizedEmail, resetLink);
        console.log(`[AUTH] Password reset email sent to ${normalizedEmail}`);
      } catch (mailErr: any) {
        console.error("[AUTH] Failed to send password reset email:", mailErr.message);
        await kv.del(`password_reset:${token}`, "Users").catch(() => {});
        return c.json({ error: "Failed to send reset email. Please try again later." }, 500);
      }
    }

    return c.json({
      success: true,
      message: "If an account exists for that email, a reset link has been sent.",
    });
  } catch (e: any) {
    console.error("[AUTH] Forgot password error:", e.message);
    return c.json({ error: e.message || "Failed to process request" }, 500);
  }
});

app.post("/api/auth/reset-password", async (c) => {
  try {
    const { token, password } = await c.req.json();

    if (!token || typeof token !== "string") {
      return c.json({ error: "Reset token is required" }, 400);
    }
    if (!password || typeof password !== "string" || password.length < 6) {
      return c.json({ error: "Password must be at least 6 characters" }, 400);
    }

    const record = await kv.get(`password_reset:${token}`, "Users");
    if (!record) {
      return c.json({ error: "Invalid or expired reset link" }, 400);
    }

    if (new Date(record.expiresAt).getTime() < Date.now()) {
      await kv.del(`password_reset:${token}`, "Users").catch(() => {});
      return c.json({ error: "Reset link has expired. Please request a new one." }, 400);
    }

    const user = await kv.get(`user:${record.userId}`, "Users");
    if (!user) {
      await kv.del(`password_reset:${token}`, "Users").catch(() => {});
      return c.json({ error: "Account not found" }, 404);
    }

    const hashedPassword = await hashPassword(password);
    await kv.set(
      `user:${record.userId}`,
      { ...user, password: hashedPassword, updatedAt: new Date().toISOString() },
      "Users"
    );
    await kv.del(`password_reset:${token}`, "Users");

    console.log(`[AUTH] Password reset successful for user ${record.userId}`);
    return c.json({ success: true, message: "Password updated successfully." });
  } catch (e: any) {
    console.error("[AUTH] Reset password error:", e.message);
    return c.json({ error: e.message || "Failed to reset password" }, 500);
  }
});

app.post("/api/login", async (c) => {
  try {
    const body = await c.req.json();
    const { email, password } = body;
    console.log("Login attempt for email:", email);
    
    if (!email || !password) return c.json({ error: "Missing fields" }, 400);
    
    const normalizedEmail = email.toLowerCase();
    const emailKey = `user_email:${normalizedEmail}`;
    const emailMap = await kv.get(emailKey, "Users");
    if (!emailMap) return c.json({ error: "Invalid credentials" }, 401);
    
    const user = await kv.get(`user:${emailMap.userId}`, "Users");
    if (!user || user.blocked) return c.json({ error: "Account is blocked" }, 403);
    if (!(await comparePassword(password, user.password))) return c.json({ error: "Invalid credentials" }, 401);
    
    const token = await createToken({ id: user.id, email: user.email });
    return c.json({ success: true, token, user: { id: user.id, email: user.email, displayName: user.displayName, subscriptionTier: user.subscriptionTier || 'free', location: user.location } });
  } catch (e: any) { 
    console.error("Login error:", e.message, e.stack);
    return c.json({ error: e.message }, 500); 
  }
});

// --- User Profile ---
app.get("/api/user/profile", auth, async (c) => {
  const user = c.var.user;
  console.log(`[API] GET profile for user ${user.id}`);
  const profile = await kv.get(getUserKey(user.id), "Users");
  if (!profile) return c.json({ error: "Not found" }, 404);
  const { password: _, ...safe } = profile;
  console.log('[API] Returning profile:', { id: safe.id, subscriptionTier: safe.subscriptionTier });
  return c.json({ user: safe });
});

app.put("/api/user/profile", auth, async (c) => {
  try {
    const user = c.var.user;
    const body = await c.req.json();
    console.log(`[API] Profile update requested for user ${user.id}:`, body);
    
    const userKey = getUserKey(user.id);
    const existing = await kv.get(userKey, "Users");
    
    if (!existing) {
      console.warn(`[API] Profile not found for ${user.id}`);
      return c.json({ error: "Profile not found" }, 404);
    }
    
    const updated = { 
      ...existing, 
      ...body, 
      updatedAt: new Date().toISOString() 
    };
    
    await kv.set(userKey, updated, "Users");
    console.log(`[API] Profile saved for user ${user.id}:`, { id: updated.id, subscriptionTier: updated.subscriptionTier });
    
    // MIGRATION: If location changed, update all items owned by this user
    if (body.location) {
      console.log(`[API] Updating location for all items owned by ${user.id}`);
      const userItems = await kv.query({
        query: "SELECT * FROM c WHERE c.ownerId = @ownerId",
        parameters: [{ name: "@ownerId", value: user.id }]
      }, "Items");
      
      for (const item of userItems) {
        await kv.set(item.id, { ...item, location: body.location }, "Items");
      }
      console.log(`[API] Updated ${userItems.length} items`);
    }
    
    console.log(`[API] Profile ${user.id} updated`);
    
    const { password: _, ...safeProfile } = updated;
    return c.json({ success: true, user: safeProfile });
  } catch (err: any) {
    console.error("[API] Failed to update profile:", err.message);
    return c.json({ error: "Internal server error" }, 500);
  }
});

app.post("/api/user/app-rating", auth, async (c) => {
  try {
    const user = c.var.user;
    const { rating } = await c.req.json();
    const appRating = Number(rating);

    if (!Number.isInteger(appRating) || appRating < 1 || appRating > 5) {
      return c.json({ error: "Rating must be an integer between 1 and 5" }, 400);
    }

    const userKey = getUserKey(user.id);
    const existing = await kv.get(userKey, "Users");
    if (!existing) {
      return c.json({ error: "Profile not found" }, 404);
    }

    const updated = {
      ...existing,
      appRating,
      appRatedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await kv.set(userKey, updated, "Users");
    const { password: _, ...safeProfile } = updated;
    return c.json({ success: true, user: safeProfile });
  } catch (err: any) {
    console.error("[API] Failed to save app rating:", err.message);
    return c.json({ error: "Failed to save app rating" }, 500);
  }
});

app.post("/api/subscription/verify", auth, async (c) => {
  try {
    const user = c.var.user;
    const body = await c.req.json();
    const { reference, tier } = body;

    console.log(`[PAYMENT] Verifying payment for user ${user.id}, reference: ${reference}, tier: ${tier}`);

    if (!reference || !tier) {
      return c.json({ error: "Missing reference or tier" }, 400);
    }

    const allowedTiers = ['basic', 'pro', 'premium'];
    if (!allowedTiers.includes(tier)) {
      return c.json({ error: "Invalid paid tier" }, 400);
    }

    // Load dynamic tiers from KV or use default prices
    const tiers = await loadTiers();
    const tierConfig = tiers[tier] || DEFAULT_TIERS[tier];
    if (!tierConfig) {
      return c.json({ error: "Tier configuration not found" }, 400);
    }
    const expectedAmount = tierConfig.price * 100; // in cents

    // Verify transaction with Paystack API
    const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY || "sk_test_1f361201abbabe93d719c0787dfa9a8f13324f7f";
    const resp = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${paystackSecretKey}`,
        "Content-Type": "application/json"
      }
    });

    if (!resp.ok) {
      const errText = await resp.text();
      console.error(`[PAYMENT] Paystack verification API returned error: ${errText}`);
      return c.json({ error: "Failed to verify transaction with Paystack" }, 400);
    }

    const result = await resp.json();
    if (!result.status || result.data.status !== "success") {
      console.warn(`[PAYMENT] Paystack transaction was not successful:`, result.data?.gateway_response);
      return c.json({ error: `Transaction not successful: ${result.data?.gateway_response || 'Unknown error'}` }, 400);
    }

    const actualAmount = result.data.amount;
    if (actualAmount < expectedAmount) {
      console.warn(`[PAYMENT] Paid amount ${actualAmount} is less than expected ${expectedAmount}`);
      return c.json({ error: "Paid amount mismatch" }, 400);
    }

    // Update user profile in KV
    const userKey = getUserKey(user.id);
    const existing = await kv.get(userKey, "Users");
    if (!existing) {
      return c.json({ error: "Profile not found" }, 404);
    }

    // Set expiry date to 30 days from now
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 30);

    const updated = {
      ...existing,
      subscriptionTier: tier,
      subscriptionExpiry: expiryDate.toISOString(),
      updatedAt: new Date().toISOString()
    };

    await kv.set(userKey, updated, "Users");
    console.log(`[PAYMENT] Subscription activated successfully for user ${user.id} (${tier})`);

    const { password: _, ...safeProfile } = updated;
    return c.json({ success: true, user: safeProfile });
  } catch (err: any) {
    console.error("[PAYMENT] Verification error:", err.message);
    return c.json({ error: "Internal server error" }, 500);
  }
});

// --- Items Endpoints ---
app.get("/api/items", async (c) => {
  try {
    const ownerId = c.req.query("ownerId");
    const category = c.req.query("category");
    
    console.log(`[API] Fetching items. Filters: ownerId=${ownerId}, category=${category}`);
    
    let query = "SELECT * FROM c";
    const parameters: any[] = [];
    const conditions: string[] = [];

    if (ownerId) {
      conditions.push("c.ownerId = @ownerId");
      parameters.push({ name: "@ownerId", value: ownerId });
    }
    if (category && category !== "All") {
      conditions.push("c.category = @category");
      parameters.push({ name: "@category", value: category });
    }

    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ");
    }

    const items = await kv.query({ query, parameters }, "Items");
    console.log(`[API] Found ${items?.length || 0} items`);
    return c.json({ items: items || [] });
  } catch (err: any) {
    console.error("[API] Failed to fetch items:", err.message, err.stack);
    return c.json({ error: "Failed to fetch items", items: [] }, 500);
  }
});

app.post("/api/items", auth, async (c) => {
  try {
    const user = c.var.user;
    const body = await c.req.json();
    const itemId = crypto.randomUUID();
    
    console.log(`[API] Adding new item for user ${user.id} (${user.email})`);

    // load dynamic tiers from KV (admin can update via admin UI)
    const tiers = await loadTiers();
    const tierId = (user.subscriptionTier || 'free').toString();
    const tierConfig = tiers[tierId] || DEFAULT_TIERS[tierId] || { maxItems: 5 };
    const maxItems = tierConfig.maxItems ?? 5;

    // count existing items owned by this user
    const existing = await kv.query({
      query: 'SELECT * FROM c WHERE c.ownerId = @ownerId',
      parameters: [{ name: '@ownerId', value: user.id }],
    }, 'Items');

    if ((existing || []).length >= maxItems) {
      return c.json({ error: `Item limit reached for tier ${tierId}. Max items: ${maxItems}` }, 403);
    }

    const item = {
      ...body,
      id: itemId,
      ownerId: user.id,
      createdAt: new Date().toISOString()
    };

    await kv.set(itemId, item, "Items");
    console.log(`[API] Item ${itemId} successfully added to container`);
    return c.json({ success: true, item });
  } catch (err: any) {
    console.error("[API] Failed to add item:", err.message);
    return c.json({ error: "Failed to add item" }, 500);
  }
});

app.get("/api/items/:id", async (c) => {
  const item = await kv.get(c.req.param("id"), "Items");
  if (!item) return c.json({ error: "Item not found" }, 404);
  return c.json({ item });
});

// update item - lender only
app.put("/api/items/:id", auth, async (c) => {
  const user = c.var.user;
  const id = c.req.param("id");
  const existing = await kv.get(id, "Items");
  if (!existing) return c.json({ error: "Item not found" }, 404);
  // Normalize owner id formats (some older records used "user:<id>")
  const ownerId = (existing.ownerId || '').toString().replace(/^user:/, '');
  const authId = (user.id || '').toString().replace(/^user:/, '');
  if (ownerId !== authId) {
    // Allow admins to update any item
    const profile = await kv.get(getUserKey(authId), "Users").catch(() => null);
    if (!profile || profile.role !== 'admin') {
      return c.json({ error: "Forbidden" }, 403);
    }
  }
  const body = await c.req.json();
  const updated = { ...existing, ...body, updatedAt: new Date().toISOString() };
  await kv.set(id, updated, "Items");
  return c.json({ success: true, item: updated });
});

// delete item - lender only
app.delete("/api/items/:id", auth, async (c) => {
  const user = c.var.user;
  const id = c.req.param("id");
  const existing = await kv.get(id, "Items");
  if (!existing) return c.json({ error: "Item not found" }, 404);
  // Normalize owner id formats (some older records used "user:<id>")
  const ownerId = (existing.ownerId || '').toString().replace(/^user:/, '');
  const authId = (user.id || '').toString().replace(/^user:/, '');
  if (ownerId !== authId) {
    // Allow admins to delete any item
    const profile = await kv.get(getUserKey(authId), "Users").catch(() => null);
    if (!profile || profile.role !== 'admin') {
      return c.json({ error: "Forbidden" }, 403);
    }
  }
  await kv.del(id, "Items");
  return c.json({ success: true });
});

// --- Ads Endpoints ---
// Public: list ads (optionally only active)
app.get('/api/ads', async (c) => {
  try {
    const onlyActive = c.req.query('active');
    let query = 'SELECT * FROM c';
    const parameters: any[] = [];
    if (onlyActive === 'true') {
      query += " WHERE c.active = @active";
      parameters.push({ name: '@active', value: true });
    }
    const ads = await kv.query({ query, parameters }, 'Ads');
    return c.json({ ads: ads || [] });
  } catch (err: any) {
    console.error('[API] Failed to fetch ads:', err.message);
    return c.json({ error: 'Failed to fetch ads', ads: [] }, 500);
  }
});

// Create ad (admin only)
app.post('/api/ads', auth, async (c) => {
  try {
    const user = c.var.user;
    // verify admin
    const profile = await kv.get(getUserKey(user.id), 'Users');
    if (!profile || profile.role !== 'admin') return c.json({ error: 'Forbidden' }, 403);

    const body = await c.req.json();
    const id = crypto.randomUUID();
    const ad = {
      id,
      title: body.title || 'Untitled',
      ownerId: body.ownerId || user.id,
      description: body.description || '',
      price: body.price ?? null,
      category: body.category || null,
      location: body.location || null,
      imageUrl: body.imageUrl || null,
      active: !!body.active,
      views: 0,
      createdAt: new Date().toISOString(),
    };
    await kv.set(id, ad, 'Ads');
    return c.json({ success: true, ad });
  } catch (err: any) {
    console.error('[API] Failed to create ad:', err.message);
    return c.json({ error: 'Failed to create ad' }, 500);
  }
});

// Update ad (admin)
app.put('/api/ads/:id', auth, async (c) => {
  try {
    const user = c.var.user;
    const profile = await kv.get(getUserKey(user.id), 'Users');
    if (!profile || profile.role !== 'admin') return c.json({ error: 'Forbidden' }, 403);

    const id = c.req.param('id');
    const existing = await kv.get(id, 'Ads');
    if (!existing) return c.json({ error: 'Not found' }, 404);
    const body = await c.req.json();
    const updated = { ...existing, ...body, updatedAt: new Date().toISOString() };
    await kv.set(id, updated, 'Ads');
    return c.json({ success: true, ad: updated });
  } catch (err: any) {
    console.error('[API] Failed to update ad:', err.message);
    return c.json({ error: 'Failed to update ad' }, 500);
  }
});

// Delete ad (admin)
app.delete('/api/ads/:id', auth, async (c) => {
  try {
    const user = c.var.user;
    const profile = await kv.get(getUserKey(user.id), 'Users');
    if (!profile || profile.role !== 'admin') return c.json({ error: 'Forbidden' }, 403);
    const id = c.req.param('id');
    const existing = await kv.get(id, 'Ads');
    if (!existing) return c.json({ error: 'Not found' }, 404);
    await kv.del(id, 'Ads');
    return c.json({ success: true });
  } catch (err: any) {
    console.error('[API] Failed to delete ad:', err.message);
    return c.json({ error: 'Failed to delete ad' }, 500);
  }
});

// Increment view/impression (public)
app.post('/api/ads/:id/view', async (c) => {
  try {
    const id = c.req.param('id');
    const existing = await kv.get(id, 'Ads');
    if (!existing) return c.json({ error: 'Not found' }, 404);
    const updated = { ...existing, views: (existing.views || 0) + 1 };
    await kv.set(id, updated, 'Ads');
    return c.json({ success: true, ad: updated });
  } catch (err: any) {
    console.error('[API] Failed to record ad view:', err.message);
    return c.json({ error: 'Failed to record view' }, 500);
  }
});

// --- Transactions Endpoints ---

// Subscription tiers management (for admin)
app.get('/api/subscription-tiers', async (c) => {
  try {
    const tiers = await loadTiers();
    return c.json({ tiers: Object.values(tiers) });
  } catch (e: any) {
    console.error('[API] Failed to fetch tiers', e);
    return c.json({ tiers: Object.values(DEFAULT_TIERS) });
  }
});

app.put('/api/subscription-tiers/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const updates = await c.req.json();
    const tiers = await loadTiers();
    const existing = tiers[id] || DEFAULT_TIERS[id];
    if (!existing) return c.json({ error: 'Tier not found' }, 404);
    const updated = { ...existing, ...updates, id };
    tiers[id] = updated;
    await saveTiers(tiers);
    return c.json({ success: true, tier: updated });
  } catch (e: any) {
    console.error('[API] Failed to update tier', e);
    return c.json({ error: 'Failed to update tier' }, 500);
  }
});

app.post('/api/subscription-tiers/reset', async (c) => {
  try {
    await saveTiers(DEFAULT_TIERS);
    return c.json({ success: true });
  } catch (e: any) {
    console.error('[API] Failed to reset tiers', e);
    return c.json({ error: 'Failed to reset tiers' }, 500);
  }
});
app.post("/api/transactions", auth, async (c) => {
  const user = c.var.user;
  const { itemId } = await c.req.json();
  
  const item = await kv.get(itemId, "Items");
  if (!item) return c.json({ error: "Item not found" }, 404);
  
  const transactionId = crypto.randomUUID();

  // Enrich with user display names right away so clients have them immediately
  const lenderUser = await kv.get(getUserKey(item.ownerId), "Users").catch(() => null);
  const borrowerUser = await kv.get(getUserKey(user.id), "Users").catch(() => null);

  const transaction = {
    id: transactionId,
    itemId,
    lenderId: item.ownerId,
    borrowerId: user.id,
    // Use display names from Users container, fallback to item.ownerName for lender
    lenderName: lenderUser?.displayName || item.ownerName || '',
    borrowerName: borrowerUser?.displayName || user.email || '',
    status: 'negotiating',
    messages: [],
    evidence: [],
    createdAt: new Date().toISOString()
  };
  
  await kv.set(transactionId, transaction, "Transactions");
  return c.json({ success: true, transaction });
});

app.get("/api/transactions", auth, async (c) => {
  const user = c.var.user;
  const role = c.req.query("role"); // 'borrower' or 'lender'
  
  let query = "SELECT * FROM c WHERE 1=1";
  const parameters: any[] = [];

  if (role === 'borrower') {
    query += " AND c.borrowerId = @userId";
    parameters.push({ name: "@userId", value: user.id });
  } else if (role === 'lender') {
    query += " AND c.lenderId = @userId";
    parameters.push({ name: "@userId", value: user.id });
  } else {
    query += " AND (c.borrowerId = @userId OR c.lenderId = @userId)";
    parameters.push({ name: "@userId", value: user.id });
  }

  const transactions = await kv.query({ query, parameters }, "Transactions");

  // Enrich with names using fast item lookups (avoids slow Users container)
  for (const tx of transactions) {
    // lenderName: use stored name OR fetch from item.ownerName (fast, reliable)
    if (!tx.lenderName && tx.itemId) {
      const item = await kv.get(tx.itemId, "Items").catch(() => null);
      if (item?.ownerName) tx.lenderName = item.ownerName;
    }
    // borrowerName: already stored in tx (from POST endpoint) or was looked up before
    // If still missing, tx.borrowerName stays undefined (client will show fallback)
  }

  return c.json({ transactions });
});

app.get("/api/transactions/:id", auth, async (c) => {
  const id = c.req.param("id");
  const tx = await kv.get(id, "Transactions");
  if (!tx) return c.json({ error: "Not found" }, 404);

  // Enrich lenderName from item.ownerName if not already stored
  if (!tx.lenderName && tx.itemId) {
    const item = await kv.get(tx.itemId, "Items").catch(() => null);
    if (item?.ownerName) tx.lenderName = item.ownerName;
  }
  // borrowerName is stored in the transaction from POST endpoint
  // For old transactions that predate this fix, borrowerName may be missing

  return c.json({ transaction: tx });
});

app.put("/api/transactions/:id", auth, async (c) => {
  const id = c.req.param("id");
  const { status, evidence } = await c.req.json();
  
  const existing = await kv.get(id, "Transactions");
  if (!existing) return c.json({ error: "Not found" }, 404);
  
  const updated = {
    ...existing,
    status: status || existing.status,
    evidence: evidence ? [...(existing.evidence || []), evidence] : existing.evidence,
    updatedAt: new Date().toISOString()
  };
  
  await kv.set(id, updated, "Transactions");
  return c.json({ success: true, transaction: updated });
});

// user lookup
app.get("/api/users/:id", auth, async (c) => {
  const id = c.req.param("id");
  const profile = await kv.get(getUserKey(id), "Users");
  if (!profile) return c.json({ error: "User not found" }, 404);
  const { password: _, ...safe } = profile;
  return c.json({ user: safe });
});

// --- Chat Endpoints ---
app.get("/api/chats/:id/messages", auth, async (c) => {
  const chatId = c.req.param("id");
  const query = "SELECT * FROM c WHERE c.chatId = @chatId ORDER BY c.timestamp ASC";
  const messages = await kv.query({ query, parameters: [{ name: "@chatId", value: chatId }] }, "Messages");
  return c.json({ messages });
});

app.post("/api/chats/:id/messages", auth, async (c) => {
  const chatId = c.req.param("id");
  const user = c.var.user;
  const { text, type, imageUrl } = await c.req.json();
  
  const messageId = crypto.randomUUID();
  const message = {
    id: messageId,
    chatId,
    senderId: user.id,
    text,
    type: type || 'text',
    imageUrl,
    timestamp: new Date().toISOString()
  };
  
  await kv.set(messageId, message, "Messages");
  return c.json({ success: true, message });
});

// admin contact inquiries
app.get("/admin/contacts", async (c) => {
  try {
    const inquiries = await kv.query(
      { query: "SELECT * FROM c WHERE IS_DEFINED(c.email) AND IS_DEFINED(c.message) ORDER BY c.createdAt DESC" },
      "Contacts"
    );
    return c.json(Array.isArray(inquiries) ? inquiries : []);
  } catch (e: any) {
    console.error("[API] Failed to fetch contact inquiries:", e.message);
    return c.json([], 200);
  }
});

app.patch("/admin/contacts/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const { status } = await c.req.json();
    const existing = await kv.get(id, "Contacts");
    if (!existing) return c.json({ error: "Inquiry not found" }, 404);

    const updated = {
      ...existing,
      status: status || existing.status,
      updatedAt: new Date().toISOString(),
    };
    await kv.set(id, updated, "Contacts");
    return c.json({ success: true, inquiry: updated });
  } catch (e: any) {
    console.error("[API] Failed to update contact inquiry:", e.message);
    return c.json({ error: "Failed to update inquiry" }, 500);
  }
});

app.delete("/admin/contacts/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const existing = await kv.get(id, "Contacts");
    if (!existing) return c.json({ error: "Inquiry not found" }, 404);
    await kv.del(id, "Contacts");
    return c.json({ success: true });
  } catch (e: any) {
    console.error("[API] Failed to delete contact inquiry:", e.message);
    return c.json({ error: "Failed to delete inquiry" }, 500);
  }
});

// admin users list (requires admin role)
app.get('/admin/users', async (c) => {
  // Auth check removed for development; endpoint returns all users
  try {
    // Query all user documents - they are stored with id pattern "user:*" and have email field
    const querySpec = {
      query: "SELECT * FROM c WHERE STARTSWITH(c.id, 'user:') AND IS_DEFINED(c.email)"
    };
    let users = await kv.query(querySpec, "Users");
    
    if (!Array.isArray(users)) {
      console.warn('[API] Query returned non-array result:', typeof users);
      // Fallback: try broader query
      users = await kv.query({ query: "SELECT * FROM c" }, "Users");
      users = users.filter((u: any) => u.email && u.displayName);
    }
    
    console.log(`[API] Found ${users?.length || 0} users in database`);
    
    if (!Array.isArray(users) || users.length === 0) {
      console.log('[API] No users found or query returned empty');
      return c.json([]);
    }
    
    const safeUsers = users.map((u: any) => {
      const { password, ...rest } = u;
      return rest;
    });
    
    return c.json(safeUsers);
  } catch (e: any) {
    console.error('[API] Failed to fetch admin users:', e.message, e.stack);
    return c.json([], 200); // Return empty array instead of error to prevent frontend issues
  }
});

// Serve static files from the 'dist' directory (after API routes)

// Delete user (admin only)
app.delete('/admin/users/:id', auth, async (c) => {
  const requester = c.var.user;
  const profile = await kv.get(getUserKey(requester.id), 'Users');
  if (!profile || profile.role !== 'admin') return c.json({ error: 'Forbidden' }, 403);
  const id = c.req.param('id');
  const target = await kv.get(getUserKey(id), 'Users');
  if (target) {
    await kv.del(getUserKey(id), 'Users');
    if (target.email) {
      await kv.del(`user_email:${target.email}`, 'Users');
    }
  }
  return c.json({ success: true });
});

// Block/unblock user (admin only)
app.post('/admin/users/:id/block', auth, async (c) => {
  const requester = c.var.user;
  const profile = await kv.get(getUserKey(requester.id), 'Users');
  if (!profile || profile.role !== 'admin') return c.json({ error: 'Forbidden' }, 403);
  const id = c.req.param('id');
  const { blocked } = await c.req.json();
  const target = await kv.get(getUserKey(id), 'Users');
  if (!target) return c.json({ error: 'User not found' }, 404);
  await kv.set(getUserKey(id), { ...target, blocked }, 'Users');
  return c.json({ success: true });
});

// Update user (admin only)
app.put('/admin/users/:id', auth, async (c) => {
  const requester = c.var.user;
  const profile = await kv.get(getUserKey(requester.id), 'Users');
  if (!profile || profile.role !== 'admin') return c.json({ error: 'Forbidden' }, 403);
  const id = c.req.param('id');
  const data = await c.req.json();
  const existing = await kv.get(getUserKey(id), 'Users');
  if (!existing) return c.json({ error: 'User not found' }, 404);
  const updated = { ...existing, ...data, updatedAt: new Date().toISOString() };
  await kv.set(getUserKey(id), updated, 'Users');
  return c.json({ success: true, user: updated });
});

// App Version & Update API
app.get('/api/app-version', (c) => {
  return c.json({
    version: '1.0.1',
    url: '/downloads/app.apk',
    releaseNotes: 'Includes the latest features, security improvements, and geocoding bug fixes.'
  });
});

// App APK Download Endpoint
app.get('/downloads/app.apk', async (c) => {
  try {
    const apkPath = join(process.cwd(), 'app-release.apk');
    const data = await readFile(apkPath);
    return c.body(data, 200, {
      'Content-Type': 'application/vnd.android.package-archive',
      'Content-Disposition': 'attachment; filename="LendingApp.apk"'
    });
  } catch (err) {
    return c.text('APK file not found. Please upload the "app-release.apk" to the server root directory.', 404);
  }
});

app.use('/*', serveStatic({ root: './dist' }));
app.use('/*', serveStatic({ root: './dist' }));

// Fallback to index.html for SPA routing
app.get('*', async (c) => {
  try {
    const html = await readFile(join(process.cwd(), 'dist', 'index.html'), 'utf-8');
    return c.html(html);
  } catch (err) {
    return c.text('Not Found', 404);
  }
});

const port = process.env.PORT ? parseInt(process.env.PORT) : 8000;
console.log(`Server is running on port ${port}`);

serve({
  fetch: app.fetch,
  port,
});
