export interface EngineLine {
  multipv: number;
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
  evaluatePosition(fen: string, depth?: number, multiPv?: number): Promise<EngineEvalResult>;
}

/**
 * Scaffold bridge for offline Stockfish (JSI native module in Dev Build or WASM fallback on Web).
 */
class OfflineStockfishBridge implements StockfishEngineBridge {
  private ready = false;

  isReady(): boolean {
    return this.ready;
  }

  async warmUp(): Promise<void> {
    // TODO(Milestone 4): Initialize native Stockfish JSI / WebView stockfish.wasm worker.
    this.ready = true;
  }

  async evaluatePosition(
    fen: string,
    depth = 12,
    _multiPv = 2
  ): Promise<EngineEvalResult> {
    return {
      fen,
      depth,
      lines: [
        {
          multipv: 1,
          cp: 20,
          pvUci: [],
        },
      ],
    };
  }
}

export const stockfishBridge: StockfishEngineBridge = new OfflineStockfishBridge();
