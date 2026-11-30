const db = require('../utils/db');
const { ok, err, embed, getMember, getUser, hierarchyError, parseDuration, reasonOf, logTo } = require('../utils/helpers');
const { emoji: E } = require('../config');

const modlog = (m, action, target, reason) => logTo(m.guild, embed([
  `## ${E.head} ${action}`, `${E.sword} Target: ${target}`, `${E.sword} Moderator: ${m.author}`, `${E.sword} Reason: ${reason}`].join('\n')));
const bad = (m, t) => m.reply({ embeds: [err(t)] });

module.exports = {
  category: 'Moderation',
  commands: [
    {
      name: 'ban', description: 'Ban a member or user ID', usage: '!ban <@user|id> [reason]', perm: 'BanMembers',
      run: async (c, m, a) => {
        const u = await getUser(c, m, a[0]); if (!u) return bad(m, 'Mention a user or give a valid ID.');
        const mem = m.guild.members.cache.get(u.id);
        if (mem) { const h = hierarchyError(m, mem); if (h) return bad(m, h); if (!mem.bannable) return bad(m, 'My role is too low to ban that user.'); }
        const r = reasonOf(a, 1);
        await m.guild.members.ban(u.id, { reason: `${m.author.username}: ${r}` });
        modlog(m, 'Member Banned', u.username, r);
        return m.reply({ embeds: [ok(`Banned **${u.username}** - ${r}`)] });
      },
    },
    {
      name: 'unban', description: 'Unban a user by ID', usage: '!unban <id>', perm: 'BanMembers',
      run: async (c, m, a) => {
        if (!/^\d{15,25}$/.test(a[0] || '')) return bad(m, 'Give a valid user ID.');
        const done = await m.guild.members.unban(a[0], `${m.author.username}`).catch(() => null);
        if (!done) return bad(m, 'That user is not banned.');
        modlog(m, 'Member Unbanned', done.username, 'Manual unban');
        return m.reply({ embeds: [ok(`Unbanned **${done.username}**.`)] });
      },
    },
    {
      name: 'kick', description: 'Kick a member', usage: '!kick <@user|id> [reason]', perm: 'KickMembers',
      run: async (c, m, a) => {
        const t = await getMember(m, a[0]); if (!t) return bad(m, 'Mention a member or give a valid ID.');
        const h = hierarchyError(m, t); if (h) return bad(m, h);
        if (!t.kickable) return bad(m, 'My role is too low to kick that user.');
        const r = reasonOf(a, 1);
        await t.kick(`${m.author.username}: ${r}`);
        modlog(m, 'Member Kicked', t.user.username, r);
        return m.reply({ embeds: [ok(`Kicked **${t.user.username}** - ${r}`)] });
      },
    },
    {
      name: 'softban', description: 'Ban + unban to wipe a user\'s messages', usage: '!softban <@user|id> [reason]', perm: 'BanMembers',
      run: async (c, m, a) => {
        const t = await getMember(m, a[0]); if (!t) return bad(m, 'Mention a member or give a valid ID.');
        const h = hierarchyError(m, t); if (h) return bad(m, h);
        if (!t.bannable) return bad(m, 'My role is too low for that user.');
        const r = reasonOf(a, 1);
        await m.guild.members.ban(t.id, { reason: `Softban: ${r}`, deleteMessageSeconds: 604800 });
        await m.guild.members.unban(t.id, 'Softban').catch(() => {});
        modlog(m, 'Member Softbanned', t.user.username, r);
        return m.reply({ embeds: [ok(`Softbanned **${t.user.username}**.`)] });
      },
    },
    {
      name: 'mute', aliases: ['timeout'], description: 'Timeout a member', usage: '!mute <@user> <10m|2h|1d> [reason]', perm: 'ModerateMembers',
      run: async (c, m, a) => {
        const t = await getMember(m, a[0]); if (!t) return bad(m, 'Mention a member or give a valid ID.');
        const d = parseDuration(a[1]); if (!d || d > 28 * 864e5) return bad(m, 'Give a duration like `10m`, `2h` or `1d` (max 28d).');
        const h = hierarchyError(m, t); if (h) return bad(m, h);
        if (!t.moderatable) return bad(m, 'My role is too low for that user.');
        const r = reasonOf(a, 2);
        await t.timeout(d, `${m.author.username}: ${r}`);
        modlog(m, 'Member Muted', t.user.username, `${a[1]} - ${r}`);
        return m.reply({ embeds: [ok(`Muted **${t.user.username}** for **${a[1]}**.`)] });
      },
    },
    {
      name: 'unmute', description: 'Remove a timeout', usage: '!unmute <@user>', perm: 'ModerateMembers',
      run: async (c, m, a) => {
        const t = await getMember(m, a[0]); if (!t) return bad(m, 'Mention a member or give a valid ID.');
        await t.timeout(null).catch(() => {});
        return m.reply({ embeds: [ok(`Unmuted **${t.user.username}**.`)] });
      },
    },
    {
      name: 'warn', description: 'Warn a member', usage: '!warn <@user> [reason]', perm: 'ModerateMembers',
      run: async (c, m, a) => {
        const t = await getMember(m, a[0]); if (!t) return bad(m, 'Mention a member or give a valid ID.');
        const g = db.get(m.guild.id); const r = reasonOf(a, 1);
        (g.warns[t.id] ||= []).push({ reason: r, mod: m.author.id, date: Date.now() }); db.save();
        modlog(m, 'Member Warned', t.user.username, r);
        return m.reply({ embeds: [ok(`Warned **${t.user.username}** (total: **${g.warns[t.id].length}**) - ${r}`)] });
      },
    },
    {
      name: 'warnings', aliases: ['warns'], description: 'View a member\'s warnings', usage: '!warnings <@user>', perm: 'ModerateMembers',
      run: async (c, m, a) => {
        const t = await getMember(m, a[0]); if (!t) return bad(m, 'Mention a member or give a valid ID.');
        const w = db.get(m.guild.id).warns[t.id] || [];
        return m.reply({ embeds: [embed([`## ${E.head} Warnings - ${t.user.username}`, '',
          ...(w.length ? w.slice(-10).map((x, i) => `${E.sword} **#${i + 1}** ${x.reason} - <@${x.mod}> <t:${Math.floor(x.date / 1000)}:R>`) : [`${E.skull} No warnings.`])].join('\n'))] });
      },
    },
    {
      name: 'clearwarns', description: 'Clear all warnings of a member', usage: '!clearwarns <@user>', perm: 'ModerateMembers',
      run: async (c, m, a) => {
        const t = await getMember(m, a[0]); if (!t) return bad(m, 'Mention a member or give a valid ID.');
        const g = db.get(m.guild.id); delete g.warns[t.id]; db.save();
        return m.reply({ embeds: [ok(`Cleared warnings of **${t.user.username}**.`)] });
      },
    },
    {
      name: 'purge', aliases: ['clear'], description: 'Bulk delete messages (1-100)', usage: '!purge <amount>', perm: 'ManageMessages',
      run: async (c, m, a) => {
        const n = parseInt(a[0]); if (!n || n < 1 || n > 100) return bad(m, 'Give an amount between 1 and 100.');
        await m.delete().catch(() => {});
        const d = await m.channel.bulkDelete(n, true).catch(() => null);
        const r = await m.channel.send({ embeds: [ok(`Deleted **${d ? d.size : 0}** messages.`)] });
        setTimeout(() => r.delete().catch(() => {}), 3000);
      },
    },
    {
      name: 'slowmode', description: 'Set channel slowmode in seconds (0 = off)', usage: '!slowmode <seconds>', perm: 'ManageChannels',
      run: async (c, m, a) => {
        const n = parseInt(a[0]); if (isNaN(n) || n < 0 || n > 21600) return bad(m, 'Give seconds between 0 and 21600.');
        await m.channel.setRateLimitPerUser(n);
        return m.reply({ embeds: [ok(n ? `Slowmode set to **${n}s**.` : 'Slowmode **off**.')] });
      },
    },
    {
      name: 'lock', description: 'Lock this channel for @everyone', usage: '!lock', perm: 'ManageChannels',
      run: async (c, m) => { await m.channel.permissionOverwrites.edit(m.guild.roles.everyone, { SendMessages: false }); return m.reply({ embeds: [err('Channel **locked**.')] }); },
    },
    {
      name: 'unlock', description: 'Unlock this channel', usage: '!unlock', perm: 'ManageChannels',
      run: async (c, m) => { await m.channel.permissionOverwrites.edit(m.guild.roles.everyone, { SendMessages: null }); return m.reply({ embeds: [ok('Channel **unlocked**.')] }); },
    },
    {
      name: 'nick', description: 'Change a member\'s nickname', usage: '!nick <@user> [new nick]', perm: 'ManageNicknames',
      run: async (c, m, a) => {
        const t = await getMember(m, a[0]); if (!t) return bad(m, 'Mention a member or give a valid ID.');
        if (!t.manageable) return bad(m, 'I cannot change that user\'s nickname.');
        await t.setNickname(a.slice(1).join(' ') || null);
        return m.reply({ embeds: [ok(`Nickname updated for **${t.user.username}**.`)] });
      },
    },
    {
      name: 'role', description: 'Add or remove a role', usage: '!role <add|remove> <@user> <@role>', perm: 'ManageRoles',
      run: async (c, m, a) => {
        const sub = (a[0] || '').toLowerCase(); const t = m.mentions.members.first(); const role = m.mentions.roles.first();
        if (!['add', 'remove'].includes(sub) || !t || !role) return bad(m, 'Use `!role <add|remove> @user @role`');
        if (m.author.id !== m.guild.ownerId && role.position >= m.member.roles.highest.position) return bad(m, 'That role is higher than or equal to yours.');
        if (!role.editable) return bad(m, 'My role is too low to manage that role.');
        await t.roles[sub](role);
        return m.reply({ embeds: [ok(`${sub === 'add' ? 'Added' : 'Removed'} **${role.name}** ${sub === 'add' ? 'to' : 'from'} **${t.user.username}**.`)] });
      },
    },
  ],
};
