import type { VoiceSpeed } from '@/state/AppStateContext';
import { neuralTts } from './nativeNeuralTts';

export interface SpeakOptions {
  voiceEnabled: boolean;
  speed: VoiceSpeed;
}

class VoiceEngine {
  private lastLine = '';
  private speaking = false;

  getLastSpokenLine(): string {
    return this.lastLine;
  }

  isSpeaking(): boolean {
    return this.speaking;
  }

  async stop(): Promise<void> {
    this.speaking = false;
  }

  /**
   * Speaks natural Coach text using the bundled offline neural TTS model.
   * Never uses robotic OS SpeechSynthesis.
   */
  async speak(text: string, options: SpeakOptions): Promise<void> {
    this.lastLine = text;
    if (!options.voiceEnabled || !text.trim()) return;

    await this.stop();
    if (!neuralTts.isReady()) return;

    this.speaking = true;
    try {
      const result = await neuralTts.synthesizeToFile(text, options.speed);
      if (!result) return;
      // TODO(Milestone 4): Play result.audioUri via expo-audio and reset speaking=false on end.
    } finally {
      this.speaking = false;
    }
  }

  async replayLast(options: SpeakOptions): Promise<void> {
    if (!this.lastLine) return;
    await this.speak(this.lastLine, options);
  }
}

export const voiceEngine = new VoiceEngine();
