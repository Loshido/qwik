import type { WorkerInputMessage, WorkerOutputMessage, StaticGenerateOptions } from '../types';
import { createSystem } from './deno-system';
import { workerThread } from '../worker-thread';

let initialized = false;
let handler: ((message: WorkerInputMessage) => Promise<WorkerOutputMessage>) | null = null;

self.addEventListener('message', async (event) => {
  const msg = event.data;
  if (msg.type === 'init' && !initialized) {
    try {
      const opts: StaticGenerateOptions = msg.opts;
      const sys = await createSystem(opts);
      sys.createWorkerProcess = (onMessage) => (handler = onMessage);
      await workerThread(sys);
      initialized = true;
    } catch (error) {
      self.postMessage({
        type: 'error',
        error,
      });
    } finally {
      return;
    }
  } else if (initialized && handler) {
    self.postMessage(await handler(msg));
  }
});
