const { supabase } = require('../lib/supabase');
const { verifyPassword, generateToken } = require('../lib/auth');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { login, password } = req.body || {};

    if (!login || !password) {
      return res.status(400).json({ error: 'Please enter your username/email and password.' });
    }

    if (!supabase) {
      return res.status(500).json({ error: 'Database service is not configured yet.' });
    }

    const cleanLogin = login.trim().toLowerCase();

    // Query user by email OR username
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .or(`email.eq.${cleanLogin},username.eq.${cleanLogin}`)
      .single();

    if (error || !user) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    const isValid = verifyPassword(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        username: user.username,
        voice_type: user.voice_type,
        must_change_password: user.must_change_password,
        role: user.role
      }
    });

  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error during login.' });
  }
};
