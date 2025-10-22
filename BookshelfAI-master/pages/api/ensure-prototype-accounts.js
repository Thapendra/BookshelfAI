// Server-only API route to ensure demo guest/admin accounts exist.
// Uses SUPABASE_SERVICE_ROLE_KEY; do not expose to client bundles.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
      return res.status(500).json({ error: 'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY' });
    }

    const GUEST_EMAIL = process.env.GUEST_EMAIL || 'guest@gmail.com';
    const GUEST_PASSWORD = process.env.GUEST_PASSWORD || 'guest123';
    const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@iiit.ac.in';
    const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
    const ADMIN_COLLEGE = process.env.ADMIN_COLLEGE || 'IIIT Hyderabad';

    // Helper to find user by email via Admin REST API
    async function getUserIdByEmail(email) {
      const resp = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?email=${encodeURIComponent(email)}` ,{
        method: 'GET',
        headers: {
          'apikey': SERVICE_ROLE_KEY,
          'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
          'Content-Type': 'application/json',
        },
      });
      if (!resp.ok) return null;
      const users = await resp.json();
      if (Array.isArray(users) && users.length > 0) return users[0].id;
      return null;
    }

    async function createOrUpdateUser({ email, password, displayName, roles, college }) {
      const userId = await getUserIdByEmail(email);
      if (!userId) {
        const resp = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
          method: 'POST',
          headers: {
            'apikey': SERVICE_ROLE_KEY,
            'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email,
            password,
            email_confirm: true,
            user_metadata: {
              full_name: displayName,
              display_name: displayName,
              college: college || null,
            },
            app_metadata: { roles },
          }),
        });
        if (!resp.ok) {
          const text = await resp.text();
          throw new Error(text || 'Failed to create user');
        }
        const data = await resp.json();
        return data.user?.id;
      } else {
        const resp = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
          method: 'PUT',
          headers: {
            'apikey': SERVICE_ROLE_KEY,
            'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            password,
            email_confirm: true,
            user_metadata: {
              full_name: displayName,
              display_name: displayName,
              college: college || null,
            },
            app_metadata: { roles },
          }),
        });
        if (!resp.ok) {
          const text = await resp.text();
          throw new Error(text || 'Failed to update user');
        }
        return userId;
      }
    }

    const guestId = await createOrUpdateUser({
      email: GUEST_EMAIL,
      password: GUEST_PASSWORD,
      displayName: 'Guest',
      roles: ['guest'],
    });

    const adminId = await createOrUpdateUser({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      displayName: 'IIIT Admin',
      roles: ['admin'],
      college: ADMIN_COLLEGE,
    });

    // Upsert profiles via service role PostgREST
    const profileUpsert = async (userId, fullName) => {
      const resp = await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
        method: 'POST',
        headers: {
          'apikey': SERVICE_ROLE_KEY,
          'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
          'Content-Type': 'application/json',
          'Prefer': 'resolution=merge-duplicates',
        },
        body: JSON.stringify({ user_id: userId, full_name: fullName }),
      });
      if (!resp.ok) {
        const text = await resp.text();
        console.warn('profiles upsert warning:', text);
      }
    };

    if (guestId) await profileUpsert(guestId, 'Guest');
    if (adminId) await profileUpsert(adminId, 'IIIT Admin');

    console.log('Prototype accounts ensured');
    return res.status(200).json({ ok: true, guestId, adminId });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e?.message || 'Unknown error' });
  }
}
