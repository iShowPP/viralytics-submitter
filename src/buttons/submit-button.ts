import { 
  ModalBuilder, 
  TextInputBuilder, 
  TextInputStyle, 
  ActionRowBuilder 
} from 'discord.js';
import { ButtonHandler } from '../types';

export const submitButtonHandler: ButtonHandler = {
  customId: 'submit_clips_button',
  execute: async (interaction) => {
    const modal = new ModalBuilder()
      .setCustomId('submission_modal')
      .setTitle('Submit Clip Links');

    const videoUrlInput = new TextInputBuilder()
      .setCustomId('clip_links')
      .setLabel('Clip Links')
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder('Paste one or multiple video links here, one per line.') // Keep under 100 characters limit!
      .setRequired(true);

    const row = new ActionRowBuilder<TextInputBuilder>().addComponents(videoUrlInput);
    modal.addComponents(row);

    await interaction.showModal(modal);
  },
};
