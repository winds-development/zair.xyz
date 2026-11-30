const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const db = require('../utils/db');
const { ok, err, embed } = require('../utils/helpers');
const { emoji: E, color } = require('../config');

module.exports = {
  category: 'Verification',
  commands: [
    {
      name: 'verification', aliases: ['verify'], description: 'Button verification panel', usage: '!verification <setup #channel @role|off|status>', perm: 'Administrator',
      run: async (c, m, a) => {
        const g = db.get(m.guild.id); const v = g.verification; const s = (a[0] || 'status').toLowerCase();
        if (s === 'setup') {
          const ch = m.mentions.channels.first(); const role = m.mentions.roles.first();
          if (!ch || !role) return m.reply({ embeds: [err('Use `!verification setup #channel @role`')] });
          if (!role.editable) return m.reply({ embeds: [err('My role must be above that role.')] });
          const panel = new EmbedBuilder().setColor(color).setDescription(`## ${E.head} Verification\n\n${E.sword} Click the button below to verify yourself and unlock the server.`);
          const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('verify_btn').setLabel('Verify').setStyle(ButtonStyle.Success));
          await ch.send({ embeds: [panel], components: [row] });
          v.roleId = role.id; v.channelId = ch.id; db.save();
          return m.reply({ embeds: [ok(`Verification panel sent in ${ch} - role: **${role.name}**.`)] });
        }
        if (s === 'off') { v.roleId = null; v.channelId = null; db.save(); return m.reply({ embeds: [err('Verification **disabled**.')] }); }
        return m.reply({ embeds: [embed([`## ${E.head} Verification Status`, '',
          `${E.sword} Role: ${v.roleId ? `<@&${v.roleId}>` : '**not set**'}`,
          `${E.sword} Channel: ${v.channelId ? `<#${v.channelId}>` : '**not set**'}`].join('\n'))] });
      },
    },
  ],
};
