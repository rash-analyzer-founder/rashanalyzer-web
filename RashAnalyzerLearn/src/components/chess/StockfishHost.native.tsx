import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { getStockfishAssets } from '@/ai/chess/stockfishAssets';
import { createStockfishHostHtml, STOCKFISH_HOST_CHANNEL } from '@/ai/chess/stockfishHostHtml';
import { stockfishBridge } from '@/ai/chess/stockfishBridge';

export interface StockfishHostProps {
  onReady: () => void;
  onError: (message: string) => void;
}

export function StockfishHost({ onReady, onError }: StockfishHostProps) {
  const webViewRef = useRef<WebView>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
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
        if (active) {
          setLoadError(message);
          onErrorRef.current(message);
        }
      });

    return () => {
      active = false;
      stockfishBridge.detach();
    };
  }, []);

  const handleMessage = (event: WebViewMessageEvent) => {
    let message: {
      channel?: string;
      type?: string;
      line?: string;
      message?: string;
    };
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch {
      const error = 'Stockfish host sent an invalid message.';
      stockfishBridge.fail(new Error(error));
      onErrorRef.current(error);
      return;
    }

    if (message.channel !== STOCKFISH_HOST_CHANNEL) return;
    if (message.type === 'ready') {
      stockfishBridge.attach((command) => {
        const detail = JSON.stringify(command);
        webViewRef.current?.injectJavaScript(
          `document.dispatchEvent(new CustomEvent('stockfish-command',{detail:${detail}}));true;`
        );
      });
      void stockfishBridge
        .warmUp()
        .then(() => onReadyRef.current())
        .catch((error: unknown) => {
          const errorMessage =
            error instanceof Error ? error.message : 'Stockfish failed to initialize.';
          onErrorRef.current(errorMessage);
        });
      return;
    }
    if (message.type === 'line' && typeof message.line === 'string') {
      stockfishBridge.receive(message.line);
      return;
    }
    if (message.type === 'error') {
      const error = message.message ?? 'Stockfish worker failed.';
      stockfishBridge.fail(new Error(error));
      onErrorRef.current(error);
    }
  };

  if (loadError || !html) return null;

  return (
    <View pointerEvents="none" style={styles.host}>
      <WebView
        ref={webViewRef}
        source={{ html }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled={false}
        onMessage={handleMessage}
        onError={(event) => {
          const message = event.nativeEvent.description || 'Stockfish WebView failed to load.';
          stockfishBridge.fail(new Error(message));
          onErrorRef.current(message);
        }}
        style={styles.webView}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: -2, top: -2, width: 1, height: 1, opacity: 0 },
  webView: { width: 1, height: 1, backgroundColor: 'transparent' },
});
