const { getDefaultConfig } = require('expo/metro-config');
const { createHash } = require('node:crypto');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { FileStore } = require('metro-cache');

const config = getDefaultConfig(__dirname);
const projectCacheId = createHash('sha256').update(__dirname).digest('hex').slice(0, 12);

config.cacheStores = [
  new FileStore({ root: path.join(tmpdir(), `senai-hub-metro-${projectCacheId}`) }),
];

if (!config.resolver.assetExts.includes('glb')) {
  config.resolver.assetExts.push('glb');
}

if (!config.resolver.assetExts.includes('gltf')) {
  config.resolver.assetExts.push('gltf');
}

module.exports = config;
