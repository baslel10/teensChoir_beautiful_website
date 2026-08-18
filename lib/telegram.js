const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '8726774725:AAH88qNjjyFIO78omDicqBFImOwKjyF19ks';
const BASE_URL = `https://api.telegram.org/bot${'8726774725:AAH88qNjjyFIO78omDicqBFImOwKjyF19ks'}`;

async function sendTelegramMessage(chatId, text, replyMarkup = null) {
  if (!chatId) {
    console.error('❌ Cannot send Telegram message: missing chatId');
    return null;
  }
  
  const payload = {
    chat_id: chatId,
    text: text,
    parse_mode: 'HTML'
  };

  if (replyMarkup) {
    payload.reply_markup = replyMarkup;
  }

  try {
    const res = await fetch(`${BASE_URL}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!data.ok) {
      console.error(`❌ Telegram sendMessage failed: ${data.description}`);
    }
    return data;
  } catch (err) {
    console.error('❌ Telegram sendMessage error:', err);
    return null;
  }
}

async function editTelegramMessage(chatId, messageId, text, replyMarkup = null) {
  const payload = {
    chat_id: chatId,
    message_id: messageId,
    text: text,
    parse_mode: 'HTML'
  };

  if (replyMarkup) {
    payload.reply_markup = replyMarkup;
  }

  try {
    const res = await fetch(`${BASE_URL}/editMessageText`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!data.ok) {
      console.error(`❌ Telegram editMessageText failed: ${data.description}`);
    }
    return data;
  } catch (err) {
    console.error('❌ Telegram editMessageText error:', err);
    return null;
  }
}

async function answerCallbackQuery(callbackQueryId, text = '', showAlert = false) {
  try {
    const res = await fetch(`${BASE_URL}/answerCallbackQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        callback_query_id: callbackQueryId,
        text: text,
        show_alert: showAlert
      })
    });

    const data = await res.json();
    if (!data.ok) {
      console.error(`❌ Telegram answerCallbackQuery failed: ${data.description}`);
    }
    return data;
  } catch (err) {
    console.error('❌ Telegram answerCallbackQuery error:', err);
    return null;
  }
}

module.exports = {
  sendTelegramMessage,
  editTelegramMessage,
  answerCallbackQuery,
  BOT_TOKEN
};