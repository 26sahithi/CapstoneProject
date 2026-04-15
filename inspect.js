const fs = require('fs');
const gltf = fs.readFileSync('e:/3dassistant/frontend/public/models/leo.glb');
const magic = gltf.readUInt32LE(0);
const jsonChunkLength = gltf.readUInt32LE(12);
const jsonChunk = gltf.toString('utf8', 20, 20 + jsonChunkLength);
const parsed = JSON.parse(jsonChunk);

console.log("Images:", JSON.stringify(parsed.images, null, 2));
