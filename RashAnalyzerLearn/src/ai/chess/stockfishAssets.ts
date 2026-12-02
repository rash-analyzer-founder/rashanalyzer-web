import { Asset } from 'expo-asset';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

const engineSourceAsset = require('../../../assets/ai/chess/stockfish-19-lite-single.txt');
const engineWasmAsset = require('../../../assets/ai/chess/stockfish-19-lite-single.wasm');
const licenseAsset = require('../../../assets/ai/chess/STOCKFISH-COPYING.txt');
const noticeAsset = require('../../../assets/ai/chess/STOCKFISH-NOTICE.txt');

export interface StockfishAssets {
  engineSource: string;
  wasmBase64: string;
  licenseText: string;
  noticeText: string;
}

let assetsPromise: Promise<StockfishAssets> | null = null;

async function getAssetUri(moduleId: number): Promise<string> {
  const asset = Asset.fromModule(moduleId);
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  if (!uri) throw new Error(`Unable to resolve bundled Stockfish asset ${asset.name}.`);
  return uri;
}

async function readAsset(uri: string, encoding: 'text' | 'base64'): Promise<string> {
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    if (!response.ok) {
      throw new Error(`Unable to load Stockfish asset (${response.status}).`);
    }

    if (encoding === 'text') return response.text();
    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = '';
    const chunkSize = 0x8000;
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
    }
    return btoa(binary);
  }

  return FileSystem.readAsStringAsync(uri, {
    encoding: encoding === 'base64' ? FileSystem.EncodingType.Base64 : FileSystem.EncodingType.UTF8,
  });
}

async function loadStockfishAssets(): Promise<StockfishAssets> {
  const [engineUri, wasmUri, licenseUri, noticeUri] = await Promise.all([
    getAssetUri(engineSourceAsset),
    getAssetUri(engineWasmAsset),
    getAssetUri(licenseAsset),
    getAssetUri(noticeAsset),
  ]);
  const [engineSource, wasmBase64, licenseText, noticeText] = await Promise.all([
    readAsset(engineUri, 'text'),
    readAsset(wasmUri, 'base64'),
    readAsset(licenseUri, 'text'),
    readAsset(noticeUri, 'text'),
  ]);
  if (!engineSource || !wasmBase64 || !licenseText || !noticeText) {
    throw new Error('The bundled Stockfish engine assets are empty.');
  }
  return { engineSource, wasmBase64, licenseText, noticeText };
}

export function getStockfishAssets(): Promise<StockfishAssets> {
  if (!assetsPromise) {
    assetsPromise = loadStockfishAssets().catch((error: unknown) => {
      assetsPromise = null;
      throw error;
    });
  }
  return assetsPromise;
}
