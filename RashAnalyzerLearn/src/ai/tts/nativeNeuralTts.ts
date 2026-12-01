import type { VoiceSpeed } from '@/state/AppStateContext';

export interface TtsSynthesisResult {
  audioUri: string;
  cached: boolean;
}

export interface NeuralTtsBackend {
  isReady(): boolean;
  warmUp(): Promise<void>;
  synthesizeToFile(text: string, speed: VoiceSpeed): Promise<TtsSynthesisResult | null>;
}

/**
 * Scaffold adapter for bundled Piper / Kokoro ONNX neural TTS via sherpa-onnx.
 * In Expo Go / Web before native bindings are linked, safely reports unavailable
 * without falling back to robotic OS SpeechSynthesis.
 */
class BundledNeuralTtsAdapter implements NeuralTtsBackend {
  private initialized = false;
  private available = false;

  isReady(): boolean {
    return this.initialized && this.available;
  }

  async warmUp(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    // TODO(Milestone 4): Copy bundled assets/ai/tts/piper-coach.onnx + espeak-ng-data
    // into FileSystem.documentDirectory/ai/tts/ and initialize sherpa-onnx native TTS.
    this.available = false;
  }

  async synthesizeToFile(_text: string, _speed: VoiceSpeed): Promise<TtsSynthesisResult | null> {
    if (!this.available) return null;
    return null;
  }
}

export const neuralTts: NeuralTtsBackend = new BundledNeuralTtsAdapter();
