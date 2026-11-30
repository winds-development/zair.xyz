const db = require('../utils/db');
const { ok, err, embed } = require('../utils/helpers');
const { emoji: E } = require('../config');

module.exports = {
  category: 'Anti-Raid',
  commands: [
    {
      name: 'antiraid', description: 'Turn anti-raid on/off or view status', usage: '!antiraid <on|off|status>', perm: 'Administrator',
      run: async (c, m, a) => {
        const ar = db.get(m.guild.id).antiraid; const s = (a[0] || 'status').toLowerCase();
        if (s === 'on') { ar.enabled = true; db.save(); return m.reply({ embeds: [ok('Anti-raid **ENABLED**.')] }); }
        if (s === 'off') { ar.enabled = false; db.save(); return m.reply({ embeds: [err('Anti-raid **DISABLED**.')] }); }
        return m.reply({ embeds: [embed([`## ${E.head} Anti-Raid Status`, '',
          `${E.sword} Status: **${ar.enabled ? 'ON' : 'OFF'}**`,
          `${E.sword} Raid mode: **${ar.active ? 'ACTIVE' : 'inactive'}**`,
          `${E.sword} Min account age: **${ar.minAgeDays} day(s)**`,
          `${E.sword} Join limit: **${ar.joinLimit} joins / ${ar.joinWindow}s**`].join('\n'))] });
      },
    },
    {
      name: 'raidmode', description: 'Kick every new joiner while ON', usage: '!raidmode <on|off>', perm: 'Administrator',
      run: async (c, m, a) => {
        const ar = db.get(m.guild.id).antiraid; const s = (a[0] || '').toLowerCase();
        if (!['on', 'off'].includes(s)) return m.reply({ embeds: [err('Use `!raidmode <on|off>`')] });
        ar.active = s === 'on'; if (ar.active) ar.enabled = true; db.save();
        return m.reply({ embeds: [ar.active ? err('Raid mode **ON** - all new joins are kicked.') : ok('Raid mode **OFF**.')] });
      },
    },
    {
      name: 'minage', description: 'Kick accounts younger than N days (0 = off)', usage: '!minage <days>', perm: 'Administrator',
      run: async (c, m, a) => {
        const n = parseInt(a[0]);
        if (isNaN(n) || n < 0 || n > 365) return m.reply({ embeds: [err('Give a number of days between 0 and 365.')] });
        const ar = db.get(m.guild.id).antiraid; ar.minAgeDays = n; db.save();
        return m.reply({ embeds: [ok(n ? `Accounts younger than **${n} day(s)** will be kicked.` : 'Account age filter **disabled**.')] });
      },
    },
    {
      name: 'joinlimit', description: 'Auto raid-mode when N users join in S seconds', usage: '!joinlimit <count> <seconds>', perm: 'Administrator',
      run: async (c, m, a) => {
        const n = parseInt(a[0]), s = parseInt(a[1]);
        if (!n || !s || n < 2 || n > 100 || s < 3 || s > 120) return m.reply({ embeds: [err('Example: `!joinlimit 6 10`')] });
        const ar = db.get(m.guild.id).antiraid; ar.joinLimit = n; ar.joinWindow = s; db.save();
        return m.reply({ embeds: [ok(`Raid trigger: **${n} joins in ${s}s**.`)] });
      },
    },
  ],
};
