const { PermissionFlagsBits } = require('discord.js');
const db = require('./db');
const E = require('../config').emoji;
const spam = new Map();

module.exports = async function automod(message) {
  const g = db.get(message.guild.id);
  const a = g.automod;
  const mem = message.member;
  if (!mem) return false;
  if (message.author.id === message.guild.ownerId || g.whitelist.includes(message.author.id) ||
      mem.permissions.has(PermissionFlagsBits.ManageMessages)) return false;

  const c = message.content;
  let reason = null;

  if (a.antiinvite && /(discord\.gg|discord(app)?\.com\/invite|dc\.gg)\/\S+/i.test(c)) reason = 'Invite links';
  else if (a.antilink && /https?:\/\/\S+/i.test(c)) reason = 'Links';
  else if (a.massmention && message.mentions.users.size + message.mentions.roles.size >= 5) reason = 'Mass mentions';
  else if (a.anticaps && c.length >= 12) {
    const letters = c.replace(/[^a-z]/gi, '');
    if (letters.length >= 10 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.7) reason = 'Excessive caps';
  }
  else if (a.badwordsOn && a.badwords.some(w => c.toLowerCase().includes(w))) reason = 'Blocked words';
  else if (a.antispam) {
    const k = `${message.guild.id}:${message.author.id}`;
    const now = Date.now();
    const arr = (spam.get(k) || []).filter(t => now - t < 4000);
    arr.push(now); spam.set(k, arr);
    if (arr.length >= 5) { spam.delete(k); await mem.timeout(60000, 'AutoMod: spam').catch(() => {}); reason = 'Spam'; }
  }

  if (!reason) return false;
  await message.delete().catch(() => {});
  const w = await message.channel.send(`${E.skull} ${message.author}, **${reason}** are not allowed here.`).catch(() => null);
  if (w) setTimeout(() => w.delete().catch(() => {}), 4000);
  return true;
};
