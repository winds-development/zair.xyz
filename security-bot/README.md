# Advanced Security Bot (discord.js v14)

## Setup
1. Discord Developer Portal -> your app -> **Bot**:
   - Turn ON **Server Members Intent** and **Message Content Intent**
2. Copy `.env.example` to `.env` and fill in `TOKEN` (and `OWNER_IDS`, comma separated).
   On Replit: add `TOKEN` and `OWNER_IDS` in **Secrets**.
3. `npm install`
4. `npm start`
5. Invite the bot with `!invite` (or OAuth2 URL with Administrator).
6. IMPORTANT: drag the bot's role to the **very top** of your role list.
7. Run `!logs set #channel`, `!backup create` and `!whitelist add @trusted`.

## Custom emojis
The emojis in `config.js` only render if the bot is in the server that owns them
(or you upload them as Application Emojis in the Developer Portal).

## Notes
- Anti-nuke config commands are **server-owner only** (or IDs in OWNER_IDS).
- Whitelisted users + owner + OWNER_IDS are immune to anti-nuke / perm guard / auto-mod.
- `!panic` strips dangerous perms from all roles it can edit and locks the server; `!unpanic` restores them.
- Settings are stored in `data/db.json`.
