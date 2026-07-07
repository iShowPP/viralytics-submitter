import { REST, Routes } from 'discord.js';
import { config } from './config';
import { commands } from './commands';
import logger from './utils/logger';

const deploy = async (): Promise<void> => {
  const rest = new REST({ version: '10' }).setToken(config.env.DISCORD_TOKEN);

  const commandData = commands.map((cmd) => cmd.data.toJSON());

  try {
    logger.info(`Started refreshing ${commandData.length} application (/) commands.`);

    if (config.env.GUILD_ID) {
      // Fast Guild deployment for development
      await rest.put(
        Routes.applicationGuildCommands(config.env.CLIENT_ID, config.env.GUILD_ID),
        { body: commandData }
      );
      logger.info(`Successfully reloaded application (/) commands for development Guild ID: ${config.env.GUILD_ID}`);
    } else {
      // Global deployment for production
      await rest.put(
        Routes.applicationCommands(config.env.CLIENT_ID),
        { body: commandData }
      );
      logger.info('Successfully reloaded application (/) commands globally across Discord.');
    }
  } catch (error) {
    logger.error('Error deploying application commands:', error);
    process.exit(1);
  }
};

deploy();
