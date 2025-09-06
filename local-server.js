// local-server.js
require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const { Telegraf } = require('telegraf');
const fs = require('fs');

const bot = new Telegraf(process.env.BOT_TOKEN);
bot.start(ctx => ctx.reply("local hello"));
bot.command('coin', ctx => ctx.reply('local coin test'));

const app = express();
app.use(bodyParser.json());
app.get('/', (req,res) => res.send('ok'));
app.post('/webhook', (req, res) => {
  bot.handleUpdate(req.body);
  res.send('ok');
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('listening', port));
