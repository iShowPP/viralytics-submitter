import { 
  Client, 
  Events, 
  ActivityType, 
  TextChannel, 
  EmbedBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  ActionRowBuilder,
  AttachmentBuilder,
  ChannelType
} from 'discord.js';
import { config } from '../config';
import logger from '../utils/logger';
import path from 'path';
import fs from 'fs';

export const readyEvent = {
  name: Events.ClientReady,
  once: true,
  async execute(client: Client): Promise<void> {
    logger.info(`🚀 Logged in as ${client.user?.tag}! Bot is ready.`);
    
    client.user?.setActivity('Viralytics Submissions', {
      type: ActivityType.Watching,
    });

    // Automatically check and deploy the submission banner to the submit channel on boot
    try {
      // Find the guild (server) the bot is in
      const guild = client.guilds.cache.first();
      if (!guild) {
        logger.warn('Bot is not in any Discord servers yet. Skipping auto-banner deployment.');
        return;
      }

      // Fetch all channels from Discord API (do not rely on empty local cache on boot)
      const channels = await guild.channels.fetch();

      // Log available channels to troubleshoot name mismatches
      const channelNames = channels.map((c) => c ? `${c.name} (${c.type})` : 'null').join(', ');
      logger.info(`Available channels in guild: [ ${channelNames} ]`);

      // Look for a text channel matching our submit keywords (exclude the log channel and any log/staff channels)
      const submitChannel = channels.find(
        (c) => 
          c !== null && 
          c.type === ChannelType.GuildText && 
          c.id !== config.env.LOG_CHANNEL_ID &&
          !c.name.toLowerCase().includes('log') &&
          !c.name.toLowerCase().includes('staff') && (
            c.name.toLowerCase() === 'submit-clips' || 
            c.name.toLowerCase() === 'clip-submissions' ||
            c.name.toLowerCase() === 'submit-here' ||
            c.name.toLowerCase().includes('submit') ||
            c.name.toLowerCase().includes('clip')
          )
      ) as TextChannel | undefined;

      if (!submitChannel) {
        logger.warn('Could not find a text channel named "submit-clips" or "clip-submissions" for auto-deployment.');
        return;
      }

      // Fetch last 50 messages to check if banner is already posted
      const messages = await submitChannel.messages.fetch({ limit: 50 });
      const bannerExists = messages.some(
        (msg) => 
          msg.author.id === client.user?.id && 
          msg.embeds.length > 0 && 
          msg.embeds[0].title === 'Video Submissions'
      );

      if (bannerExists) {
        logger.info(`Submission banner already exists in #${submitChannel.name}. Skipping auto-deployment.`);
        return;
      }

      // Prepare banner image attachment
      const imagePath = path.join(process.cwd(), 'submit_video_banner.jpg');
      const files: AttachmentBuilder[] = [];
      
      const embed = new EmbedBuilder()
        .setColor(config.bot.primaryColor)
        .setTitle('Video Submissions')
        .setDescription('Submit your video using the button below.');

      if (fs.existsSync(imagePath)) {
        const attachment = new AttachmentBuilder(imagePath, { name: 'submit_video_banner.jpg' });
        files.push(attachment);
        embed.setImage('attachment://submit_video_banner.jpg');
      } else {
        logger.warn(`Banner image not found at ${imagePath}. Deploying embed without image.`);
      }

      const submitButton = new ButtonBuilder()
        .setCustomId('submit_clips_button')
        .setLabel('Submit video')
        .setStyle(ButtonStyle.Primary); // Blurple button matching original design

      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(submitButton);

      await submitChannel.send({
        embeds: [embed],
        components: [row],
        files: files
      });

      logger.info(`Successfully auto-deployed campaign submission banner to #${submitChannel.name}!`);

    } catch (err) {
      logger.error('Failed auto-deploying submission banner on startup:', err);
    }
  },
};
