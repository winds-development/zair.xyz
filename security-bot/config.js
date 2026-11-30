module.exports = {
  prefix: '!',
  color: 0x2b2d31,
  credit: 'WINDS™',
  supportUrl: 'https://dc.gg/winds.dev',
  ownerIds: (process.env.OWNER_IDS || '').split(',').map(s => s.trim()).filter(Boolean),
  status: {
    text: 'Fucking Nukers | dc.gg/winds.dev',
    url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw', // must be a Twitch/YouTube link for the streaming badge
  },
  emoji: {
    skull: '<:skullomen:1572690851556102195>',        // used in place of red dots
    head: '<:surat_aura_imp:1572689928674869419>',    // after every heading
    sword: '<:swords:1572689639507099648>',           // command / list points
    chokh: '<a:chokh_sesh:1572690147575865377>',      // after nuker punishment
  },
};
