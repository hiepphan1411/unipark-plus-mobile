const fs = require('fs');
const path = require('path');

// Solid Nature Green 1x1 PNG base64
// We generate a valid 512x512 PNG using a minimal PNG encoder or valid PNG buffer
function createMinimalPNG(r, g, b, width = 512, height = 512) {
  const zlib = require('zlib');

  // PNG Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR Chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // Bit depth
  ihdr[9] = 2; // Color type: Truecolor (RGB)
  ihdr[10] = 0; // Compression
  ihdr[11] = 0; // Filter
  ihdr[12] = 0; // Interlace

  const ihdrChunk = createChunk('IHDR', ihdr);

  // IDAT Chunk (Raw RGB pixels + filter byte per line)
  const lineSize = 1 + width * 3;
  const rawData = Buffer.alloc(height * lineSize);

  for (let y = 0; y < height; y++) {
    const lineOffset = y * lineSize;
    rawData[lineOffset] = 0; // Filter 0 (None)
    for (let x = 0; x < width; x++) {
      const pxOffset = lineOffset + 1 + x * 3;
      // Draw border or solid color
      const isBorder = x < 16 || x > width - 16 || y < 16 || y > height - 16;
      if (isBorder) {
        rawData[pxOffset] = 4;     // R: #047857
        rawData[pxOffset + 1] = 120; // G
        rawData[pxOffset + 2] = 87;  // B
      } else {
        rawData[pxOffset] = r;     // R
        rawData[pxOffset + 1] = g; // G
        rawData[pxOffset + 2] = b; // B
      }
    }
  }

  const compressedData = zlib.deflateSync(rawData);
  const idatChunk = createChunk('IDAT', compressedData);

  // IEND Chunk
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function createChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);

  const typeBuf = Buffer.from(type, 'ascii');
  const payload = Buffer.concat([typeBuf, data]);

  const crc = Buffer.alloc(4);
  crc.writeInt32BE(crc32(payload), 0);

  return Buffer.concat([len, payload, crc]);
}

// CRC32 implementation for PNG chunks
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return c ^ -1;
}

const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 8) : c >>> 8;
  }
  crcTable[n] = c;
}

const assetsDir = path.join(__dirname, '..', 'assets');
if (!fs.existsSync(assetsDir)) {
  fs.mkdirSync(assetsDir, { recursive: true });
}

// Generate icon.png (Nature Green #059669 -> R:5, G:150, B:105)
const iconPng = createMinimalPNG(5, 150, 105, 512, 512);
fs.writeFileSync(path.join(assetsDir, 'icon.png'), iconPng);

// Generate adaptive-icon.png
fs.writeFileSync(path.join(assetsDir, 'adaptive-icon.png'), iconPng);

// Generate splash.png (#f0fdf4 background)
const splashPng = createMinimalPNG(240, 253, 244, 1242, 2436);
fs.writeFileSync(path.join(assetsDir, 'splash.png'), splashPng);

// Generate favicon.png
const faviconPng = createMinimalPNG(5, 150, 105, 48, 48);
fs.writeFileSync(path.join(assetsDir, 'favicon.png'), faviconPng);

console.log('✅ Created PNG assets: icon.png, adaptive-icon.png, splash.png, favicon.png');
