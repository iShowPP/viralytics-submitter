import { Collection } from 'discord.js';
import { Command } from '../types';
import { createSubmissionCommand } from './create-submission';

export const commands = new Collection<string, Command>();

const commandList: Command[] = [
  createSubmissionCommand,
];

commandList.forEach((cmd) => {
  commands.set(cmd.data.name, cmd);
});
