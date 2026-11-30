const db = require('../utils/db');
const { ok, err, DANGER } = require('../utils/helpers');
const { emoji: E } = require('../config');

const textChannels = g => g.channels.cache.filter(ch => [0, 5].includes(ch.type));

async function setLock(guild, locked) {
  for (const ch of textChannels(guild).values())
    await ch.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: locked ? false : null }).catch(() => {});
}

module.exports = {
  category: 'Security',
  commands: [
    {
      name: 'permguard', description: 'Block untrusted users from giving dangerous perms', usage: '!permguard <on|off>', perm: 'owner',
      run: async (c, m, a) => {
        const s = (a[0] || '').toLowerCase();
        if (!['on', 'off'].includes(s)) return m.reply({ embeds: [err('Use `!permguard <on|off>`')] });
        const g = db.get(m.guild.id); g.permguard = s === 'on'; db.save();
        return m.reply({ embeds: [s === 'on' ? ok('Permission guard **ON**.') : err('Permission guard **OFF**.')] });
      },
    },
    {
      name: 'lockdown', description: 'Lock every text channel for @everyone', usage: '!lockdown', perm: 'Administrator',
      run: async (c, m) => {
        const msg = await m.reply({ embeds: [err('Locking all channels...')] });
        await setLock(m.guild, true);
        return msg.edit({ embeds: [err('Server **LOCKED DOWN**. Use `!unlockdown` to open it again.')] });
      },
    },
    {
      name: 'unlockdown', description: 'Unlock all text channels', usage: '!unlockdown', perm: 'Administrator',
      run: async (c, m) => {
        const msg = await m.reply({ embeds: [ok('Unlocking all channels...')] });
        await setLock(m.guild, false);
        return msg.edit({ embeds: [ok('Server **unlocked**.')] });
      },
    },
    {
      name: 'panic', description: 'Emergency: strip dangerous perms from all roles + lockdown + raid mode', usage: '!panic', perm: 'owner',
      run: async (c, m) => {
        const g = db.get(m.guild.id);
        const msg = await m.reply({ embeds: [err('**PANIC MODE** running...')] });
        const saved = { ...(g.panic?.roles || {}) }; let n = 0;
        for (const r of m.guild.roles.cache.values()) {
          if (r.managed || !r.editable || !r.permissions.any(DANGER)) continue;
          const before = r.permissions.bitfield.toString();
          await r.setPermissions(r.permissions.remove(DANGER), 'PANIC mode').then(() => { saved[r.id] = before; n++; }).catch(() => {});
        }
        g.panic = { roles: saved };
        g.antinuke.enabled = true; g.antiraid.enabled = true; g.antiraid.active = true; db.save();
        await setLock(m.guild, true);
        return msg.edit({ embeds: [err(`## ${E.head} PANIC MODE ACTIVE\n${E.skull} Dangerous perms stripped from **${n}** roles\n${E.skull} Anti-nuke ON, raid mode ON, server locked\n${E.skull} Run \`!unpanic\` to restore everything.`)] });
      },
    },
    {
      name: 'unpanic', description: 'Restore permissions and end panic mode', usage: '!unpanic', perm: 'owner',
      run: async (c, m) => {
        const g = db.get(m.guild.id);
        const msg = await m.reply({ embeds: [ok('Restoring...')] });
        let n = 0;
        for (const [id, bits] of Object.entries(g.panic?.roles || {})) {
          const r = m.guild.roles.cache.get(id);
          if (r) await r.setPermissions(BigInt(bits), 'Unpanic').then(() => n++).catch(() => {});
        }
        g.panic = null; g.antiraid.active = false; db.save();
        await setLock(m.guild, false);
        return msg.edit({ embeds: [ok(`Panic mode **ended**. Restored **${n}** roles, raid mode OFF, server unlocked.`)] });
      },
    },
  ],
};
