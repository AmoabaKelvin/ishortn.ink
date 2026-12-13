export type ServerTimingMetric = { name: string; dur: number; desc?: string };

/**
 * Step durations for one request's `Server-Timing` header. Create one per request and pass it
 * down: a Worker isolate serves concurrent requests, so this must never be module state. Only
 * durations and fixed outcome labels go in; never URLs, ids or hostnames.
 */
export class ServerTiming {
  private readonly started = Date.now();
  private readonly metrics: ServerTimingMetric[];

  /** `stages` are steps that ran before this was created; they come first and are not in `total`. */
  constructor(stages: readonly ServerTimingMetric[] = []) {
    this.metrics = [...stages];
  }

  add(name: string, dur: number, desc?: string): void {
    this.metrics.push({ name, dur, desc });
  }

  /** Times `run` whether it resolves or throws, so refused requests are measured too. */
  async measure<T>(name: string, run: () => Promise<T>): Promise<T> {
    const started = Date.now();
    try {
      return await run();
    } finally {
      this.add(name, Date.now() - started);
    }
  }

  /** The header value, ending with `total` (creation to now). */
  header(): string {
    return [...this.metrics, { name: "total", dur: Date.now() - this.started }]
      .map(formatMetric)
      .join(", ");
  }

  /**
   * Runs `run` with a new ServerTiming and adds its header to `resHeaders` (a tRPC response's
   * headers), whether `run` resolves or throws. A batched response gets one entry per procedure.
   * `stages` are the request's context and middleware steps (`ctx.stageTimings`).
   */
  static async around<T>(
    resHeaders: Headers | undefined,
    run: (timing: ServerTiming) => Promise<T>,
    stages?: readonly ServerTimingMetric[],
  ): Promise<T> {
    const timing = new ServerTiming(stages);
    try {
      return await run(timing);
    } finally {
      resHeaders?.append("Server-Timing", timing.header());
    }
  }

  /** Sets the header on `response` and returns it. */
  apply(response: Response): Response {
    response.headers.set("Server-Timing", this.header());
    return response;
  }
}

export function formatMetric({ name, dur, desc }: ServerTimingMetric): string {
  const value = `${name};dur=${Math.max(0, Math.round(dur))}`;
  return desc ? `${value};desc="${desc.replace(/["\\]/g, "")}"` : value;
}
