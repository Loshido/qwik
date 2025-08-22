import type { StaticGenerateOptions } from '../types';
import { createSystem } from './deno-system';
import { mainThread } from '../main-thread';

export async function generate(opts: StaticGenerateOptions) {
  const sys = await createSystem(opts);
  const result = await mainThread(sys);
  return result;
}
