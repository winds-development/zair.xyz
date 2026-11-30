const db = require('../utils/db');
const { embed, logTo } = require('../utils/helpers');
const E = require('../config').emoji;
const joins = new Map();

module.exports = [
  {
    name: 'guildMemberAdd',
    run: async (client, m) => {
      const ar = db.get(m.guild.id).antiraid;
      if (!ar.enabled || m.user.bot) return;

      if (ar.active) return m.kick('Raid mode is active').catch(() => {});
      if (ar.minAgeDays > 0 && Date.now() - m.user.createdTimestamp < ar.minAgeDays * 864e5)
        return m.kick(`Account younger than ${ar.minAgeDays} day(s)`).catch(() => {});

      const now = Date.now();
      const arr = (joins.get(m.guild.id) || []).filter(j => now - j.t < ar.joinWindow * 1000);
      arr.push({ t: now, id: m.id });
      joins.set(m.guild.id, arr);

      if (arr.length >= ar.joinLimit) {
        ar.active = true; db.save(); joins.delete(m.guild.id);
        for (const j of arr) m.guild.members.kick(j.id, 'Raid detected').catch(() => {});
        logTo(m.guild, embed(`## ${E.head} Raid Detected\n${E.sword} ${arr.length} joins in ${ar.joinWindow}s - raid mode is now **ON**.\n${E.skull} Use \`!raidmode off\` when it is safe.`));
      }
    },
  },
];
