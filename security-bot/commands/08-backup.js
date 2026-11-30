const db = require('../utils/db');
const { ok, err, embed } = require('../utils/helpers');
const { emoji: E } = require('../config');

function snapshot(guild) {
  const roles = [...guild.roles.cache.values()].filter(r => !r.managed && r.id !== guild.id)
    .sort((a, b) => b.position - a.position)
    .map(r => ({ name: r.name, color: r.color, hoist: r.hoist, mentionable: r.mentionable, permissions: r.permissions.bitfield.toString() }));
  const channels = [...guild.channels.cache.values()].filter(c => !c.isThread())
    .sort((a, b) => a.rawPosition - b.rawPosition)
    .map(c => ({
      name: c.name, type: c.type, parent: c.parent ? c.parent.name : null, topic: c.topic || null, nsfw: !!c.nsfw,
      overwrites: [...c.permissionOverwrites.cache.values()].filter(o => o.type === 0).map(o => {
        const r = guild.roles.cache.get(o.id);
        return r ? { role: r.id === guild.id ? '@everyone' : r.name, allow: o.allow.bitfield.toString(), deny: o.deny.bitfield.toString() } : null;
      }).filter(Boolean),
    }));
  return { created: Date.now(), roles, channels };
}

async function restore(guild, snap) {
  let rc = 0, cc = 0;
  for (const r of [...snap.roles].reverse()) {
    if (guild.roles.cache.find(x => x.name === r.name)) continue;
    const made = await guild.roles.create({ name: r.name, color: r.color, hoist: r.hoist, mentionable: r.mentionable, permissions: BigInt(r.permissions), reason: 'Backup restore' }).catch(() => null);
    if (made) rc++;
  }
  const ow = ch => ch.overwrites.map(o => {
    const role = o.role === '@everyone' ? guild.roles.everyone : guild.roles.cache.find(x => x.name === o.role);
    return role ? { id: role.id, allow: BigInt(o.allow), deny: BigInt(o.deny) } : null;
  }).filter(Boolean);

  for (const c of snap.channels.filter(c => c.type === 4)) {
    if (guild.channels.cache.find(x => x.type === 4 && x.name === c.name)) continue;
    if (await guild.channels.create({ name: c.name, type: 4, permissionOverwrites: ow(c) }).catch(() => null)) cc++;
  }
  for (const c of snap.channels.filter(c => c.type !== 4)) {
    const parent = c.parent ? guild.channels.cache.find(x => x.type === 4 && x.name === c.parent) : null;
    if (guild.channels.cache.find(x => x.type === c.type && x.name === c.name && (x.parentId || null) === (parent?.id || null))) continue;
    const opts = { name: c.name, type: c.type, parent: parent?.id, permissionOverwrites: ow(c) };
    if (c.topic) opts.topic = c.topic;
    if (c.nsfw) opts.nsfw = true;
    if (await guild.channels.create(opts).catch(() => null)) cc++;
  }
  return { rc, cc };
}

module.exports = {
  category: 'Backup',
  commands: [
    {
      name: 'backup', description: 'Save / restore roles & channels', usage: '!backup <create|load|list|delete> [name]', perm: 'owner',
      run: async (c, m, a) => {
        const g = db.get(m.guild.id); const s = (a[0] || 'list').toLowerCase(); const name = (a[1] || 'main').toLowerCase();
        if (s === 'create') {
          if (Object.keys(g.backups).length >= 5 && !g.backups[name]) return m.reply({ embeds: [err('Max 5 backups. Delete one first.')] });
          const snap = snapshot(m.guild); g.backups[name] = snap; db.save();
          return m.reply({ embeds: [ok(`Backup **${name}** saved: **${snap.roles.length}** roles, **${snap.channels.length}** channels.`)] });
        }
        if (s === 'load') {
          const snap = g.backups[name]; if (!snap) return m.reply({ embeds: [err(`No backup named **${name}**.`)] });
          const msg = await m.reply({ embeds: [err('Restoring missing roles & channels...')] });
          const { rc, cc } = await restore(m.guild, snap);
          return msg.edit({ embeds: [ok(`Restored **${rc}** roles and **${cc}** channels from **${name}**.`)] });
        }
        if (s === 'delete') {
          if (!g.backups[name]) return m.reply({ embeds: [err(`No backup named **${name}**.`)] });
          delete g.backups[name]; db.save(); return m.reply({ embeds: [ok(`Backup **${name}** deleted.`)] });
        }
        const list = Object.entries(g.backups);
        return m.reply({ embeds: [embed([`## ${E.head} Backups`, '',
          ...(list.length ? list.map(([n, b]) => `${E.sword} \`${n}\` - ${b.roles.length} roles, ${b.channels.length} channels - <t:${Math.floor(b.created / 1000)}:R>`) : [`${E.skull} No backups yet. Use \`!backup create\`.`])].join('\n'))] });
      },
    },
  ],
};
