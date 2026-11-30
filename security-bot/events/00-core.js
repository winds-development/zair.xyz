const { ActivityType, PermissionFlagsBits, MessageFlags } = require('discord.js');
const cfg = require('../config');
const automod = require('../utils/automod');
const { err, isOwner } = require('../utils/helpers');
const { render, detail } = require('../utils/help');
const db = require('../utils/db');

module.exports = [
  {
    name: 'ready', once: true,
    run: client => {
      console.log(`Online as ${client.user.tag} | ${client.guilds.cache.size} servers | ${client.cmdList.length} commands`);
      client.user.setPresence({
        status: 'online',
        activities: [{ name: cfg.status.text, type: ActivityType.Streaming, url: cfg.status.url }],
      });
    },
  },
  {
    name: 'messageCreate',
    run: async (client, message) => {
      if (message.author.bot || !message.guild) return;
      if (!message.member) message.member = await message.guild.members.fetch(message.author.id).catch(() => null);
      if (!message.member) return;
      if (await automod(message)) return;
      if (!message.content.startsWith(cfg.prefix)) return;

      const args = message.content.slice(cfg.prefix.length).trim().split(/\s+/);
      const cmd = client.commands.get((args.shift() || '').toLowerCase());
      if (!cmd) return;

      if (cmd.perm === 'owner') {
        if (!isOwner(message.guild, message.author.id))
          return message.reply({ embeds: [err('Only the **server owner** can use this command.')] });
      } else if (cmd.perm && !message.member.permissions.has(PermissionFlagsBits[cmd.perm])) {
        return message.reply({ embeds: [err(`You need the **${cmd.perm}** permission.`)] });
      }

      try { await cmd.run(client, message, args); }
      catch (e) {
        console.error(`[cmd:${cmd.name}]`, e);
        message.reply({ embeds: [err('Something went wrong while running that command.')] }).catch(() => {});
      }
    },
  },
  {
    name: 'interactionCreate',
    run: async (client, i) => {
      if (i.isStringSelectMenu() && i.customId.startsWith('hc_sel_')) {
        if (i.user.id !== i.customId.split('_')[2]) return i.reply({ content: 'This menu is not for you.', flags: 64 });
        const cmd = client.commands.get(i.values[0]);
        await i.update(render(client, i.user, 0)); // resets the dropdowns
        if (cmd) await i.followUp({ ...detail(client, cmd), flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });
        return;
      }
      if (i.isButton() && i.customId.startsWith('hc_')) {
        const [, kind, uid, pg] = i.customId.split('_');
        if (i.user.id !== uid) return i.reply({ content: 'These buttons are not for you.', flags: 64 });
        if (kind === 'del') { await i.deferUpdate(); return i.message.delete().catch(() => {}); }
        return i.update(render(client, i.user, Number(pg)));
      }
      if (i.isButton() && i.customId === 'verify_btn') {
        const g = db.get(i.guild.id);
        const role = g.verification.roleId && i.guild.roles.cache.get(g.verification.roleId);
        if (!role) return i.reply({ content: 'Verification is not set up.', flags: 64 });
        if (i.member.roles.cache.has(role.id)) return i.reply({ content: 'You are already verified.', flags: 64 });
        await i.member.roles.add(role, 'Verified').catch(() => null);
        return i.reply({ content: `You are verified and got **${role.name}**.`, flags: 64 });
      }
    },
  },
];
