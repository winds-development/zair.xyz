const { AuditLogEvent: A } = require('discord.js');
const { track } = require('../utils/antinuke');
const db = require('../utils/db');
const { DANGER } = require('../utils/helpers');

module.exports = [
  { name: 'channelDelete', run: (c, ch) => ch.guild && track(ch.guild, c, { action: 'channelDelete', type: A.ChannelDelete, targetId: ch.id, undo: () => ch.clone() }) },
  { name: 'channelCreate', run: (c, ch) => ch.guild && track(ch.guild, c, { action: 'channelCreate', type: A.ChannelCreate, targetId: ch.id, undo: () => ch.delete('Anti-Nuke') }) },
  {
    name: 'roleDelete',
    run: (c, r) => track(r.guild, c, {
      action: 'roleDelete', type: A.RoleDelete, targetId: r.id,
      undo: () => r.guild.roles.create({ name: r.name, color: r.color, hoist: r.hoist, mentionable: r.mentionable, permissions: r.permissions, reason: 'Anti-Nuke restore' }),
    }),
  },
  { name: 'roleCreate', run: (c, r) => track(r.guild, c, { action: 'roleCreate', type: A.RoleCreate, targetId: r.id, undo: () => r.delete('Anti-Nuke') }) },
  { name: 'guildBanAdd', run: (c, b) => track(b.guild, c, { action: 'ban', type: A.MemberBanAdd, targetId: b.user.id, undo: () => b.guild.members.unban(b.user.id, 'Anti-Nuke') }) },
  { name: 'guildMemberRemove', run: (c, m) => track(m.guild, c, { action: 'kick', type: A.MemberKick, targetId: m.id }) },
  {
    name: 'webhooksUpdate',
    run: (c, ch) => track(ch.guild, c, {
      action: 'webhook', type: A.WebhookCreate,
      undo: async () => {
        const hooks = await ch.fetchWebhooks();
        for (const h of hooks.values()) if (Date.now() - h.createdTimestamp < 30000) await h.delete('Anti-Nuke');
      },
    }),
  },
  { name: 'guildMemberAdd', run: (c, m) => m.user.bot && track(m.guild, c, { action: 'botAdd', type: A.BotAdd, targetId: m.id, undo: () => m.kick('Anti-Nuke: unauthorized bot') }) },
  {
    // Permission guard: dangerous permissions given to a role by an untrusted user are reverted instantly
    name: 'roleUpdate',
    run: (c, o, n) => {
      if (!db.get(n.guild.id).permguard) return;
      const gained = n.permissions.bitfield & DANGER.bitfield & ~o.permissions.bitfield;
      if (gained === 0n) return;
      return track(n.guild, c, { action: 'roleUpdate', type: A.RoleUpdate, targetId: n.id, instant: true, undo: () => n.setPermissions(o.permissions, 'Anti-Nuke: permission guard') });
    },
  },
  {
    // Permission guard: dangerous roles handed to members by untrusted users are removed instantly
    name: 'guildMemberUpdate',
    run: (c, o, n) => {
      if (o.partial || !db.get(n.guild.id).permguard) return;
      const added = n.roles.cache.filter(r => !o.roles.cache.has(r.id) && r.permissions.any(DANGER));
      if (!added.size) return;
      return track(n.guild, c, { action: 'roleUpdate', type: A.MemberRoleUpdate, targetId: n.id, instant: true, undo: () => n.roles.remove(added, 'Anti-Nuke: permission guard') });
    },
  },
];
