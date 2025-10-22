// @ts-nocheck
import { serve } from "https://deno.land/std@0.202.0/http/server.ts";

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
      return new Response(JSON.stringify({ error: "Missing SUPABASE_URL or SERVICE_ROLE_KEY" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const {
      title,
      file_path,
      file_size,
      uploaded_by,
      is_admin_upload,
      user_type,
      college,
      subject,
      extracted_text,
    } = body || {};

    if (!title || !file_path || !file_size || !extracted_text) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Insert document via PostgREST with service role
    const ins = await fetch(`${SUPABASE_URL}/rest/v1/documents`, {
      method: "POST",
      headers: {
        "apikey": SERVICE_ROLE_KEY,
        "Authorization": `Bearer ${SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
        "Prefer": "return=representation",
      },
      body: JSON.stringify({
        title,
        file_path,
        file_size,
        uploaded_by: uploaded_by || null,
        is_admin_upload: !!is_admin_upload,
        user_type: user_type || (is_admin_upload ? "admin" : "guest"),
        verified: !!is_admin_upload,
        extracted_text,
        college: college || null,
        subject: subject || null,
      }),
    });
    if (!ins.ok) {
      const text = await ins.text();
      return new Response(JSON.stringify({ error: text || "Failed to insert document" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
    const [document] = await ins.json();

    // Call existing process-document function with service role
    const ai = await fetch(`${SUPABASE_URL}/functions/v1/process-document`, {
      method: "POST",
      headers: {
        "apikey": SERVICE_ROLE_KEY,
        "Authorization": `Bearer ${SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ extractedText: (extracted_text || '').slice(0, 4000), documentId: document.id }),
    });
    if (!ai.ok) {
      const text = await ai.text();
      return new Response(JSON.stringify({ error: text || "AI processing failed" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
    const aiResults = await ai.json();

    // Insert AI results
    const resAI = await fetch(`${SUPABASE_URL}/rest/v1/ai_results`, {
      method: "POST",
      headers: {
        "apikey": SERVICE_ROLE_KEY,
        "Authorization": `Bearer ${SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        document_id: document.id,
        summary: aiResults.summary,
        faqs: aiResults.faqs,
        flowchart: aiResults.flowchart,
      }),
    });
    if (!resAI.ok) {
      const text = await resAI.text();
      return new Response(JSON.stringify({ error: text || "Failed to insert ai_results" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true, documentId: document.id }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e?.message || "Unknown error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
