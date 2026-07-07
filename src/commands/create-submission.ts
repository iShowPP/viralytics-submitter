import { 
  SlashCommandBuilder, 
  PermissionFlagsBits, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle,
  EmbedBuilder,
  TextChannel,
  GuildMemberRoleManager
} from 'discord.js';
import { Command } from '../types';
import { config } from '../config';
import { AppError } from '../utils/errors';

export const createSubmissionCommand: Command = {
  data: new SlashCommandBuilder()
    .setName('create-submission')
    .setDescription('Deploy the Viralytics Campaign Submission banner (Admin/Founder Only)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  adminOnly: true,
  execute: async (interaction) => {
    // 1. Double check permission: User must be Administrator or have the "Founder" role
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
      throw new AppError('You must be a Founder or Administrator to deploy the submission banner.');
    }

    // 2. Reply ephemerally to the user who ran the command (only they will see this response)
    await interaction.reply({
      content: '📤 **Deploying the persistent clip submission banner to this channel...**',
      ephemeral: true,
    });

    // 3. Send the public banner directly to the channel from the bot (hiding the "used command" header)
    const embed = new EmbedBuilder()
      .setColor(config.bot.primaryColor)
      .setTitle('📤 Submit Your Clips')
      .setDescription(
        'Submit your clip links here. Click the button below and paste one or multiple video links. Only valid URLs are accepted. After submitting, your clips will be sent privately to our founders for review.'
      )
      .setFooter({ text: config.bot.footerText })
      .setTimestamp();

    const submitButton = new ButtonBuilder()
      .setCustomId('submit_clips_button')
      .setLabel('Submit Clips')
      .setEmoji('📤')
      .setStyle(ButtonStyle.Success); // Green success button

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(submitButton);

    const channel = interaction.channel;
    if (channel && channel instanceof TextChannel) {
      await channel.send({
        embeds: [embed],
        components: [row],
      });
    }
  },
};
