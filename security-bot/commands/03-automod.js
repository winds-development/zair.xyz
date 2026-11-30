const db = require('../utils/db');
const { ok, err, embed } = require('../utils/helpers');
const { emoji: E } = require('../config');

const toggles = [
  ['antilink', 'Delete all links'],
  ['antiinvite', 'Delete Discord invites'],
  ['antispam', 'Stop message spam (auto timeout)'],
  ['massmention', 'Delete mass mentions (5+)'],
  ['anticaps', 'Delete excessive CAPS'],
];

const toggleCmds = toggles.map(([key, description]) => ({
  name: key, description, usage: `!${key} <on|off>`, perm: 'ManageGuild',
  run: async (c, m, a) => {
    const s = (a[0] || '').toLowerCase();
    if (!['on', 'off'].includes(s)) return m.reply({ embeds: [err(`Use \`!${key} <on|off>\``)] });
    const g = db.get(m.guild.id); g.automod[key] = s === 'on'; db.save();
    return m.reply({ embeds: [s === 'on' ? ok(`\`${key}\` **enabled**.`) : err(`\`${key}\` **disabled**.`)] });
  },
}));

module.exports = {
  category: 'Auto-Mod',
  commands: [
    {
      name: 'automod', description: 'View all auto-mod settings', usage: '!automod', perm: 'ManageGuild',
      run: async (c, m) => {
        const a = db.get(m.guild.id).automod;
        return m.reply({ embeds: [embed([`## ${E.head} Auto-Mod Status`, '',
          ...toggles.map(([k]) => `${E.sword} \`${k}\` - **${a[k] ? 'ON' : 'OFF'}**`),
          `${E.sword} \`badwords\` - **${a.badwordsOn ? 'ON' : 'OFF'}** (${a.badwords.length} words)`].join('\n'))] });
      },
    },
    ...toggleCmds,
    {
      name: 'badwords', description: 'Blocked word filter', usage: '!badwords <add|remove|list|on|off> [word]', perm: 'ManageGuild',
      run: async (c, m, a) => {
        const g = db.get(m.guild.id); const am = g.automod; const s = (a[0] || 'list').toLowerCase(); const w = (a[1] || '').toLowerCase();
        if (s === 'on' || s === 'off') { am.badwordsOn = s === 'on'; db.save(); return m.reply({ embeds: [ok(`Word filter **${s.toUpperCase()}**.`)] }); }
        if (s === 'add' && w) { if (!am.badwords.includes(w)) am.badwords.push(w); db.save(); await m.delete().catch(() => {}); return m.channel.send({ embeds: [ok('Word added.')] }); }
        if (s === 'remove' && w) { am.badwords = am.badwords.filter(x => x !== w); db.save(); return m.reply({ embeds: [ok('Word removed.')] }); }
        return m.reply({ embeds: [embed(`## ${E.head} Blocked Words\n${am.badwords.length ? am.badwords.map(x => `${E.sword} ||${x}||`).join('\n') : `${E.skull} None added.`}`)] });
      },
    },
  ],
};
