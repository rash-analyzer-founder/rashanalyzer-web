export interface EngineLine {
  multipv: number;
  depth: number;
  cp?: number;
  mate?: number;
  pvUci: string[];
}

export interface EngineEvalResult {
  fen: string;
  depth: number;
  lines: EngineLine[];
}

export interface StockfishEngineBridge {
  isReady(): boolean;
  warmUp(): Promise<void>;
  evaluatePosition(
    fen: string,
    depth?: number,
    multiPv?: number,
    signal?: AbortSignal
  ): Promise<EngineEvalResult>;
}

class OfflineStockfishBridge implements StockfishEngineBridge {
  private ready = false;
  private sendCommand: ((command: string) => void) | null = null;
  private warmupPromise: Promise<void> | null = null;
  private resolveWarmup: (() => void) | null = null;
  private rejectWarmup: ((error: Error) => void) | null = null;
  private warmupTimer: ReturnType<typeof setTimeout> | null = null;
  private activeSearch: {
    depth: number;
    sideToMove: 'w' | 'b';
    lines: Map<number, EngineLine>;
    cancelled: boolean;
    cancelError: Error | null;
    resolve: (result: EngineEvalResult) => void;
    reject: (error: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  } | null = null;
  private evaluationQueue: Promise<void> = Promise.resolve();

  isReady(): boolean {
    return this.ready;
  }

  attach(sendCommand: (command: string) => void): void {
    this.sendCommand = sendCommand;
    this.ready = false;
    this.warmupPromise = null;
  }

  detach(): void {
    this.sendCommand = null;
    this.ready = false;
    this.fail(new Error('Stockfish engine host was closed.'));
  }

  async warmUp(): Promise<void> {
    if (this.ready || !this.sendCommand) return;
    if (this.warmupPromise) return this.warmupPromise;

    this.warmupPromise = new Promise<void>((resolve, reject) => {
      this.resolveWarmup = resolve;
      this.rejectWarmup = reject;
      this.warmupTimer = setTimeout(() => {
        this.fail(new Error('Stockfish did not finish starting in time.'));
      }, 30000);
      this.sendCommand?.('uci');
    });
    return this.warmupPromise;
  }

  async evaluatePosition(
    fen: string,
    depth = 12,
    multiPv = 2,
    signal?: AbortSignal
  ): Promise<EngineEvalResult> {
    await this.warmUp();
    if (!this.ready || !this.sendCommand) {
      throw new Error('Stockfish is not attached. Open Game Review to start the engine.');
    }
    if (signal?.aborted) {
      const error = new Error('Stockfish analysis was cancelled.');
      error.name = 'AbortError';
      throw error;
    }

    const requestedDepth = Math.max(1, Math.min(20, Math.floor(depth)));
    const requestedLines = Math.max(1, Math.min(4, Math.floor(multiPv)));
    const runSearch = () => this.runSearch(fen, requestedDepth, requestedLines, signal);
    const result = this.evaluationQueue.then(runSearch, runSearch);
    this.evaluationQueue = result.then(
      () => undefined,
      () => undefined
    );
    return result;
  }

  receive(line: string): void {
    if (line === 'uciok') {
      this.sendCommand?.('setoption name Threads value 1');
      this.sendCommand?.('setoption name Hash value 32');
      this.sendCommand?.('isready');
      return;
    }
    if (line === 'readyok') {
      this.ready = true;
      if (this.warmupTimer) clearTimeout(this.warmupTimer);
      this.warmupTimer = null;
      this.resolveWarmup?.();
      this.resolveWarmup = null;
      this.rejectWarmup = null;
      return;
    }

    const search = this.activeSearch;
    if (!search) return;
    if (line.startsWith('info ')) {
      const depthMatch = line.match(/(?:^|\s)depth\s+(\d+)/);
      const multiPvMatch = line.match(/(?:^|\s)multipv\s+(\d+)/);
      const scoreMatch = line.match(/(?:^|\s)score\s+(cp|mate)\s+(-?\d+)/);
      const pvMatch = line.match(/(?:^|\s)pv\s+(.+)$/);
      if (!depthMatch || !scoreMatch) return;

      const lineDepth = Number(depthMatch[1]);
      if (lineDepth < search.depth) return;
      const multipv = multiPvMatch ? Number(multiPvMatch[1]) : 1;
      const score = Number(scoreMatch[2]) * (search.sideToMove === 'w' ? 1 : -1);
      const previous = search.lines.get(multipv);
      if (previous && previous.depth > lineDepth) return;
      search.lines.set(multipv, {
        multipv,
        depth: lineDepth,
        ...(scoreMatch[1] === 'cp' ? { cp: score } : { mate: score }),
        pvUci: pvMatch ? pvMatch[1].trim().split(/\s+/) : [],
      });
      return;
    }
    if (line.startsWith('bestmove ')) {
      clearTimeout(search.timer);
      this.activeSearch = null;
      if (search.cancelled) {
        search.reject(search.cancelError ?? new Error('Stockfish analysis was cancelled.'));
        return;
      }
      const lines = [...search.lines.values()].sort((a, b) => a.multipv - b.multipv);
      if (lines.length === 0) {
        search.reject(new Error('Stockfish returned no evaluation for this position.'));
      } else {
        search.resolve({ fen: '', depth: search.depth, lines });
      }
    }
  }

  fail(error: Error): void {
    this.ready = false;
    this.warmupPromise = null;
    if (this.warmupTimer) clearTimeout(this.warmupTimer);
    this.warmupTimer = null;
    this.rejectWarmup?.(error);
    this.resolveWarmup = null;
    this.rejectWarmup = null;

    if (this.activeSearch) {
      clearTimeout(this.activeSearch.timer);
      this.activeSearch.reject(error);
      this.activeSearch = null;
    }
  }

  private runSearch(
    fen: string,
    depth: number,
    multiPv: number,
    signal?: AbortSignal
  ): Promise<EngineEvalResult> {
    return new Promise<EngineEvalResult>((resolve, reject) => {
      if (!this.sendCommand || !this.ready) {
        reject(new Error('Stockfish engine is not ready.'));
        return;
      }

      if (signal?.aborted) {
        const error = new Error('Stockfish analysis was cancelled.');
        error.name = 'AbortError';
        reject(error);
        return;
      }

      let abortSearch: (() => void) | null = null;
      const timer = setTimeout(() => {
        this.sendCommand?.('stop');
        this.activeSearch = null;
        if (abortSearch) signal?.removeEventListener('abort', abortSearch);
        reject(new Error(`Stockfish analysis timed out at depth ${depth}.`));
      }, 90000);
      this.activeSearch = {
        depth,
        sideToMove: fen.split(' ')[1] === 'b' ? 'b' : 'w',
        lines: new Map(),
        cancelled: false,
        cancelError: null,
        resolve: (result) => {
          if (abortSearch) signal?.removeEventListener('abort', abortSearch);
          resolve({ ...result, fen });
        },
        reject: (error) => {
          if (abortSearch) signal?.removeEventListener('abort', abortSearch);
          reject(error);
        },
        timer,
      };
      abortSearch = () => {
        const search = this.activeSearch;
        if (!search || search.cancelled) return;
        search.cancelled = true;
        search.cancelError = new Error('Stockfish analysis was cancelled.');
        search.cancelError.name = 'AbortError';
        this.sendCommand?.('stop');
        clearTimeout(search.timer);
      };
      signal?.addEventListener('abort', abortSearch, { once: true });
      this.sendCommand(`setoption name MultiPV value ${multiPv}`);
      this.sendCommand(`position fen ${fen}`);
      this.sendCommand(`go depth ${depth}`);
    });
  }
}

export const stockfishBridge = new OfflineStockfishBridge();
