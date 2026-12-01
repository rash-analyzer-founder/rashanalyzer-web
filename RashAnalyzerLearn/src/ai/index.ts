import { neuralTts } from './tts/nativeNeuralTts';
import { stockfishBridge } from './chess/stockfishBridge';

export interface AiCapabilityStatus {
  neuralTtsReady: boolean;
  stockfishReady: boolean;
  warmedUp: boolean;
}

class RashAiCoordinator {
  private warmedUp = false;

  async warmUp(): Promise<void> {
    if (this.warmedUp) return;
    await Promise.allSettled([neuralTts.warmUp(), stockfishBridge.warmUp()]);
    this.warmedUp = true;
  }

  getStatus(): AiCapabilityStatus {
    return {
      neuralTtsReady: neuralTts.isReady(),
      stockfishReady: stockfishBridge.isReady(),
      warmedUp: this.warmedUp,
    };
  }
}

export const RashAI = new RashAiCoordinator();
