const { supabase } = require('../lib/supabase');
const { verifyToken } = require('../lib/auth');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/, '');
  const decoded = verifyToken(token);

  if (!decoded) {
    return res.status(401).json({ error: 'Unauthorized: Session invalid or expired.' });
  }

  if (!supabase) {
    return res.status(200).json({ user: decoded });
  }

  const { data: user, error } = await supabase
    .from('users')
    .select('id, full_name, email, username, voice_type, must_change_password, role, created_at')
    .eq('id', decoded.id)
    .single();

  if (error || !user) {
    return res.status(404).json({ error: 'User profile not found.' });
  }

  return res.status(200).json({ user });
};
