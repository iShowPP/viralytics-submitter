import { Client, GatewayIntentBits, Interaction } from 'discord.js';
import { config } from './config';
import { readyEvent } from './events/ready';
import { interactionCreateEvent } from './events/interactionCreate';
import logger from './utils/logger';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
  ],
});

// Register Event Listeners
client.once('ready', (c: Client) => {
  readyEvent.execute(c);
});

client.on('interactionCreate', (i: Interaction) => {
  interactionCreateEvent.execute(i);
});

// Unhandled Exception Catching
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection:', reason);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
});

// Connect to Discord Gateway
client.login(config.env.DISCORD_TOKEN).catch((error) => {
  logger.error('Failed to log in to Discord Gateway:', error);
  process.exit(1);
});
