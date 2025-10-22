// Vercel Serverless Function: Insert uploaded document and trigger AI processing via Supabase Edge Function
// Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '20mb',
    },
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
      res.status(500).json({ error: 'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY' });
      return;
    }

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
    } = req.body || {};

    if (!title || !file_path || !file_size || !extracted_text) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    const resp = await fetch(`${SUPABASE_URL}/rest/v1/documents`, {
      method: 'POST',
      headers: {
        apikey: SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        title,
        file_path,
        file_size,
        uploaded_by: uploaded_by || null,
        is_admin_upload: !!is_admin_upload,
        user_type: user_type || (is_admin_upload ? 'admin' : 'guest'),
        verified: !!is_admin_upload,
        extracted_text,
        college: college || null,
        subject: subject || null,
      }),
    });
    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(text || 'Failed to insert document');
    }
    const [document] = await resp.json();

    const aiResp = await fetch(`${SUPABASE_URL}/functions/v1/process-document`, {
      method: 'POST',
      headers: {
        apikey: SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ extractedText: (extracted_text || '').slice(0, 4000), documentId: document.id }),
    });
    if (!aiResp.ok) {
      const text = await aiResp.text();
      throw new Error(text || 'AI processing failed');
    }
    const aiResults = await aiResp.json();

    const aiInsert = await fetch(`${SUPABASE_URL}/rest/v1/ai_results`, {
      method: 'POST',
      headers: {
        apikey: SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        document_id: document.id,
        summary: aiResults.summary,
        faqs: aiResults.faqs,
        flowchart: aiResults.flowchart,
      }),
    });
    if (!aiInsert.ok) {
      const text = await aiInsert.text();
      throw new Error(text || 'Failed to insert ai_results');
    }

    res.status(200).json({ ok: true, documentId: document.id });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e?.message || 'Unknown error' });
  }
}
