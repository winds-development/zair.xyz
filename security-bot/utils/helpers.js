const { EmbedBuilder, PermissionsBitField } = require('discord.js');
const cfg = require('../config');
const db = require('./db');
const E = cfg.emoji;

const DANGER = new PermissionsBitField([
  'Administrator', 'ManageGuild', 'ManageRoles', 'ManageChannels',
  'BanMembers', 'KickMembers', 'ManageWebhooks', 'MentionEveryone',
]);

const embed = (description, title) => {
  const e = new EmbedBuilder().setColor(cfg.color).setDescription(description);
  if (title) e.setTitle(title);
  return e;
};
const ok = t => embed(`${E.sword} ${t}`);
const err = t => embed(`${E.skull} ${t}`);
const isOwner = (guild, id) => guild.ownerId === id || cfg.ownerIds.includes(id);

function parseDuration(s) {
  const x = /^(\d+)(s|m|h|d)$/i.exec(s || '');
  if (!x) return null;
  return Number(x[1]) * { s: 1e3, m: 6e4, h: 36e5, d: 864e5 }[x[2].toLowerCase()];
}

async function getMember(m, arg) {
  const men = m.mentions.members.first();
  if (men) return men;
  if (arg && /^\d{15,25}$/.test(arg)) return m.guild.members.fetch(arg).catch(() => null);
  return null;
}

async function getUser(client, m, arg) {
  const u = m.mentions.users.first();
  if (u) return u;
  if (arg && /^\d{15,25}$/.test(arg)) return client.users.fetch(arg).catch(() => null);
  return null;
}

function hierarchyError(m, target) {
  if (target.id === m.guild.ownerId) return 'You cannot target the server owner.';
  if (target.id === m.author.id) return 'You cannot do that to yourself.';
  if (m.author.id !== m.guild.ownerId && target.roles.highest.position >= m.member.roles.highest.position)
    return 'That user has an equal or higher role than you.';
  return null;
}

async function logTo(guild, e) {
  const g = db.get(guild.id);
  const ch = g.logChannel && guild.channels.cache.get(g.logChannel);
  if (ch) ch.send({ embeds: [e] }).catch(() => {});
}

const reasonOf = (args, from) => args.slice(from).join(' ') || 'No reason provided';

module.exports = { DANGER, embed, ok, err, isOwner, parseDuration, getMember, getUser, hierarchyError, logTo, reasonOf };
