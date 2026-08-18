const { supabase } = require('../lib/supabase');
const { editTelegramMessage, answerCallbackQuery, sendTelegramMessage } = require('../lib/telegram');
const { hashPassword } = require('../lib/auth');
const { sendApprovalEmail, sendRejectionEmail } = require('../lib/email');

function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `Sing#${rand}`;
}

function generateUsername(fullName) {
  const cleaned = fullName.toLowerCase().replace(/[^a-z0-9]/g, '');
  const randNum = Math.floor(100 + Math.random() * 900);
  return `${cleaned.slice(0, 8)}${randNum}`;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(200).send('Telegram Webhook Active');
  }

  const update = req.body || {};

  try {
    // 1. Handle Callback Queries (Approve / Reject Buttons)
    if (update.callback_query) {
      const cb = update.callback_query;
      const data = cb.data || '';
      const [action, regId] = data.split(':');
      const chatId = cb.message.chat.id;
      const messageId = cb.message.message_id;

      let reg = null;

      if (supabase) {
        const { data: foundReg } = await supabase
          .from('registrations')
          .select('*')
          .eq('id', regId)
          .single();
        reg = foundReg;
      }

      if (!reg) {
        await answerCallbackQuery(cb.id, 'Registration record not found or already processed.', true);
        return res.status(200).json({ ok: true });
      }

      if (reg.status !== 'pending') {
        await answerCallbackQuery(cb.id, `This registration is already ${reg.status.toUpperCase()}.`, true);
        return res.status(200).json({ ok: true });
      }

      if (action === 'approve') {
        const tempPassword = generateTempPassword();
        const username = generateUsername(reg.full_name);
        const hashedPassword = hashPassword(tempPassword);

        let userCreated = false;

        if (supabase) {
          // Check if user already exists
          const { data: existingUser } = await supabase
            .from('users')
            .select('id')
            .eq('email', reg.email)
            .single();

          if (!existingUser) {
            const { error: userErr } = await supabase
              .from('users')
              .insert([
                {
                  registration_id: reg.id,
                  full_name: reg.full_name,
                  email: reg.email,
                  username: username,
                  password_hash: hashedPassword,
                  voice_type: reg.voice_type,
                  must_change_password: true,
                  role: 'member'
                }
              ]);
            if (!userErr) userCreated = true;
          }

          // Update registration status
          await supabase
            .from('registrations')
            .update({ status: 'approved' })
            .eq('id', reg.id);
        }

        // Send Email
        await sendApprovalEmail({
          toEmail: reg.email,
          fullName: reg.full_name,
          username: username,
          tempPassword: tempPassword,
          voiceType: reg.voice_type
        });

        // Edit Telegram message
        const updatedText = `
? <b>APPROVED & ACCOUNT ISSUED</b>
?????????????????????
?? <b>Name:</b> ${reg.full_name}
?? <b>Email:</b> <code>${reg.email}</code>
?? <b>Section:</b> <b>${reg.voice_type}</b>
?? <b>Username:</b> <code>${username}</code>
?? <b>Temp Password:</b> <code>${tempPassword}</code>
? <b>Approved at:</b> ${new Date().toLocaleString()}
?????????????????????
<i>Credentials dispatched to member via email.</i>
`;
        await editTelegramMessage(chatId, messageId, updatedText);
        await answerCallbackQuery(cb.id, `? Approved ${reg.full_name}! Account created.`);

      } else if (action === 'reject') {
        if (supabase) {
          await supabase
            .from('registrations')
            .update({ status: 'rejected' })
            .eq('id', reg.id);
        }

        await sendRejectionEmail({
          toEmail: reg.email,
          fullName: reg.full_name
        });

        const updatedText = `
? <b>REGISTRATION REJECTED</b>
?????????????????????
?? <b>Name:</b> ${reg.full_name}
?? <b>Email:</b> <code>${reg.email}</code>
?? <b>Section:</b> ${reg.voice_type}
? <b>Rejected at:</b> ${new Date().toLocaleString()}
?????????????????????
<i>Notification sent to applicant.</i>
`;
        await editTelegramMessage(chatId, messageId, updatedText);
        await answerCallbackQuery(cb.id, `? Rejected registration for ${reg.full_name}.`);
      }

      return res.status(200).json({ ok: true });
    }

    // 2. Handle Text Commands in Telegram Group
    if (update.message && update.message.text) {
      const msg = update.message;
      const text = msg.text.trim();
      const chatId = msg.chat.id;

      // /setup command: Link this group to receive registrations
      if (text.startsWith('/setup') || text.startsWith('/start')) {
        if (supabase) {
          await supabase
            .from('settings')
            .upsert({ key: 'telegram_chat_id', value: String(chatId), updated_at: new Date().toISOString() });
        }

        const reply = `
?? <b>EKLEKTOS CHOIR ADMIN BOT READY!</b> ??
?????????????????????
? <b>Group Connected:</b> <code>${chatId}</code>
Notifications for new member registrations will now arrive in this chat.

<b>Available Commands:</b>
• <code>/pending</code> — View pending auditions
• <code>/members</code> — List active choir members
• <code>/songs add [Title] | [Lyrics]</code> — Add song & lyrics
• <code>/songs list</code> — View repertoire library
• <code>/help</code> — Show this guide
`;
        await sendTelegramMessage(chatId, reply);
        return res.status(200).json({ ok: true });
      }

      // /pending command
      if (text.startsWith('/pending')) {
        if (!supabase) {
          await sendTelegramMessage(chatId, '?? Database connection pending configuration.');
          return res.status(200).json({ ok: true });
        }

        const { data: pendings } = await supabase
          .from('registrations')
          .select('*')
          .eq('status', 'pending')
          .order('created_at', { ascending: false })
          .limit(10);

        if (!pendings || pendings.length === 0) {
          await sendTelegramMessage(chatId, '? <b>No pending registrations!</b> All caught up.');
        } else {
          let reply = `?? <b>PENDING AUDITIONS (${pendings.length}):</b>\n\n`;
          pendings.forEach((p, idx) => {
            reply += `${idx + 1}. <b>${p.full_name}</b> (${p.voice_type})\n   ?? <code>${p.email}</code>\n`;
          });
          reply += `\n<i>Review them from their registration cards above!</i>`;
          await sendTelegramMessage(chatId, reply);
        }
        return res.status(200).json({ ok: true });
      }

      // /members command
      if (text.startsWith('/members')) {
        if (!supabase) {
          await sendTelegramMessage(chatId, '?? Database connection pending configuration.');
          return res.status(200).json({ ok: true });
        }

        const { data: members } = await supabase
          .from('users')
          .select('full_name, voice_type, email, username')
          .order('voice_type', { ascending: true });

        if (!members || members.length === 0) {
          await sendTelegramMessage(chatId, '?? No approved members yet in the choir directory.');
        } else {
          let reply = `?? <b>EKLEKTOS CHOIR ROSTER (${members.length} Members):</b>\n?????????????????????\n`;
          const groups = {};
          members.forEach(m => {
            if (!groups[m.voice_type]) groups[m.voice_type] = [];
            groups[m.voice_type].push(m);
          });

          for (const [voice, list] of Object.entries(groups)) {
            reply += `\n?? <b>${voice.toUpperCase()} (${list.length}):</b>\n`;
            list.forEach(m => {
              reply += ` • <b>${m.full_name}</b> (@${m.username})\n`;
            });
          }
          await sendTelegramMessage(chatId, reply);
        }
        return res.status(200).json({ ok: true });
      }

      // /songs add [Title] | [Lyrics]
      if (text.startsWith('/songs add')) {
        const payload = text.replace('/songs add', '').trim();
        const parts = payload.split('|');

        if (parts.length < 2) {
          await sendTelegramMessage(chatId, '?? <b>Format:</b> <code>/songs add [Title] | [Lyrics]</code>\nExample: <code>/songs add Total Praise | Lord I will lift...</code>');
          return res.status(200).json({ ok: true });
        }

        const title = parts[0].trim();
        const lyrics = parts.slice(1).join('|').trim();

        if (supabase) {
          const { error } = await supabase
            .from('songs')
            .insert([{ title, lyrics }]);

          if (error) {
            await sendTelegramMessage(chatId, `? Failed to save song: ${error.message}`);
          } else {
            await sendTelegramMessage(chatId, `?? <b>Song Added to Member Repertoire!</b>\n\n?? <b>Title:</b> ${title}\n?? <b>Lyrics preview:</b>\n<i>${lyrics.slice(0, 100)}...</i>`);
          }
        }
        return res.status(200).json({ ok: true });
      }

      // /songs list
      if (text.startsWith('/songs list') || text === '/songs') {
        if (!supabase) {
          await sendTelegramMessage(chatId, '?? Database connection pending configuration.');
          return res.status(200).json({ ok: true });
        }

        const { data: songList } = await supabase
          .from('songs')
          .select('title, category, key_signature')
          .order('created_at', { ascending: false });

        if (!songList || songList.length === 0) {
          await sendTelegramMessage(chatId, '?? Repertoire is empty. Add songs using <code>/songs add Title | Lyrics</code>');
        } else {
          let reply = `?? <b>CHOIR REPERTOIRE LIBRARY (${songList.length}):</b>\n\n`;
          songList.forEach((s, i) => {
            reply += `${i + 1}. <b>${s.title}</b> — <i>${s.category || 'General'}</i> (${s.key_signature || 'Key: N/A'})\n`;
          });
          await sendTelegramMessage(chatId, reply);
        }
        return res.status(200).json({ ok: true });
      }
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Webhook execution error:', err);
    return res.status(200).json({ ok: true });
  }
};
