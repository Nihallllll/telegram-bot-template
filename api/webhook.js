// api/webhook.js
const { Telegraf } = require("telegraf");
const axios = require("axios");

// small escape for MarkdownV2 if you use it
function escapeMarkdown(text = "") {
  return String(text).replace(/([_*\[\]()~`>#+\-=|{}.!\\$])/g, "\\$1");
}

// create bot instance but DO NOT call bot.launch()
const bot = new Telegraf(process.env.BOT_TOKEN);

// register handlers (keep outside the handler so cold starts reuse them)
bot.start(ctx => ctx.reply("Hello. Use /coin SYMBOL"));
bot.command("coin", async ctx => {
  const text = ctx.message?.text || "";
  const parts = text.split(/\s+/);
  const symbolRaw = parts[1];
  if (!symbolRaw) return ctx.reply("Usage: /coin BTC");
  const symbol = symbolRaw.toUpperCase();
  try {
    const res = await axios.get(
      `https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?symbol=${symbol}`,
      { headers: { "X-CMC_PRO_API_KEY": process.env.CMC_API } }
    );
    const item = res.data.data?.[symbol];
    if (!item) return ctx.reply("Coin not found");
    const price = Number(item.quote.USD.price).toFixed(2);
    const message = `*${escapeMarkdown(item.name)} \\(${escapeMarkdown(item.symbol)}\\)*\nPrice: \\$${escapeMarkdown(price)}`;
    return ctx.replyWithMarkdownV2(message);
  } catch (e) {
    console.error("coin error", e?.response?.data || e);
    return ctx.reply("Failed to fetch price.");
  }
});

// Serverless export for Vercel
module.exports = async (req, res) => {
  // allow simple health check
  if (req.method === "GET") return res.status(200).send("ok");

  // check Telegram secret token header if provided
  const expected = process.env.WEBHOOK_SECRET; // set this in Vercel env
  if (expected) {
    const header = req.headers["x-telegram-bot-api-secret-token"];
    if (!header || header !== expected) return res.status(403).send("forbidden");
  }

  try {
    await bot.handleUpdate(req.body);
    return res.status(200).send("ok");
  } catch (err) {
    console.error("handleUpdate error", err);
    return res.status(500).send("error");
  }
};
