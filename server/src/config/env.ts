import dotenv from 'dotenv';

dotenv.config();

interface EnvConfig {
  PORT: number;
  MONGODB_URI: string;
  REDIS_HOST: string;
  REDIS_PORT: number;
  GEMINI_API_KEY: string;
  NODE_ENV: string;
  CORS_ORIGIN: string;
}

const getEnvVariable = (key: string, defaultValue?: string): string => {
  const value = process.env[key] || defaultValue;
  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
};

export const env: EnvConfig = {
  PORT: parseInt(getEnvVariable('PORT', '3001'), 10),
  MONGODB_URI: getEnvVariable('MONGODB_URI', 'mongodb://localhost:27017/polyglotchat'),
  REDIS_HOST: getEnvVariable('REDIS_HOST', 'localhost'),
  REDIS_PORT: parseInt(getEnvVariable('REDIS_PORT', '6379'), 10),
  GEMINI_API_KEY: getEnvVariable('GEMINI_API_KEY'),
  NODE_ENV: getEnvVariable('NODE_ENV', 'development'),
  CORS_ORIGIN: getEnvVariable('CORS_ORIGIN', 'http://localhost:5173'),
};
