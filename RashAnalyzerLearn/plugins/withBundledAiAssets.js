/**
 * Expo Config Plugin scaffold for bundling large AI assets (Piper ONNX, espeak-ng-data,
 * Stockfish NNUE, and human-policy.onnx) natively into Android/iOS builds without
 * inflating the Metro JS bundle.
 */
const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

module.exports = function withBundledAiAssets(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const projectRoot = modConfig.modRequest.projectRoot;
      const aiSrc = path.join(projectRoot, 'assets', 'ai');
      const androidAssetsDest = path.join(
        modConfig.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'assets',
        'ai'
      );
      copyDirRecursive(aiSrc, androidAssetsDest);
      return modConfig;
    },
  ]);
};
