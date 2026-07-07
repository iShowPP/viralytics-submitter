# 🎬 Viralytics Clip Submission Bot

A simplified, high-speed Discord bot built with **Node.js**, **discord.js v14**, and **TypeScript**. The bot collects clip links from creators via an interactive modal and forwards them instantly to a private founder review channel (`#clip-logs`).

---

## 🚀 Features
- **📤 Submit Clips Banner**: Deploys a styled green banner with an interactive submission button (`/create-submission`).
- **Interactive Modal**: Opens instantly to collect multiple links (one per line).
- **Format Validation**: Only allows valid URLs, ignoring empty lines and informing creators of any malformed entries.
- **Founder Logs Channel (`#clip-logs`)**: Automatically forwards submitted links along with the submitter's username and ID.

---

## 🛠 Configuration (`.env`)
Create a `.env` file in the root folder:
```env
DISCORD_TOKEN=your_discord_bot_token_here
CLIENT_ID=your_discord_client_application_id_here
GUILD_ID=your_optional_discord_guild_id
LOG_CHANNEL_ID=your_founder_log_channel_id_here
```

---

## 💻 Getting Started (Local Development)

### 1. Installation
```bash
npm install
```

### 2. Deploy Slash Commands
```bash
npm run deploy-commands
```

### 3. Run Bot
```bash
npm run dev
```

---

## 🐳 Docker Deployment
Build and run the bot container:
```bash
docker-compose up --build -d
```
