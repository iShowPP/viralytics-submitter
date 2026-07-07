import { Interaction, EmbedBuilder, MessageFlags } from 'discord.js';
import { config } from '../config';
import logger from './logger';

export class AppError extends Error {
  constructor(public message: string, public isUserFacing = true) {
    super(message);
    this.name = 'AppError';
  }
}

export const handleError = async (interaction: Interaction, error: unknown): Promise<void> => {
  logger.error('Unhandled interaction error:', error);

  const message = error instanceof AppError && error.isUserFacing
    ? error.message
    : 'An unexpected error occurred while processing your request. Please try again later.';

  const embed = new EmbedBuilder()
    .setColor(0xEF4444) // Red for errors
    .setTitle('❌ Error')
    .setDescription(message)
    .setFooter({ text: config.bot.footerText })
    .setTimestamp();

  try {
    if (interaction.isRepliable()) {
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ embeds: [embed], flags: MessageFlags.Ephemeral });
      } else {
        await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
      }
    }
  } catch (replyError) {
    logger.error('Failed to send error response to Discord:', replyError);
  }
};
