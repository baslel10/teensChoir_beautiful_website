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

  // --- GET METHOD: FETCH SONGS ---
  if (req.method === 'GET') {
    if (!supabase) {
      return res.status(200).json({
        songs: [
          {
            id: 'sample-1',
            title: 'Total Praise',
            category: 'Worship Anthem',
            key_signature: 'Db Major',
            tempo: 'Slow / Majestic',
            lyrics: 'Lord, I will lift mine eyes unto the hills...'
          },
          {
            id: 'sample-2',
            title: 'Hallelujah Chorus',
            category: 'Classical / Sacred',
            key_signature: 'D Major',
            tempo: 'Allegro',
            lyrics: 'Hallelujah! Hallelujah! Hallelujah!...'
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

  // --- POST METHOD: ADD SONG OR SUBMIT SONG REQUEST ---
  if (req.method === 'POST') {
    const { isRequest, title, lyrics, category, key_signature, tempo, details, chatId } = req.body || {};

    const targetChatId = chatId || process.env.TELEGRAM_CHAT_ID;

    // SCENARIO 1: MEMBER SONG REQUEST TO TELEGRAM BOT
    if (isRequest) {
      if (!title) {
        return res.status(400).json({ error: 'Song title is required for requests.' });
      }

      if (!targetChatId) {
        return res.status(500).json({ error: 'Telegram Chat ID is not configured.' });
      }

      const requesterName = decoded.username || decoded.email || 'Choir Member';
      const telegramMessage = `🎵 <b>New Song Request!</b>\n\n<b>Title:</b> ${title}\n<b>Requested By:</b> ${requesterName}\n<b>Category:</b> ${category || 'N/A'}\n<b>Details:</b> ${details || lyrics || 'None'}`;

      const telegramRes = await sendTelegramMessage(targetChatId, telegramMessage);

      if (!telegramRes || !telegramRes.ok) {
        return res.status(500).json({ error: 'Failed to send request to Telegram bot.' });
      }

      return res.status(200).json({ success: true, message: 'Song request sent successfully!' });
    }

    // SCENARIO 2: ADDING A SONG TO REPERTOIRE (DIRECTOR/ADMIN ONLY)
    if (decoded.role !== 'admin' && decoded.role !== 'director') {
      return res.status(403).json({ error: 'Forbidden: Only choir directors can add songs.' });
    }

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
      return res.status(500).json({ error: 'Failed to add song to database.' });
    }

    // Notify Telegram bot when a new song is added
    if (targetChatId) {
      const addedMessage = `🎵 <b>New Song Added to Repertoire!</b>\n\n<b>Title:</b> ${title}\n<b>Category:</b> ${category || 'N/A'}\n<b>Key:</b> ${key_signature || 'N/A'}`;
      await sendTelegramMessage(targetChatId, addedMessage);
    }

    return res.status(201).json({ success: true, song: newSong });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};