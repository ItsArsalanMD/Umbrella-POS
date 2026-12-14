/*
 * Project: Umbrella-POS
 * Zero-dependency Pure-TS ISO/IEC 18004 QR Code SVG Generator (Byte mode, EC Level M, Versions 1-18)
 * Renders ZATCA TLV Base64 QR strings crisply as vector <svg>.
 */
/* eslint-disable no-bitwise */
import Box from '@mui/material/Box';

import { ENDPOINTS } from 'src/utils/endpoints';

import { CONFIG } from 'src/config-global';

// ----------------------------------------------------------------------

interface VersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  ecPerBlock: number;
  g1Blocks: number;
  g1Data: number;
  g2Blocks: number;
  g2Data: number;
  align: number[];
}

// ISO/IEC 18004 EC Level M table (Versions 1-18, supports up to 563 UTF-8 bytes)
const VERSION_SPECS: VersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 16, ecPerBlock: 10, g1Blocks: 1, g1Data: 16, g2Blocks: 0, g2Data: 0, align: [] },
  { version: 2, size: 25, dataCodewords: 28, ecPerBlock: 16, g1Blocks: 1, g1Data: 28, g2Blocks: 0, g2Data: 0, align: [6, 18] },
  { version: 3, size: 29, dataCodewords: 44, ecPerBlock: 26, g1Blocks: 1, g1Data: 44, g2Blocks: 0, g2Data: 0, align: [6, 22] },
  { version: 4, size: 33, dataCodewords: 64, ecPerBlock: 18, g1Blocks: 2, g1Data: 32, g2Blocks: 0, g2Data: 0, align: [6, 26] },
  { version: 5, size: 37, dataCodewords: 86, ecPerBlock: 24, g1Blocks: 2, g1Data: 43, g2Blocks: 0, g2Data: 0, align: [6, 30] },
  { version: 6, size: 41, dataCodewords: 108, ecPerBlock: 16, g1Blocks: 4, g1Data: 27, g2Blocks: 0, g2Data: 0, align: [6, 34] },
  { version: 7, size: 45, dataCodewords: 124, ecPerBlock: 18, g1Blocks: 4, g1Data: 31, g2Blocks: 0, g2Data: 0, align: [6, 22, 38] },
  { version: 8, size: 49, dataCodewords: 154, ecPerBlock: 22, g1Blocks: 2, g1Data: 38, g2Blocks: 2, g2Data: 39, align: [6, 24, 42] },
  { version: 9, size: 53, dataCodewords: 182, ecPerBlock: 22, g1Blocks: 3, g1Data: 36, g2Blocks: 2, g2Data: 37, align: [6, 26, 46] },
  { version: 10, size: 57, dataCodewords: 216, ecPerBlock: 26, g1Blocks: 4, g1Data: 43, g2Blocks: 1, g2Data: 44, align: [6, 28, 50] },
  { version: 11, size: 61, dataCodewords: 254, ecPerBlock: 30, g1Blocks: 1, g1Data: 50, g2Blocks: 4, g2Data: 51, align: [6, 30, 54] },
  { version: 12, size: 65, dataCodewords: 290, ecPerBlock: 22, g1Blocks: 6, g1Data: 36, g2Blocks: 2, g2Data: 37, align: [6, 32, 58] },
  { version: 13, size: 69, dataCodewords: 334, ecPerBlock: 22, g1Blocks: 8, g1Data: 37, g2Blocks: 1, g2Data: 38, align: [6, 34, 62] },
  { version: 14, size: 73, dataCodewords: 365, ecPerBlock: 24, g1Blocks: 4, g1Data: 40, g2Blocks: 5, g2Data: 41, align: [6, 26, 46, 66] },
  { version: 15, size: 77, dataCodewords: 415, ecPerBlock: 24, g1Blocks: 5, g1Data: 41, g2Blocks: 5, g2Data: 42, align: [6, 26, 48, 70] },
  { version: 16, size: 81, dataCodewords: 453, ecPerBlock: 28, g1Blocks: 7, g1Data: 45, g2Blocks: 3, g2Data: 46, align: [6, 26, 50, 74] },
  { version: 17, size: 85, dataCodewords: 507, ecPerBlock: 28, g1Blocks: 10, g1Data: 46, g2Blocks: 1, g2Data: 47, align: [6, 30, 54, 78] },
  { version: 18, size: 89, dataCodewords: 563, ecPerBlock: 26, g1Blocks: 9, g1Data: 43, g2Blocks: 4, g2Data: 44, align: [6, 30, 56, 82] },
];

// GF(256) with primitive polynomial 0x11D
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i += 1) {
    const factor = data[i] ^ res[0];
    res.copyWithin(0, 1);
    res[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j += 1) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return res;
}

function encodeFormatInfo(mask: number): number {
  // EC Level M = 00
  const data = (0b00 << 3) | mask;
  let rem = data << 10;
  const poly = 0x537;
  for (let i = 14; i >= 10; i -= 1) {
    if ((rem >> i) & 1) {
      rem ^= poly << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function encodeVersionInfo(version: number): number {
  let rem = version << 12;
  const poly = 0x1f25;
  for (let i = 17; i >= 12; i -= 1) {
    if ((rem >> i) & 1) {
      rem ^= poly << (i - 12);
    }
  }
  return (version << 12) | rem;
}

function buildQrMatrix(text: string): boolean[][] | null {
  const bytes = new TextEncoder().encode(text);
  const spec = VERSION_SPECS.find((s) => {
    const ccBits = s.version <= 9 ? 8 : 16;
    const totalBits = 4 + ccBits + bytes.length * 8;
    return Math.ceil(totalBits / 8) <= s.dataCodewords;
  });

  if (!spec) return null;

  // 1. Encode data bits (Byte mode = 0100)
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i -= 1) {
      bits.push((val >> i) & 1);
    }
  };

  pushBits(0b0100, 4);
  pushBits(bytes.length, spec.version <= 9 ? 8 : 16);
  for (let i = 0; i < bytes.length; i += 1) {
    pushBits(bytes[i], 8);
  }

  const maxDataBits = spec.dataCodewords * 8;
  const terminatorLen = Math.min(4, maxDataBits - bits.length);
  for (let i = 0; i < terminatorLen; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = new Uint8Array(spec.dataCodewords);
  for (let i = 0; i < bits.length / 8; i += 1) {
    let b = 0;
    for (let j = 0; j < 8; j += 1) {
      b = (b << 1) | bits[i * 8 + j];
    }
    dataBytes[i] = b;
  }

  let padToggle = true;
  for (let i = bits.length / 8; i < spec.dataCodewords; i += 1) {
    dataBytes[i] = padToggle ? 0xec : 0x11;
    padToggle = !padToggle;
  }

  // 2. Split into RS blocks & compute EC
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;

  for (let i = 0; i < spec.g1Blocks; i += 1) {
    const blk = dataBytes.slice(offset, offset + spec.g1Data);
    offset += spec.g1Data;
    dataBlocks.push(blk);
    ecBlocks.push(rsRemainder(blk, spec.ecPerBlock));
  }
  for (let i = 0; i < spec.g2Blocks; i += 1) {
    const blk = dataBytes.slice(offset, offset + spec.g2Data);
    offset += spec.g2Data;
    dataBlocks.push(blk);
    ecBlocks.push(rsRemainder(blk, spec.ecPerBlock));
  }

  // 3. Interleave data and EC codewords
  const allCodewords: number[] = [];
  const maxDataLen = Math.max(spec.g1Data, spec.g2Data);
  for (let col = 0; col < maxDataLen; col += 1) {
    for (let b = 0; b < dataBlocks.length; b += 1) {
      if (col < dataBlocks[b].length) {
        allCodewords.push(dataBlocks[b][col]);
      }
    }
  }
  for (let col = 0; col < spec.ecPerBlock; col += 1) {
    for (let b = 0; b < ecBlocks.length; b += 1) {
      allCodewords.push(ecBlocks[b][col]);
    }
  }

  // 4. Construct module grid & function mask
  const n = spec.size;
  const modules: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));
  const isFunction: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));

  const setFunctionModule = (r: number, c: number, val: boolean) => {
    if (r >= 0 && r < n && c >= 0 && c < n) {
      modules[r][c] = val;
      isFunction[r][c] = true;
    }
  };

  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= n || c < 0 || c >= n) continue;
        const inBorder = dr === -1 || dr === 7 || dc === -1 || dc === 7;
        const isDark =
          !inBorder &&
          (dr === 0 ||
            dr === 6 ||
            dc === 0 ||
            dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFunctionModule(r, c, isDark);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Timing patterns
  for (let i = 8; i < n - 8; i += 1) {
    const dark = i % 2 === 0;
    setFunctionModule(6, i, dark);
    setFunctionModule(i, 6, dark);
  }

  // Alignment patterns
  const alignCoords = spec.align;
  for (let i = 0; i < alignCoords.length; i += 1) {
    for (let j = 0; j < alignCoords.length; j += 1) {
      const rCenter = alignCoords[i];
      const cCenter = alignCoords[j];
      const isCornerFinder =
        (i === 0 && j === 0) ||
        (i === 0 && j === alignCoords.length - 1) ||
        (i === alignCoords.length - 1 && j === 0);
      if (isCornerFinder) continue;

      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunctionModule(rCenter + dr, cCenter + dc, dist !== 1);
        }
      }
    }
  }

  // Dark module & reserve format/version areas
  setFunctionModule(n - 8, 8, true);

  for (let i = 0; i < 9; i += 1) {
    if (!isFunction[8][i]) setFunctionModule(8, i, false);
    if (!isFunction[i][8]) setFunctionModule(i, 8, false);
  }
  for (let i = 0; i < 8; i += 1) {
    if (!isFunction[8][n - 1 - i]) setFunctionModule(8, n - 1 - i, false);
    if (!isFunction[n - 1 - i][8]) setFunctionModule(n - 1 - i, 8, false);
  }

  if (spec.version >= 7) {
    const vBits = encodeVersionInfo(spec.version);
    for (let i = 0; i < 18; i += 1) {
      const bit = ((vBits >> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = (i % 3) + n - 11;
      setFunctionModule(a, b, bit);
      setFunctionModule(b, a, bit);
    }
  }

  // 5. Place data bits in zig-zag order
  const bitStream: number[] = [];
  for (const cw of allCodewords) {
    for (let b = 7; b >= 0; b -= 1) {
      bitStream.push((cw >> b) & 1);
    }
  }

  let bitIdx = 0;
  let upward = true;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < n; step += 1) {
      const r = upward ? n - 1 - step : step;
      for (let dx = 0; dx < 2; dx += 1) {
        const c = right - dx;
        if (!isFunction[r][c]) {
          modules[r][c] = bitIdx < bitStream.length ? bitStream[bitIdx] === 1 : false;
          bitIdx += 1;
        }
      }
    }
    upward = !upward;
  }

  // 6. Evaluate 8 masks & pick lowest penalty
  const applyMask = (mask: number, grid: boolean[][]) => {
    for (let r = 0; r < n; r += 1) {
      for (let c = 0; c < n; c += 1) {
        if (isFunction[r][c]) continue;
        let invert = false;
        switch (mask) {
          case 0:
            invert = (r + c) % 2 === 0;
            break;
          case 1:
            invert = r % 2 === 0;
            break;
          case 2:
            invert = c % 3 === 0;
            break;
          case 3:
            invert = (r + c) % 3 === 0;
            break;
          case 4:
            invert = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
            break;
          case 5:
            invert = ((r * c) % 2) + ((r * c) % 3) === 0;
            break;
          case 6:
            invert = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
            break;
          case 7:
            invert = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
            break;
          default:
            break;
        }
        if (invert) grid[r][c] = !grid[r][c];
      }
    }
  };

  const writeFormatBits = (mask: number, grid: boolean[][]) => {
    const fBits = encodeFormatInfo(mask);
    for (let i = 0; i <= 5; i += 1) grid[8][i] = ((fBits >> i) & 1) === 1;
    grid[8][7] = ((fBits >> 6) & 1) === 1;
    grid[8][8] = ((fBits >> 7) & 1) === 1;
    grid[7][8] = ((fBits >> 8) & 1) === 1;
    for (let i = 9; i < 15; i += 1) grid[14 - i][8] = ((fBits >> i) & 1) === 1;

    for (let i = 0; i < 8; i += 1) grid[n - 1 - i][8] = ((fBits >> i) & 1) === 1;
    for (let i = 8; i < 15; i += 1) grid[8][n - 15 + i] = ((fBits >> i) & 1) === 1;
  };

  const penaltyScore = (grid: boolean[][]): number => {
    let score = 0;
    // Rule 1: adjacent runs >= 5
    for (let r = 0; r < n; r += 1) {
      let runColor = grid[r][0];
      let runLen = 1;
      for (let c = 1; c < n; c += 1) {
        if (grid[r][c] === runColor) {
          runLen += 1;
        } else {
          if (runLen >= 5) score += runLen - 2;
          runColor = grid[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += runLen - 2;
    }
    for (let c = 0; c < n; c += 1) {
      let runColor = grid[0][c];
      let runLen = 1;
      for (let r = 1; r < n; r += 1) {
        if (grid[r][c] === runColor) {
          runLen += 1;
        } else {
          if (runLen >= 5) score += runLen - 2;
          runColor = grid[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += runLen - 2;
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < n - 1; r += 1) {
      for (let c = 0; c < n - 1; c += 1) {
        const val = grid[r][c];
        if (grid[r][c + 1] === val && grid[r + 1][c] === val && grid[r + 1][c + 1] === val) {
          score += 3;
        }
      }
    }
    // Rule 4: dark ratio
    let darkCount = 0;
    for (let r = 0; r < n; r += 1) {
      for (let c = 0; c < n; c += 1) {
        if (grid[r][c]) darkCount += 1;
      }
    }
    const percent = (darkCount * 100) / (n * n);
    score += Math.floor(Math.abs(percent - 50) / 5) * 10;
    return score;
  };

  let bestMask = 0;
  let bestScore = Infinity;

  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = modules.map((row) => [...row]);
    applyMask(mask, candidate);
    writeFormatBits(mask, candidate);
    const sc = penaltyScore(candidate);
    if (sc < bestScore) {
      bestScore = sc;
      bestMask = mask;
    }
  }

  applyMask(bestMask, modules);
  writeFormatBits(bestMask, modules);
  return modules;
}

export interface QrCodeSvgProps {
  value: string;
  size?: number;
  quietZone?: number;
}

export function QrCodeSvg({ value, size = 128, quietZone = 2 }: QrCodeSvgProps) {
  if (!value) return null;

  const matrix = buildQrMatrix(value);
  if (!matrix) {
    const serverBase = CONFIG.serverUrl.replace(/\/$/, '');
    const src = `${serverBase}${ENDPOINTS.BARCODE.GENERATE}?type=qr&value=${encodeURIComponent(value)}`;
    return (
      <Box
        component="img"
        src={src}
        alt="ZATCA QR Code"
        sx={{ width: size, height: size, objectFit: 'contain', display: 'block' }}
      />
    );
  }

  const n = matrix.length;
  const total = n + quietZone * 2;
  const rects: string[] = [];

  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (matrix[r][c]) {
        rects.push(`M${c + quietZone},${r + quietZone}h1v1h-1z`);
      }
    }
  }

  return (
    <Box
      component="svg"
      viewBox={`0 0 ${total} ${total}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      role="img"
      aria-label="ZATCA Verification QR Code"
      sx={{ display: 'block', bgcolor: '#FFFFFF' }}
    >
      <rect width={total} height={total} fill="#FFFFFF" />
      <path d={rects.join('')} fill="#111827" />
    </Box>
  );
}
