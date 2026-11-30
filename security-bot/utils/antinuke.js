const { EmbedBuilder } = require('discord.js');
const db = require('./db');
const cfg = require('../config');
const E = cfg.emoji;

const hits = new Map();      // guild:user:action -> [{t, undo}]
const punished = new Map();  // guild:user -> timestamp until which we only undo
const sleep = ms => new Promise(r => setTimeout(r, ms));
const run = fn => Promise.resolve().then(fn).catch(() => {});

function isSafe(guild, client, id) {
  const g = db.get(guild.id);
  return id === guild.ownerId || id === client.user.id || cfg.ownerIds.includes(id) || g.whitelist.includes(id);
}

async function executorOf(guild, type, targetId) {
  await sleep(700); // audit log needs a moment
  try {
    const logs = await guild.fetchAuditLogs({ type, limit: 6 });
    const entry = logs.entries.find(e => Date.now() - e.createdTimestamp < 15000 && (!targetId || e.targetId === targetId));
    return entry ? entry.executor : null;
  } catch { return null; }
}

async function announce(guild, executor, action, mode) {
  const g = db.get(guild.id);
  const e = new EmbedBuilder().setColor(cfg.color).setDescription([
    `## ${E.head} Anti-Nuke Triggered`, '',
    `${E.sword} Nuker: **${executor.username}** (\`${executor.id}\`)`,
    `${E.sword} Action: \`${action}\``,
    `${E.sword} Punishment: \`${mode}\``,
    `${E.skull} Use \`${cfg.prefix}backup load\` to restore anything that was deleted.`,
  ].join('\n'));
  const ch = (g.logChannel && guild.channels.cache.get(g.logChannel)) || guild.systemChannel ||
    guild.channels.cache.find(c => c.isTextBased() && c.permissionsFor(guild.members.me)?.has('SendMessages'));
  if (ch) await ch.send({ content: `**I just f*cked a nuker** ${E.chokh}`, embeds: [e] }).catch(() => {});
}

async function punish(guild, executor, action) {
  const g = db.get(guild.id);
  const mode = g.antinuke.punishment;
  const member = await guild.members.fetch(executor.id).catch(() => null);
  const strip = () => member && member.roles.remove(member.roles.cache.filter(r => !r.managed && r.id !== guild.id), `Anti-Nuke: ${action}`);
  try {
    if (mode === 'ban') await guild.members.ban(executor.id, { reason: `Anti-Nuke: ${action}` });
    else if (mode === 'kick' && member) await member.kick(`Anti-Nuke: ${action}`);
    else await strip();
  } catch { await run(strip); }
  await announce(guild, executor, action, mode);
}

/**
 * action   - limit key (channelDelete, ban, ...)
 * type     - AuditLogEvent
 * targetId - audit entry target to match
 * undo     - function that reverts the damage
 * instant  - undo immediately for non-trusted users (used by permission guard)
 */
async function track(guild, client, { action, type, targetId, undo, instant }) {
  const g = db.get(guild.id);
  if (!g.antinuke.enabled) return;
  const executor = await executorOf(guild, type, targetId);
  if (!executor || isSafe(guild, client, executor.id)) return;

  const now = Date.now();
  const pk = `${guild.id}:${executor.id}`;
  if ((punished.get(pk) || 0) > now) { if (undo) run(undo); return; }
  if (instant && undo) run(undo);

  const key = `${pk}:${action}`;
  const win = g.antinuke.windowSec * 1000;
  const arr = (hits.get(key) || []).filter(h => now - h.t < win);
  arr.push({ t: now, undo: instant ? null : undo });
  hits.set(key, arr);

  if (arr.length >= (g.antinuke.limits[action] || 3)) {
    hits.delete(key);
    punished.set(pk, now + 30000);
    await punish(guild, executor, action);
    for (const h of arr) if (h.undo) run(h.undo);
  }
}

module.exports = { track, isSafe };
