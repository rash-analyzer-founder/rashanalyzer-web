import React, { useEffect, useRef, useState } from 'react';

import { getStockfishAssets } from '@/ai/chess/stockfishAssets';
import { createStockfishHostHtml, STOCKFISH_HOST_CHANNEL } from '@/ai/chess/stockfishHostHtml';
import { stockfishBridge } from '@/ai/chess/stockfishBridge';
import type { StockfishHostProps } from './StockfishHost.native';

export function StockfishHost({ onReady, onError }: StockfishHostProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const attached = useRef(false);
  const [html, setHtml] = useState<string | null>(null);
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);

  onReadyRef.current = onReady;
  onErrorRef.current = onError;

  useEffect(() => {
    let active = true;
    void getStockfishAssets()
      .then((assets) => {
        if (active) setHtml(createStockfishHostHtml(assets));
      })
      .catch((error: unknown) => {
        const message =
          error instanceof Error ? error.message : 'Unable to load bundled Stockfish assets.';
        if (active) onErrorRef.current(message);
      });

    return () => {
      active = false;
      window.removeEventListener('message', handleWindowMessage);
      stockfishBridge.detach();
    };
  }, []);

  const attachEngine = () => {
    if (attached.current) return;
    attached.current = true;
    stockfishBridge.attach((command) => {
      frameRef.current?.contentWindow?.postMessage(
        { channel: STOCKFISH_HOST_CHANNEL, type: 'command', command },
        '*'
      );
    });
    void stockfishBridge
      .warmUp()
      .then(() => onReadyRef.current())
      .catch((error: unknown) => {
        onErrorRef.current(
          error instanceof Error ? error.message : 'Stockfish failed to initialize.'
        );
      });
  };

  const handleWindowMessage = (event: MessageEvent) => {
    if (
      event.source !== frameRef.current?.contentWindow ||
      !event.data ||
      event.data.channel !== STOCKFISH_HOST_CHANNEL
    ) {
      return;
    }

    if (event.data.type === 'line' && typeof event.data.line === 'string') {
      stockfishBridge.receive(event.data.line);
    } else if (event.data.type === 'error') {
      const message = event.data.message ?? 'Stockfish worker failed.';
      stockfishBridge.fail(new Error(message));
      onErrorRef.current(message);
    }
  };

  useEffect(() => {
    window.addEventListener('message', handleWindowMessage);
    return () => window.removeEventListener('message', handleWindowMessage);
  }, []);

  if (!html) return null;

  return React.createElement('iframe', {
    ref: frameRef,
    title: 'Offline Stockfish engine',
    srcDoc: html,
    onLoad: attachEngine,
    style: {
      position: 'absolute',
      left: -2,
      top: -2,
      width: 1,
      height: 1,
      border: 0,
      opacity: 0,
      pointerEvents: 'none',
    },
  });
}
