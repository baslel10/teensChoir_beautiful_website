const { supabase } = require('../lib/supabase');
const { verifyToken, hashPassword, generateToken } = require('../lib/auth');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/, '');
  const decoded = verifyToken(token);

  if (!decoded) {
    return res.status(401).json({ error: 'Unauthorized: Session invalid or expired.' });
  }

  const { new_password } = req.body || {};
  if (!new_password || new_password.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
  }

  if (!supabase) {
    return res.status(500).json({ error: 'Database service is not configured yet.' });
  }

  try {
    const newHash = hashPassword(new_password);

    const { data: updatedUser, error } = await supabase
      .from('users')
      .update({
        password_hash: newHash,
        must_change_password: false
      })
      .eq('id', decoded.id)
      .select()
      .single();

    if (error || !updatedUser) {
      return res.status(500).json({ error: 'Failed to update password.' });
    }

    const freshToken = generateToken(updatedUser);

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully!',
      token: freshToken,
      must_change_password: false
    });

  } catch (err) {
    console.error('Password change error:', err);
    return res.status(500).json({ error: 'Internal server error updating password.' });
  }
};
