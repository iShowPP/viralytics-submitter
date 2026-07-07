import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  DISCORD_TOKEN: z.string().min(1, 'DISCORD_TOKEN is required'),
  CLIENT_ID: z.string().min(1, 'CLIENT_ID is required'),
  GUILD_ID: z.string().optional(),
  LOG_CHANNEL_ID: z.string().min(1, 'LOG_CHANNEL_ID is required'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
});

const parseEnv = (): z.infer<typeof envSchema> => {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error('❌ Invalid environment variables:', result.error.format());
    process.exit(1);
  }
  return result.data;
};

export const config = {
  env: parseEnv(),
  bot: {
    primaryColor: 0x22C55E, // Hex #22C55E as integer
    footerText: 'Viralytics',
    systemFooterText: 'Viralytics Submission System',
  },
};
