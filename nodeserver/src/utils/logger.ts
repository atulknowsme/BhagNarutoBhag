import { mkdirSync } from 'node:fs';
import { basename, join } from 'node:path';

import pino from 'pino';
import pretty from 'pino-pretty';

type LogLevel = 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace';

const resolveNodeserverRoot = () => {
  const currentDirectory = process.cwd();
  return basename(currentDirectory) === 'nodeserver' ? currentDirectory : join(currentDirectory, 'nodeserver');
};

const getLogDirectory = () => {
  const logDirectory = join(resolveNodeserverRoot(), 'log');
  mkdirSync(logDirectory, { recursive: true });
  return logDirectory;
};

export const getDailyLogFilePath = (nodeEnv: string, date = new Date()) => {
  const isoDate = date.toISOString().slice(0, 10);
  return join(getLogDirectory(), `${nodeEnv}-${isoDate}.log`);
};

const createFileStream = (nodeEnv: string) =>
  pretty({
    colorize: false,
    destination: getDailyLogFilePath(nodeEnv),
    mkdir: true,
    ignore: 'pid,hostname',
    translateTime: 'SYS:standard',
    singleLine: true,
  });

const createConsoleStream = () =>
  pretty({
    colorize: true,
    destination: 1,
    ignore: 'pid,hostname',
    translateTime: 'SYS:standard',
    singleLine: true,
    messageFormat: '{levelLabel}: {msg}',
  });

export const buildLogger = (nodeEnv: string, level: LogLevel) =>
  pino(
    {
      level,
      base: undefined,
      timestamp: pino.stdTimeFunctions.isoTime,
      formatters: {
        level(label) {
          return { level: label };
        },
      },
    },
    pino.multistream([
      { stream: createFileStream(nodeEnv) },
      { stream: createConsoleStream() },
    ]),
  );
