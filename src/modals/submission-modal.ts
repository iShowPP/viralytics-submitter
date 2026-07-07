import { 
  EmbedBuilder, 
  TextChannel, 
  MessageFlags 
} from 'discord.js';
import { ModalHandler } from '../types';
import { config } from '../config';
import { AppError } from '../utils/errors';
import logger from '../utils/logger';
import fs from 'fs';
import path from 'path';

// Local file-based duplicate store path
const DB_FILE_PATH = path.join(process.cwd(), 'submitted_links.json');

// Helper to load registered links
const loadLinks = (): string[] => {
  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const data = fs.readFileSync(DB_FILE_PATH, 'utf-8');
      return JSON.parse(data) as string[];
    }
  } catch (err) {
    logger.error('Failed to read duplicate store file:', err);
  }
  return [];
};

// Helper to save registered links
const saveLinks = (links: string[]): void => {
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(links, null, 2), 'utf-8');
  } catch (err) {
    logger.error('Failed to write duplicate store file:', err);
  }
};

export const submissionModalHandler: ModalHandler = {
  customId: 'submission_modal',
  execute: async (interaction) => {
    // 1. Defer response immediately to keep Discord happy
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const rawLinksText = interaction.fields.getTextInputValue('clip_links');
    
    // 2. Parse and normalize lines, removing duplicates within the same input text area
    const uniqueInputLinks = Array.from(
      new Set(
        rawLinksText
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.length > 0)
      )
    );

    if (uniqueInputLinks.length === 0) {
      throw new AppError('Submission cannot be empty. Please enter at least one valid video link.');
    }

    // 3. Validation: Verify that every single non-empty line is a valid URL
    for (const link of uniqueInputLinks) {
      try {
        const parsedUrl = new URL(link);
        if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
          throw new Error('Invalid protocol');
        }
      } catch (_err) {
        throw new AppError(
          `Invalid URL detected: "${link}".\n\nPlease verify all links start with http:// or https:// and correct or remove any invalid ones.`
        );
      }
    }

    // 4. Duplicate Check: Separate new links from previously submitted links
    const savedLinksList = loadLinks();
    const newLinks: string[] = [];
    const duplicateLinks: string[] = [];

    for (const link of uniqueInputLinks) {
      if (savedLinksList.includes(link)) {
        duplicateLinks.push(link);
      } else {
        newLinks.push(link);
      }
    }

    // If ALL submitted links are duplicates, show error
    if (newLinks.length === 0) {
      throw new AppError(
        `All submitted links have already been submitted previously:\n\n${duplicateLinks.join('\n')}`
      );
    }

    // 5. Send to Founder Logs Channel
    try {
      const logChannel = await interaction.client.channels.fetch(config.env.LOG_CHANNEL_ID);

      if (!logChannel || !(logChannel instanceof TextChannel)) {
        logger.error(`Founder logs channel (${config.env.LOG_CHANNEL_ID}) not found or is not a text channel.`);
        throw new Error('Logs channel misconfigured.');
      }

      // Build fields list
      const fields = [
        { 
          name: 'Submitted By:', 
          value: `<@${interaction.user.id}>\n**Username:** ${interaction.user.username}\n**Discord ID:** ${interaction.user.id}`
        },
        { 
          name: 'Submitted At:', 
          value: `<t:${Math.floor(Date.now() / 1000)}:F>`
        }
      ];

      // Safe Chunking: Discord restricts each field value to max 1024 characters.
      // We partition new links into chunks of max 1000 characters.
      let currentFieldContent = '';
      let chunkIndex = 1;

      for (const link of newLinks) {
        if (currentFieldContent.length + link.length + 2 > 1000) {
          fields.push({
            name: `Clip Links (Part ${chunkIndex}):`,
            value: currentFieldContent.trim()
          });
          currentFieldContent = '';
          chunkIndex++;
        }
        currentFieldContent += link + '\n';
      }

      if (currentFieldContent.trim().length > 0) {
        fields.push({
          name: chunkIndex > 1 ? `Clip Links (Part ${chunkIndex}):` : 'Clip Links:',
          value: currentFieldContent.trim()
        });
      }

      // If there were any duplicates, log that information on the log embed as well
      if (duplicateLinks.length > 0) {
        const dupesValue = duplicateLinks.join('\n');
        // If duplicates fit in a single field, add it, otherwise truncate nicely
        fields.push({
          name: '⚠️ Skipped Duplicate Links:',
          value: dupesValue.length <= 1000 ? dupesValue : `${duplicateLinks.slice(0, 10).join('\n')}\n...and ${duplicateLinks.length - 10} more`
        });
      }

      logger.info('Attempting to validate embed fields: ' + JSON.stringify(fields));

      const logEmbed = new EmbedBuilder()
        .setColor(config.bot.primaryColor)
        .setTitle('New Clip Submission')
        .setFooter({ text: config.bot.systemFooterText })
        .setTimestamp();

      try {
        // Add fields one by one to isolate the error if one fails
        for (const field of fields) {
          logEmbed.addFields(field);
        }
      } catch (validationErr: any) {
        logger.error('Embed validation failed on addFields: ' + (validationErr?.message || validationErr));
        throw validationErr;
      }

      await logChannel.send({ embeds: [logEmbed] });

      // Save new links to duplicate prevention list
      saveLinks([...savedLinksList, ...newLinks]);

      // 6. Reply to User
      let replyMessage = `✅ **${newLinks.length} clip(s) have been submitted successfully.**\n\nOur team will review them shortly.`;
      if (duplicateLinks.length > 0) {
        replyMessage += `\n\n⚠️ *Note: ${duplicateLinks.length} previously submitted link(s) were automatically skipped.*`;
      }

      await interaction.editReply({
        content: replyMessage,
      });

    } catch (err) {
      if (err instanceof AppError) throw err;
      logger.error('Failed to forward clip submission to founder logs:', err);
      throw new AppError('Failed to submit clips. Please notify an administrator that the logs channel is misconfigured.');
    }
  },
};
