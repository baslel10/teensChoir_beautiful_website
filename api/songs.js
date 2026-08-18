const { supabase } = require('../lib/supabase');
const { verifyToken } = require('../lib/auth');
const { sendTelegramMessage } = require('../lib/telegram');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/, '');
  const decoded = verifyToken(token);

  if (!decoded) {
    return res.status(401).json({ error: 'Unauthorized: Please log in to access choir repertoire.' });
  }

  if (req.method === 'GET') {
    if (!supabase) {
      // Return sample repertoire if DB not connected
      return res.status(200).json({
        songs: [
          {
            id: 'sample-1',
            title: 'Total Praise',
            category: 'Worship Anthem',
            key_signature: 'Db Major',
            tempo: 'Slow / Majestic',
            lyrics: 'Lord, I will lift mine eyes unto the hills\nFrom whence cometh my help\nMy help cometh from the Lord\nThe Lord which made heaven and earth.\n\nYou are the strength of my life\nI lift my hands in total praise to You.\nAmen, Amen, Amen...'
          },
          {
            id: 'sample-2',
            title: 'Hallelujah Chorus',
            category: 'Classical / Sacred',
            key_signature: 'D Major',
            tempo: 'Allegro',
            lyrics: 'Hallelujah! Hallelujah! Hallelujah! Hallelujah! Hallelujah!\nFor the Lord God Omnipotent reigneth.\nThe kingdom of this world\nIs become the kingdom of our Lord,\nAnd of His Christ;\nAnd He shall reign for ever and ever,\nKing of Kings, and Lord of Lords!\nHallelujah!'
          }
        ]
      });
    }

    const { data: songs, error } = await supabase
      .from('songs')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ error: 'Failed to fetch repertoire.' });
    }

    return res.status(200).json({ songs });
  }

  if (req.method === 'POST') {
    if (decoded.role !== 'admin' && decoded.role !== 'director') {
      return res.status(403).json({ error: 'Forbidden: Only choir directors can add songs.' });
    }

    const { title, lyrics, category, key_signature, tempo, chatId } = req.body || {};
    if (!title || !lyrics) {
      return res.status(400).json({ error: 'Title and lyrics are required.' });
    }

    if (!supabase) {
      return res.status(500).json({ error: 'Database service not configured.' });
    }

    const { data: newSong, error } = await supabase
      .from('songs')
      .insert([{ title, lyrics, category, key_signature, tempo }])
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: 'Failed to add song.' });
    }

    // Send notification to Telegram bot
    const targetChatId = chatId || process.env.TELEGRAM_CHAT_ID;
    if (targetChatId) {
      const message = `🎵 <b>New Choir Song Added!</b>\n\n<b>Title:</b> ${title}\n<b>Category:</b> ${category || 'N/A'}\n<b>Key:</b> ${key_signature || 'N/A'}\n<b>Tempo:</b> ${tempo || 'N/A'}\n<b>Added By:</b> ${decoded.username || 'Director'}`;
      await sendTelegramMessage(targetChatId, message);
    }

    return res.status(201).json({ success: true, song: newSong });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};