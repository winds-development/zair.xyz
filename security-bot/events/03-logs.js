const { embed, logTo } = require('../utils/helpers');
const E = require('../config').emoji;
const cut = (s, n = 900) => (s && s.length > n ? s.slice(0, n) + '...' : s || '*empty*');

module.exports = [
  { name: 'messageDelete', run: (c, m) => { if (!m.guild || m.author?.bot) return; logTo(m.guild, embed(`## ${E.head} Message Deleted\n${E.sword} Author: ${m.author ?? 'unknown'}\n${E.sword} Channel: ${m.channel}\n${E.sword} Content: ${cut(m.content)}`)); } },
  { name: 'messageUpdate', run: (c, o, n) => { if (!n.guild || n.author?.bot || o.content === n.content) return; logTo(n.guild, embed(`## ${E.head} Message Edited\n${E.sword} Author: ${n.author}\n${E.sword} Channel: ${n.channel}\n${E.sword} Before: ${cut(o.content)}\n${E.sword} After: ${cut(n.content)}`)); } },
  { name: 'guildMemberAdd', run: (c, m) => logTo(m.guild, embed(`## ${E.head} Member Joined\n${E.sword} ${m} (\`${m.id}\`)\n${E.sword} Account created: <t:${Math.floor(m.user.createdTimestamp / 1000)}:R>`)) },
  { name: 'guildMemberRemove', run: (c, m) => logTo(m.guild, embed(`## ${E.head} Member Left\n${E.sword} ${m.user.username} (\`${m.id}\`)`)) },
];
