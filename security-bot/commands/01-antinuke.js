const db = require('../utils/db');
const { ok, err, embed, getUser } = require('../utils/helpers');
const { emoji: E } = require('../config');
const LIMITS = ['channelDelete', 'channelCreate', 'roleDelete', 'roleCreate', 'roleUpdate', 'ban', 'kick', 'webhook', 'botAdd'];

module.exports = {
  category: 'Anti-Nuke',
  commands: [
    {
      name: 'antinuke', aliases: ['an'], description: 'Turn anti-nuke on/off or view status', usage: '!antinuke <on|off|status>', perm: 'owner',
      run: async (c, m, a) => {
        const g = db.get(m.guild.id); const s = (a[0] || 'status').toLowerCase();
        if (['on', 'enable'].includes(s)) { g.antinuke.enabled = true; db.save(); return m.reply({ embeds: [ok('Anti-nuke is now **ENABLED**.')] }); }
        if (['off', 'disable'].includes(s)) { g.antinuke.enabled = false; db.save(); return m.reply({ embeds: [err('Anti-nuke is now **DISABLED**.')] }); }
        const an = g.antinuke;
        return m.reply({ embeds: [embed([
          `## ${E.head} Anti-Nuke Status`, '',
          `${E.sword} Status: **${an.enabled ? 'ON' : 'OFF'}**`,
          `${E.sword} Punishment: **${an.punishment}**`,
          `${E.sword} Window: **${an.windowSec}s**`,
          `${E.sword} Permission Guard: **${g.permguard ? 'ON' : 'OFF'}**`,
          `${E.sword} Whitelisted: **${g.whitelist.length}**`,
        ].join('\n'))] });
      },
    },
    {
      name: 'punishment', aliases: ['punish'], description: 'Set punishment for nukers (ban / kick / strip)', usage: '!punishment <ban|kick|strip>', perm: 'owner',
      run: async (c, m, a) => {
        const p = (a[0] || '').toLowerCase();
        if (!['ban', 'kick', 'strip'].includes(p)) return m.reply({ embeds: [err('Use `!punishment <ban|kick|strip>`')] });
        const g = db.get(m.guild.id); g.antinuke.punishment = p; db.save();
        return m.reply({ embeds: [ok(`Nuker punishment set to **${p}**.`)] });
      },
    },
    {
      name: 'limits', description: 'Show all anti-nuke limits', usage: '!limits', perm: 'owner',
      run: async (c, m) => {
        const an = db.get(m.guild.id).antinuke;
        return m.reply({ embeds: [embed([`## ${E.head} Anti-Nuke Limits (per ${an.windowSec}s)`, '',
          ...Object.entries(an.limits).map(([k, v]) => `${E.sword} \`${k}\` - **${v}**`)].join('\n'))] });
      },
    },
    {
      name: 'setlimit', description: 'Change a limit', usage: '!setlimit <action> <number>', perm: 'owner',
      run: async (c, m, a) => {
        const n = parseInt(a[1]);
        if (!LIMITS.includes(a[0]) || !n || n < 1 || n > 20) return m.reply({ embeds: [err(`Actions: ${LIMITS.map(x => `\`${x}\``).join(', ')}\nNumber: 1-20`)] });
        const g = db.get(m.guild.id); g.antinuke.limits[a[0]] = n; db.save();
        return m.reply({ embeds: [ok(`\`${a[0]}\` limit set to **${n}**.`)] });
      },
    },
    {
      name: 'nukewindow', description: 'Set the time window (seconds) for limits', usage: '!nukewindow <3-60>', perm: 'owner',
      run: async (c, m, a) => {
        const n = parseInt(a[0]);
        if (!n || n < 3 || n > 60) return m.reply({ embeds: [err('Give a number between 3 and 60.')] });
        const g = db.get(m.guild.id); g.antinuke.windowSec = n; db.save();
        return m.reply({ embeds: [ok(`Limit window set to **${n}s**.`)] });
      },
    },
    {
      name: 'whitelist', aliases: ['wl', 'trusted'], description: 'Manage trusted users (immune to anti-nuke)', usage: '!whitelist <add|remove|list> [@user]', perm: 'owner',
      run: async (c, m, a) => {
        const g = db.get(m.guild.id); const sub = (a[0] || 'list').toLowerCase();
        if (sub === 'list') return m.reply({ embeds: [embed([`## ${E.head} Whitelisted Users`, '',
          ...(g.whitelist.length ? g.whitelist.map(i => `${E.sword} <@${i}> (\`${i}\`)`) : [`${E.skull} Nobody is whitelisted.`])].join('\n'))] });
        const u = await getUser(c, m, a[1]);
        if (!u || !['add', 'remove'].includes(sub)) return m.reply({ embeds: [err('Use `!whitelist <add|remove|list> @user`')] });
        if (sub === 'add') { if (!g.whitelist.includes(u.id)) g.whitelist.push(u.id); db.save(); return m.reply({ embeds: [ok(`**${u.username}** is now whitelisted.`)] }); }
        g.whitelist = g.whitelist.filter(i => i !== u.id); db.save();
        return m.reply({ embeds: [ok(`**${u.username}** removed from the whitelist.`)] });
      },
    },
  ],
};
