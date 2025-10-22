// @ts-nocheck
import { serve } from "https://deno.land/std@0.202.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.2";

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    let body: any = {};
    try { body = await req.json(); } catch {}
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
      return new Response(JSON.stringify({ error: "Missing SUPABASE_URL or SERVICE_ROLE_KEY" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Defaults, override with env
    const GUEST_EMAIL = Deno.env.get("GUEST_EMAIL") || "guest@gmail.com";
    const GUEST_PASSWORD = Deno.env.get("GUEST_PASSWORD") || "guest123";
  const ADMIN_EMAIL = Deno.env.get("ADMIN_EMAIL") || "admin@iiit.ac.in";
  const ADMIN_PASSWORD = Deno.env.get("ADMIN_PASSWORD") || "admin123";
  const ADMIN_COLLEGE = Deno.env.get("ADMIN_COLLEGE") || "IIIT Hyderabad";
  const SUPER_EMAIL = body?.superEmail || Deno.env.get("SUPER_ADMIN_EMAIL") || "admin@college.in";
  const SUPER_PASSWORD = body?.superPassword || Deno.env.get("SUPER_ADMIN_PASSWORD") || "college123";
  const SUPER_COLLEGE = body?.college || Deno.env.get("SUPER_ADMIN_COLLEGE") || ADMIN_COLLEGE;

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    async function getUserIdByEmail(email: string): Promise<string | null> {
      const mgmtUrl = `${SUPABASE_URL}/auth/v1/admin/users?email=${encodeURIComponent(email)}`;
      const res = await fetch(mgmtUrl, {
        method: "GET",
        headers: {
          "apikey": SERVICE_ROLE_KEY,
          "Authorization": `Bearer ${SERVICE_ROLE_KEY}`,
          "Content-Type": "application/json",
        },
      });
      if (!res.ok) return null;
      const users = await res.json();
      if (Array.isArray(users) && users.length > 0) return users[0].id as string;
      return null;
    }

    async function ensureUser(opts: {
      email: string;
      password: string;
      displayName: string;
      roles: string[];
      college?: string | null;
    }): Promise<string> {
      let userId = await getUserIdByEmail(opts.email);
      if (!userId) {
        const { data, error } = await admin.auth.admin.createUser({
          email: opts.email,
          password: opts.password,
          email_confirm: true,
          user_metadata: {
            full_name: opts.displayName,
            display_name: opts.displayName,
            college: opts.college ?? null,
          },
          app_metadata: {
            roles: opts.roles,
          } as any,
        } as any);
        if (error) throw error;
        userId = data.user?.id as string;
      } else {
        const { error: upErr } = await admin.auth.admin.updateUserById(userId, {
          password: opts.password,
          user_metadata: {
            full_name: opts.displayName,
            display_name: opts.displayName,
            college: opts.college ?? null,
          },
          app_metadata: {
            roles: opts.roles,
          } as any,
        } as any);
        if (upErr) throw upErr;
      }

      // Upsert profile
      if (userId) {
        const { error: profileErr } = await admin
          .from("profiles")
          .upsert({ user_id: userId, full_name: opts.displayName }, { onConflict: "user_id" });
        if (profileErr) console.error("profiles upsert error", profileErr);
      }
      return userId!;
    }

    const guestId = await ensureUser({
      email: GUEST_EMAIL,
      password: GUEST_PASSWORD,
      displayName: "Guest",
      roles: ["guest"],
      college: null,
    });

    const adminId = await ensureUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      displayName: "IIIT Admin",
      roles: ["admin"],
      college: ADMIN_COLLEGE,
    });

    // Ensure super admin as well
    const superAdminId = await ensureUser({
      email: SUPER_EMAIL,
      password: SUPER_PASSWORD,
      displayName: "Super Admin",
      roles: ["admin"],
      college: SUPER_COLLEGE,
    });

  console.log("Prototype accounts ensured", { guestId, adminId, superAdminId });

  return new Response(JSON.stringify({ ok: true, guestId, adminId, superAdminId }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: e?.message || "Unknown error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
