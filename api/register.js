const { supabase } = require('../lib/supabase');
const { sendTelegramMessage } = require('../lib/telegram');

module.exports = async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { full_name, email, voice_type } = req.body || {};

    if (!full_name || !email || !voice_type) {
      return res.status(400).json({ error: 'Please provide full_name, email, and voice_type.' });
    }

    const validVoices = ['Soprano', 'Alto', 'Tenor', 'Bass'];
    if (!validVoices.includes(voice_type)) {
      return res.status(400).json({ error: 'Invalid voice type. Must be Soprano, Alto, Tenor, or Bass.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = full_name.trim();

    let regId = 'local-' + Date.now();

    // Check Supabase if configured
    if (supabase) {
      const { data: existing } = await supabase
        .from('registrations')
        .select('id, status')
        .eq('email', cleanEmail)
        .single();

      if (existing && existing.status === 'pending') {
        return res.status(400).json({ error: 'A pending application already exists for this email address.' });
      }

      const { data, error } = await supabase
        .from('registrations')
        .insert([
          {
            full_name: cleanName,
            email: cleanEmail,
            voice_type: voice_type,
            status: 'pending'
          }
        ])
        .select()
        .single();

      if (error) {
        console.error('Supabase insert error:', error);
      } else if (data) {
        regId = data.id;
      }
    }

    // Determine Telegram Chat ID to notify
    let chatId = process.env.TELEGRAM_CHAT_ID;

    // If chat ID not in env, check DB settings
    if (!chatId && supabase) {
      const { data: setting } = await supabase
        .from('settings')
        .select('value')
        .eq('key', 'telegram_chat_id')
        .single();
      if (setting) chatId = setting.value;
    }

    // Send Telegram Notification with Inline Buttons
    const telegramText = `🎵 <b>NEW AUDITION REGISTRATION</b> 🎵\n` +
                         `-----------------------------------\n` +
                         `👤 <b>Name:</b> ${cleanName}\n` +
                         `📧 <b>Email:</b> <code>${cleanEmail}</code>\n` +
                         `🎼 <b>Voice Section:</b> <b>${voice_type}</b>\n` +
                         `📅 <b>Date:</b> ${new Date().toLocaleString()}\n` +
                         `🆔 <b>Ref:</b> <code>${regId}</code>\n` +
                         `-----------------------------------\n` +
                         `<i>Click below to review and approve/decline this candidate:</i>`;

    // Updated callback_data format to match api/webhook.js parser
    const inlineKeyboard = {
      inline_keyboard: [
        [
          { text: '✅ Approve & Issue Account', callback_data: `approve_${regId}` },
          { text: '❌ Decline', callback_data: `decline_${regId}` }
        ]
      ]
    };

    if (chatId) {
      const tgRes = await sendTelegramMessage(chatId, telegramText, inlineKeyboard);
      if (tgRes && tgRes.result && supabase) {
        // Save message ID to update later
        await supabase
          .from('registrations')
          .update({ telegram_message_id: tgRes.result.message_id, telegram_chat_id: String(chatId) })
          .eq('id', regId);
      }
    } else {
      console.log('⚠️ Telegram Chat ID not yet configured.');
    }

    return res.status(200).json({
      success: true,
      message: 'Registration received! Our choir directors will review your audition and send login credentials to your email upon approval.',
      registration_id: regId
    });

  } catch (err) {
    console.error('Registration handler error:', err);
    return res.status(500).json({ error: 'Server error processing registration.' });
  }
};