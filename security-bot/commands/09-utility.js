const { PermissionFlagsBits } = require('discord.js');
const { embed, err, getMember } = require('../utils/helpers');
const { render, detail } = require('../utils/help');
const { emoji: E, prefix } = require('../config');

const ts = ms => `<t:${Math.floor(ms / 1000)}:R>`;

module.exports = {
  category: 'Utility',
  commands: [
    {
      name: 'help', aliases: ['h', 'commands'], description: 'Show this help menu', usage: '!help [command]',
      run: async (c, m, a) => {
        if (a[0]) {
          const cmd = c.commands.get(a[0].toLowerCase());
          if (!cmd) return m.reply({ embeds: [err('Command not found.')] });
          return m.reply(detail(c, cmd));
        }
        return m.reply(render(c, m.author, 0));
      },
    },
    { name: 'ping', description: 'Bot latency', usage: '!ping', run: async (c, m) => m.reply({ embeds: [embed(`${E.skull} **Pong!** \`${c.ws.ping}ms\``)] }) },
    {
      name: 'serverinfo', aliases: ['si'], description: 'Server information', usage: '!serverinfo',
      run: async (c, m) => {
        const g = m.guild;
        return m.reply({ embeds: [embed([`## ${E.head} ${g.name}`, '',
          `${E.sword} Owner: <@${g.ownerId}>`, `${E.sword} Members: **${g.memberCount}**`,
          `${E.sword} Channels: **${g.channels.cache.size}**`, `${E.sword} Roles: **${g.roles.cache.size}**`,
          `${E.sword} Boosts: **${g.premiumSubscriptionCount || 0}**`, `${E.sword} Created: ${ts(g.createdTimestamp)}`].join('\n')).setThumbnail(g.iconURL())] });
      },
    },
    {
      name: 'userinfo', aliases: ['ui', 'whois'], description: 'Info about a member', usage: '!userinfo [@user]',
      run: async (c, m, a) => {
        const t = (await getMember(m, a[0])) || m.member;
        return m.reply({ embeds: [embed([`## ${E.head} ${t.user.username}`, '',
          `${E.sword} ID: \`${t.id}\``, `${E.sword} Created: ${ts(t.user.createdTimestamp)}`,
          `${E.sword} Joined: ${ts(t.joinedTimestamp)}`, `${E.sword} Top role: ${t.roles.highest}`,
          `${E.sword} Bot: **${t.user.bot ? 'yes' : 'no'}**`].join('\n')).setThumbnail(t.user.displayAvatarURL({ size: 256 }))] });
      },
    },
    {
      name: 'avatar', aliases: ['av'], description: 'Show a user\'s avatar', usage: '!avatar [@user]',
      run: async (c, m, a) => {
        const u = m.mentions.users.first() || m.author;
        return m.reply({ embeds: [embed(`## ${E.head} ${u.username}`).setImage(u.displayAvatarURL({ size: 1024 }))] });
      },
    },
    {
      name: 'botinfo', aliases: ['stats'], description: 'Bot statistics', usage: '!botinfo',
      run: async (c, m) => m.reply({ embeds: [embed([`## ${E.head} ${c.user.username}`, '',
        `${E.sword} Servers: **${c.guilds.cache.size}**`, `${E.sword} Commands: **${c.cmdList.length}**`,
        `${E.sword} Uptime: **${Math.floor(process.uptime() / 3600)}h ${Math.floor(process.uptime() % 3600 / 60)}m**`,
        `${E.sword} Ping: **${c.ws.ping}ms**`].join('\n')).setThumbnail(c.user.displayAvatarURL())] }),
    },
    {
      name: 'invite', description: 'Invite the bot to your server', usage: '!invite',
      run: async (c, m) => m.reply({ embeds: [embed(`## ${E.head} Invite\n${E.sword} [Click here to add me](${c.generateInvite({ scopes: ['bot'], permissions: [PermissionFlagsBits.Administrator] })})`)] }),
    },
  ],
};
