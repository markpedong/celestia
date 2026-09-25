// OpenNext generates this module before Wrangler bundles the Worker.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore The generated module is intentionally not checked into source control.
import openNextWorker from './.open-next/worker.js';

type RuntimeEnv = {
  CRON_SECRET?: string;
  [key: string]: unknown;
};

type WorkerContext = {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
};

type ScheduledController = {
  cron: string;
  scheduledTime: number;
  noRetry(): void;
};

const worker = {
  fetch(request: Request, env: RuntimeEnv, ctx: WorkerContext) {
    return openNextWorker.fetch(request, env, ctx);
  },

  async scheduled(controller: ScheduledController, env: RuntimeEnv, ctx: WorkerContext) {
    void controller;
    const secret = env.CRON_SECRET;
    if (!secret) {
      throw new Error('CRON_SECRET is not configured.');
    }

    const response = await openNextWorker.fetch(
      new Request('https://celestia.internal/api/internal/account-deletions', {
        headers: { Authorization: `Bearer ${secret}` },
      }),
      env,
      ctx,
    );

    if (!response.ok) {
      throw new Error(`Account-deletion reconciliation returned HTTP ${response.status}.`);
    }
  },
};

export default worker;
