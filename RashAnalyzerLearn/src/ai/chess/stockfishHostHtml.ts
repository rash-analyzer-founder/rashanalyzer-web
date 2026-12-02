import type { StockfishAssets } from './stockfishAssets';

export const STOCKFISH_HOST_CHANNEL = 'rashanalyzer-stockfish';

export function createStockfishHostHtml(assets: StockfishAssets): string {
  const engineSource = JSON.stringify(assets.engineSource);
  const wasmBase64 = JSON.stringify(assets.wasmBase64);

  return `<!doctype html>
<html>
  <head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
  <body>
    <script>
      (function () {
        var channel = ${JSON.stringify(STOCKFISH_HOST_CHANNEL)};
        var engineSource = ${engineSource};
        var wasmBase64 = ${wasmBase64};
        var worker;

        function sendHostMessage(message) {
          message.channel = channel;
          var serialized = JSON.stringify(message);
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(serialized);
          } else {
            window.parent.postMessage(message, '*');
          }
        }

        try {
          var wasmBytes = Uint8Array.from(atob(wasmBase64), function (character) {
            return character.charCodeAt(0);
          });
          var wasmUrl = URL.createObjectURL(
            new Blob([wasmBytes], { type: 'application/wasm' })
          );
          var workerUrl = URL.createObjectURL(
            new Blob([engineSource], { type: 'text/javascript' })
          );
          worker = new Worker(workerUrl + '#' + encodeURIComponent(wasmUrl));
          worker.onmessage = function (event) {
            sendHostMessage({ type: 'line', line: String(event.data) });
          };
          worker.onerror = function (event) {
            sendHostMessage({
              type: 'error',
              message: event.message || 'Stockfish worker failed.',
            });
          };
          document.addEventListener('stockfish-command', function (event) {
            if (worker) worker.postMessage(event.detail);
          });
          window.addEventListener('message', function (event) {
            var message = event.data;
            if (message && message.channel === channel && message.type === 'command') {
              if (worker) worker.postMessage(message.command);
            }
          });
          sendHostMessage({ type: 'ready' });
        } catch (error) {
          sendHostMessage({
            type: 'error',
            message: error instanceof Error ? error.message : 'Unable to start Stockfish.',
          });
        }
      })();
    </script>
  </body>
</html>`;
}
