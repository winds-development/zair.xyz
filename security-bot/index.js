require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client, GatewayIntentBits, Collection } = require('discord.js');

if (!process.env.TOKEN) {
  console.error('Missing TOKEN. Put it in a .env file (TOKEN=...) or in Replit Secrets.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildWebhooks,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.commands = new Collection();
client.categories = new Collection();
client.cmdList = [];

const load = dir => fs.readdirSync(path.join(__dirname, dir)).filter(f => f.endsWith('.js')).sort();

for (const file of load('commands')) {
  const { category, commands } = require(path.join(__dirname, 'commands', file));
  client.categories.set(category, commands);
  for (const cmd of commands) {
    cmd.category = category;
    client.cmdList.push(cmd);
    client.commands.set(cmd.name, cmd);
    for (const al of cmd.aliases || []) client.commands.set(al, cmd);
  }
}

for (const file of load('events')) {
  for (const ev of require(path.join(__dirname, 'events', file))) {
    const fn = (...args) => Promise.resolve().then(() => ev.run(client, ...args)).catch(e => console.error(`[${ev.name}]`, e));
    client[ev.once ? 'once' : 'on'](ev.name, fn);
  }
}

process.on('unhandledRejection', e => console.error('Unhandled rejection:', e));
client.login(process.env.TOKEN);
