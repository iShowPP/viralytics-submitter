import { Events, Interaction, GuildMemberRoleManager } from 'discord.js';
import { commands } from '../commands';
import { submitButtonHandler } from '../buttons/submit-button';
import { submissionModalHandler } from '../modals/submission-modal';
import { handleError, AppError } from '../utils/errors';
import logger from '../utils/logger';

export const interactionCreateEvent = {
  name: Events.InteractionCreate,
  async execute(interaction: Interaction): Promise<void> {
    try {
      // 1. Slash Command Handling
      if (interaction.isChatInputCommand()) {
        const command = commands.get(interaction.commandName);
        if (!command) {
          logger.warn(`Command not found: ${interaction.commandName}`);
          return;
        }

        // Admin check: Must be Administrator or have the "Founder" role
        if (command.adminOnly) {
          const member = interaction.member;
          const roles = member && 'roles' in member ? member.roles : null;
          
          let hasFounderRole = false;
          if (roles) {
            if (roles instanceof GuildMemberRoleManager) {
              hasFounderRole = roles.cache.some((role) => role.name.toLowerCase() === 'founder');
            } else if (Array.isArray(roles)) {
              hasFounderRole = roles.some((roleId) => {
                const role = interaction.guild?.roles.cache.get(roleId);
                return role?.name.toLowerCase() === 'founder';
              });
            }
          }

          const isFounder = interaction.memberPermissions?.has('Administrator') || hasFounderRole;

          if (!isFounder) {
            throw new AppError('You must be a Founder or Administrator to use this command.');
          }
        }

        await command.execute(interaction);
        return;
      }

      // 2. Button Handling
      if (interaction.isButton()) {
        if (interaction.customId === submitButtonHandler.customId) {
          await submitButtonHandler.execute(interaction);
        }
        return;
      }

      // 3. Modal Submission Handling
      if (interaction.isModalSubmit()) {
        if (interaction.customId === submissionModalHandler.customId) {
          await submissionModalHandler.execute(interaction);
        }
        return;
      }
    } catch (error) {
      await handleError(interaction, error);
    }
  },
};
