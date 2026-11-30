const db = require('../utils/db');
const { ok, err, embed } = require('../utils/helpers');
const { emoji: E } = require('../config');

module.exports = {
  category: 'Logging',
  commands: [
    {
      name: 'logs', aliases: ['log'], description: 'Set the log channel (joins, leaves, edits, deletes, raids)', usage: '!logs <set #channel|off|status>', perm: 'ManageGuild',
      run: async (c, m, a) => {
        const g = db.get(m.guild.id); const s = (a[0] || 'status').toLowerCase();
        if (s === 'set') {
          const ch = m.mentions.channels.first();
          if (!ch) return m.reply({ embeds: [err('Use `!logs set #channel`')] });
          g.logChannel = ch.id; db.save();
          return m.reply({ embeds: [ok(`Logs and anti-nuke alerts will go to ${ch}.`)] });
        }
        if (s === 'off') { g.logChannel = null; db.save(); return m.reply({ embeds: [err('Logging **disabled**.')] }); }
        return m.reply({ embeds: [embed(`## ${E.head} Logging\n${E.sword} Channel: ${g.logChannel ? `<#${g.logChannel}>` : '**not set**'}`)] });
      },
    },
  ],
};
