const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'data', 'db.json');
fs.mkdirSync(path.dirname(FILE), { recursive: true });

let data = {};
try { data = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
let timer = null;

function save() {
  clearTimeout(timer);
  timer = setTimeout(() => fs.writeFile(FILE, JSON.stringify(data, null, 2), () => {}), 500);
}

const defaults = () => ({
  antinuke: {
    enabled: true, punishment: 'ban', windowSec: 10,
    limits: { channelDelete: 2, channelCreate: 3, roleDelete: 2, roleCreate: 3, roleUpdate: 3, ban: 3, kick: 3, webhook: 2, botAdd: 1 },
  },
  whitelist: [],
  permguard: true,
  logChannel: null,
  antiraid: { enabled: true, active: false, minAgeDays: 0, joinLimit: 6, joinWindow: 10 },
  automod: { antilink: false, antiinvite: false, antispam: false, massmention: false, anticaps: false, badwordsOn: false, badwords: [] },
  verification: { roleId: null, channelId: null },
  warns: {},
  backups: {},
  panic: null,
});

function merge(t, d) {
  for (const k of Object.keys(d)) {
    if (t[k] === undefined) t[k] = d[k];
    else if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) merge(t[k], d[k]);
  }
  return t;
}

function get(id) {
  if (!data[id]) data[id] = {};
  return merge(data[id], defaults());
}

module.exports = { get, save };
