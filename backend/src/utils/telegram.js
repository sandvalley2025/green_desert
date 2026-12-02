import axios from "axios";
import { Settings } from "../modules/settings/settings.model.js";
import { decrypt } from "./crypto.js";

const api = (token, method) => `https://api.telegram.org/bot${token}/${method}`;

export async function getTelegramConfig() {
  const s = await Settings.getSingleton();
  return { ...s.telegram.toObject(), token: decrypt(s.telegram.botTokenEnc) };
}

function explain(e) {
  const d = e.response?.data;
  if (d?.description) return d.description;
  return e.message;
}

export async function sendTelegram(text, cfg) {
  const c = cfg || (await getTelegramConfig());
  if (!c.enabled || !c.token || !c.chatIds?.length) throw new Error("Telegram bot is not configured. Set it up in Dashboard → Settings → Telegram.");
  const results = await Promise.allSettled(
    c.chatIds.map((chat_id) =>
      axios.post(api(c.token, "sendMessage"), { chat_id, text, parse_mode: "HTML", disable_web_page_preview: true }, { timeout: 12000 }),
    ),
  );
  const failed = results.filter((r) => r.status === "rejected");
  if (failed.length === results.length) throw new Error(explain(failed[0].reason));
  return { sent: results.length - failed.length, failed: failed.length };
}

export async function telegramMe(token) {
  try {
    const { data } = await axios.get(api(token, "getMe"), { timeout: 10000 });
    return data.result;
  } catch (e) {
    throw new Error(explain(e));
  }
}

// Lists the chats that recently messaged the bot, so the admin can copy the chat id.
export async function telegramChats(token) {
  try {
    const { data } = await axios.get(api(token, "getUpdates"), { timeout: 10000, params: { limit: 100 } });
    const map = new Map();
    for (const u of data.result || []) {
      const chat = u.message?.chat || u.channel_post?.chat || u.my_chat_member?.chat;
      if (chat) map.set(String(chat.id), { id: String(chat.id), type: chat.type, title: chat.title || [chat.first_name, chat.last_name].filter(Boolean).join(" ") || chat.username || "" });
    }
    return [...map.values()];
  } catch (e) {
    throw new Error(explain(e));
  }
}

export const renderTemplate = (tpl, vars) => tpl.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => vars[k] ?? "");
