import { NextResponse } from "next/server";
import { requireRoleApi } from "../lib/auth/server";

interface TgChat {
  id: number;
  type: string;
  title?: string;
  first_name?: string;
  username?: string;
}
interface TgUpdate {
  message?: { chat: TgChat };
  my_chat_member?: { chat: TgChat };
}

/**
 * Helps the tech admin finish Telegram setup: confirms the bot token works and lists chats that
 * recently messaged the bot, so the right TELEGRAM_CHAT_ID can be copied. Never returns the token.
 */
export async function POST() {
  const auth = await requireRoleApi("admin");
  if (auth instanceof NextResponse) return auth;

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return NextResponse.json(
      { error: "TELEGRAM_BOT_TOKEN is not set in the environment." },
      { status: 400 },
    );
  }
  const call = async (method: string) => {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    return (await res.json()) as {
      ok: boolean;
      result?: unknown;
      description?: string;
    };
  };

  try {
    const me = await call("getMe");
    if (!me.ok)
      return NextResponse.json(
        { error: "Telegram rejected the bot token. Check TELEGRAM_BOT_TOKEN." },
        { status: 400 },
      );
    const updates = await call("getUpdates");
    const seen = new Map<number, string>();
    for (const u of (updates.result as TgUpdate[] | undefined) ?? []) {
      const chat = u.message?.chat ?? u.my_chat_member?.chat;
      if (chat)
        seen.set(
          chat.id,
          chat.title ?? chat.first_name ?? chat.username ?? chat.type,
        );
    }
    return NextResponse.json({
      bot: (me.result as { username?: string }).username,
      configuredChatId: process.env.TELEGRAM_CHAT_ID ?? null,
      chats: [...seen].map(([id, name]) => ({ id: String(id), name })),
    });
  } catch {
    return NextResponse.json(
      { error: "Could not reach Telegram. Try again." },
      { status: 502 },
    );
  }
}
