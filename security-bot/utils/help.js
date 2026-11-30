const {
  ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize,
  ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, MessageFlags,
} = require('discord.js');
const cfg = require('../config');
const E = cfg.emoji;

const text = s => new TextDisplayBuilder().setContent(s);
const sep = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);
const footer = (client, user) => `-# ${client.user.username} by ${cfg.credit} | ${user.username} • <t:${Math.floor(Date.now() / 1000)}:F>`;

function selectRow(client, cat, idx, userId) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId(`hc_sel_${userId}_${idx}`)
    .setPlaceholder(`${cat.toUpperCase()} CMD`)
    .addOptions(client.categories.get(cat).map(c => ({
      label: `${cfg.prefix}${c.name}`,
      description: c.description.slice(0, 100),
      value: c.name,
    })));
  return new ActionRowBuilder().addComponents(menu);
}

function navRow(userId, page, total) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`hc_nav_${userId}_${(page - 1 + total) % total}`).setEmoji('◀️').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`hc_del_${userId}`).setEmoji('🗑️').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`hc_nav_${userId}_${(page + 1) % total}`).setEmoji('▶️').setStyle(ButtonStyle.Secondary),
  );
}

const supportRow = () => new ActionRowBuilder().addComponents(
  new ButtonBuilder().setLabel('Support').setEmoji('ℹ️').setStyle(ButtonStyle.Link).setURL(cfg.supportUrl),
);

// page 0 = home, page 1..N = one page per category
function render(client, user, page = 0) {
  const cats = [...client.categories.keys()];
  const total = cats.length + 1;
  const c = new ContainerBuilder().setAccentColor(cfg.color);

  if (page === 0) {
    const users = client.guilds.cache.reduce((n, g) => n + g.memberCount, 0);
    c.addTextDisplayComponents(text(`# ${client.user.username.toUpperCase()} - Help Centre !!`))
      .addSeparatorComponents(sep())
      .addTextDisplayComponents(text([
        `${E.skull} **TYPE -** \`ANTI-NUKE\``,
        `${E.skull} **SERVING -** \`${users.toLocaleString('en-US')} users\``,
        `${E.skull} **PREFIX -** \`${cfg.prefix}\``,
        `${E.skull} **COMMANDS -** \`${client.cmdList.length}\``,
      ].join('\n')))
      .addSeparatorComponents(sep())
      .addTextDisplayComponents(text(`## ${E.head} MAIN FEATURES -`));
    cats.forEach((cat, idx) => c.addActionRowComponents(selectRow(client, cat, idx, user.id)));
  } else {
    const cat = cats[page - 1];
    c.addTextDisplayComponents(text(`# ${E.head} ${cat}`))
      .addSeparatorComponents(sep())
      .addTextDisplayComponents(text(client.categories.get(cat).map(x => `${E.sword} \`${cfg.prefix}${x.name}\` - ${x.description}`).join('\n')));
  }

  c.addSeparatorComponents(sep())
    .addActionRowComponents(navRow(user.id, page, total))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(text(footer(client, user)));

  return { components: [c, supportRow()], flags: MessageFlags.IsComponentsV2 };
}

// single command card
function detail(client, cmd) {
  const lines = [
    `${E.sword} **Description -** ${cmd.description}`,
    `${E.sword} **Usage -** \`${cmd.usage}\``,
    `${E.sword} **Category -** \`${cmd.category}\``,
    `${E.sword} **Permission -** \`${cmd.perm === 'owner' ? 'Server Owner' : cmd.perm || 'Everyone'}\``,
  ];
  if (cmd.aliases?.length) lines.push(`${E.sword} **Aliases -** ${cmd.aliases.map(x => `\`${x}\``).join(', ')}`);
  const c = new ContainerBuilder().setAccentColor(cfg.color)
    .addTextDisplayComponents(text(`# ${E.head} ${cfg.prefix}${cmd.name}`))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(text(lines.join('\n')));
  return { components: [c], flags: MessageFlags.IsComponentsV2 };
}

module.exports = { render, detail };
