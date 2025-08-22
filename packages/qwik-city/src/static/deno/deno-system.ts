/* eslint-disable no-console */
import type { StaticGenerateOptions, System } from '../types';
import fs from 'fs';
import { dirname, join } from 'node:path';
import { patchGlobalThis } from '../../middleware/node/node-fetch';
import { createDenoMainProcess } from './deno-main';
import { normalizePath } from '../../utils/fs';
import { hrtime } from 'node:process';

// Prevents types warning
declare const Deno: any;

/** @public */
export async function createSystem(opts: StaticGenerateOptions) {
  patchGlobalThis();

  const createWriteStream = (filePath: string) => {
    return fs.createWriteStream(filePath, {
      flags: 'w',
    });
  };

  const NS_PER_SEC = 1e9;
  const MS_PER_NS = 1e-6;

  const createTimer = () => {
    const start = hrtime();
    return () => {
      const diff = hrtime(start);
      return (diff[0] * NS_PER_SEC + diff[1]) * MS_PER_NS;
    };
  };

  const createLogger = async () => {
    return {
      debug: opts.log === 'debug' ? console.debug.bind(console) : () => {},
      error: console.error.bind(console),
      info: console.info.bind(console),
    };
  };

  const outDir = normalizePath(opts.outDir);

  const basePathname = opts.basePathname || '/';
  const basenameLen = basePathname.length;

  const getRouteFilePath = (pathname: string, isHtml: boolean) => {
    pathname = pathname.slice(basenameLen);
    if (isHtml) {
      if (!pathname.endsWith('.html')) {
        if (pathname.endsWith('/')) {
          pathname += 'index.html';
        } else {
          pathname += '/index.html';
        }
      }
    } else {
      if (pathname.endsWith('/')) {
        pathname = pathname.slice(0, -1);
      }
    }
    return join(outDir, pathname);
  };

  const getDataFilePath = (pathname: string) => {
    pathname = pathname.slice(basenameLen);
    if (pathname.endsWith('/')) {
      pathname += 'q-data.json';
    } else {
      pathname += '/q-data.json';
    }
    return join(outDir, pathname);
  };

  const sys: System = {
    createMainProcess: null,
    // useless with deno worker
    createWorkerProcess: (a) => a,
    createLogger,
    getOptions: () => opts,
    ensureDir,
    createWriteStream,
    createTimer,
    access,
    getRouteFilePath,
    getDataFilePath,
    getEnv: (key) => Deno.env.get(key),
    platform: {
      static: true,
      deno: Deno.version.deno,
    },
  };
  sys.createMainProcess = () => createDenoMainProcess(sys, opts);

  return sys;
}

export const ensureDir = async (filePath: string) => {
  try {
    await Deno.mkdir(dirname(filePath), { recursive: true });
  } catch (error) {
    if (!(error instanceof Deno.errors.AlreadyExists)) {
      throw error;
    }
  }
};

export const access = async (path: string) => {
  try {
    await Deno.stat(path);
    return true;
  } catch {
    return false;
  }
};
