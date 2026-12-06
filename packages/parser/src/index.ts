// SR81XX.DAT 示教数据二进制解析器（大端字节序）
//
// 文件结构（依据 Sankyo 参考实现 TaughtData.cs）：
//   文件头 64 字节 + 变长记录流，逐条读到文件末尾。
//   每条记录：
//     [1B] type   —— bit0=是否数组，bit3-4 编码轴数(0→4 / 1→8 / 2→12)
//     [1B] nameLen
//     [nameLen B] name（ASCII）
//     [2B] count（int16 大端，坐标组数量）
//     [count × (axisCount 个 float32 + 2 个 int32)]

const FLOAT_SIZE = 4;
const INT_SIZE = 4;
const HEADER_SIZE = 64;

/** 由 type 字节解析轴数（4 / 8 / 12） */
export function axisCountFromType(type: number): number {
  switch ((type & 0x18) >> 3) {
    case 0:
      return 4;
    case 1:
      return 8;
    case 2:
      return 12;
    default:
      return 8;
  }
}

/** 由 type 字节解析是否为多点数组 */
export function isArrayType(type: number): boolean {
  return (type & 1) === 1;
}

export interface Sr81xxRecord {
  /** 原始类型字节（bit0=是否数组，bit3-4=轴数编码） */
  type: number;
  /** 点名（ASCII） */
  name: string;
  /** 是否为多点数组（type & 1） */
  isArray: boolean;
  /** 轴数（4 / 8 / 12） */
  axisCount: number;
  /** 坐标组数量 */
  count: number;
  /** 每组原始数值：前 axisCount 个为 float32 轴坐标，后 2 个为 int32 */
  groups: number[][];
}

export interface ParseResult {
  records: Sr81xxRecord[];
  /** 展开后的总行数 = sum(count) */
  expanded: number;
  /** 原始 64 字节文件头（保留原样，供重新写回时使用） */
  header: Uint8Array;
}

function decodeAscii(bytes: Uint8Array, start: number, len: number): string {
  let s = '';
  for (let i = 0; i < len; i++) {
    s += String.fromCharCode(bytes[start + i]);
  }
  return s;
}

/** 解析 SR81XX.DAT 二进制数据，返回结构化结果 */
export function parseDat(buffer: ArrayBuffer | Uint8Array): ParseResult {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const fileLen = bytes.byteLength;

  if (fileLen < HEADER_SIZE) {
    throw new Error(`文件过小：${fileLen} 字节，至少需要 ${HEADER_SIZE} 字节文件头`);
  }

  const headerStart = dv.getUint32(0x08, false);
  const headerDataLen = dv.getUint32(0x0c, false);
  if (headerStart !== HEADER_SIZE) {
    throw new Error(`文件头异常：0x08 = ${headerStart}（应为 ${HEADER_SIZE}）`);
  }
  if (headerDataLen !== fileLen - HEADER_SIZE) {
    throw new Error(
      `文件头声明的数据区长度 ${headerDataLen} 与实际 ${fileLen - HEADER_SIZE} 不符`,
    );
  }

  const records: Sr81xxRecord[] = [];
  let offset = HEADER_SIZE;
  let expanded = 0;

  while (offset < fileLen) {
    if (offset + 4 > fileLen) {
      throw new Error(`记录头越界：offset=${offset}`);
    }
    const type = bytes[offset];
    const nameLen = bytes[offset + 1];
    offset += 2;

    if (offset + nameLen + 2 > fileLen) {
      throw new Error(`记录越界：offset=${offset}, nameLen=${nameLen}`);
    }
    const name = decodeAscii(bytes, offset, nameLen);
    offset += nameLen;
    const count = dv.getInt16(offset, false);
    offset += 2;

    const axisCount = axisCountFromType(type);
    const isArray = isArrayType(type);
    const groupSize = axisCount * FLOAT_SIZE + 2 * INT_SIZE;

    const groups: number[][] = new Array(count);
    for (let i = 0; i < count; i++) {
      if (offset + groupSize > fileLen) {
        throw new Error(`记录 ${name} 第 ${i} 组数据越界`);
      }
      const group = new Array<number>(axisCount + 2);
      for (let j = 0; j < axisCount; j++) {
        group[j] = dv.getFloat32(offset + j * FLOAT_SIZE, false);
      }
      for (let j = 0; j < 2; j++) {
        group[axisCount + j] = dv.getInt32(
          offset + axisCount * FLOAT_SIZE + j * INT_SIZE,
          false,
        );
      }
      groups[i] = group;
      offset += groupSize;
    }

    records.push({ type, name, isArray, axisCount, count, groups });
    expanded += count;
  }

  if (offset !== fileLen) {
    throw new Error(`解析结束位置 ${offset} 与文件长度 ${fileLen} 不一致`);
  }

  return { records, expanded, header: bytes.slice(0, HEADER_SIZE) };
}

/** 将编辑后的记录重新序列化为 SR81XX.DAT（沿用原始文件头，大端字节序） */
export function toDat(records: Sr81xxRecord[], header: Uint8Array): ArrayBuffer {
  let dataLen = 0;
  for (const rec of records) {
    dataLen += 2 + rec.name.length + 2;
    dataLen += rec.count * (rec.axisCount * FLOAT_SIZE + 2 * INT_SIZE);
  }

  const buffer = new ArrayBuffer(HEADER_SIZE + dataLen);
  const out = new Uint8Array(buffer);
  const dv = new DataView(buffer);

  if (header.length >= HEADER_SIZE) out.set(header.slice(0, HEADER_SIZE), 0);
  dv.setUint32(0x08, HEADER_SIZE, false);
  dv.setUint32(0x0c, dataLen, false);

  let offset = HEADER_SIZE;
  for (const rec of records) {
    out[offset++] = rec.type;
    out[offset++] = rec.name.length;
    for (let i = 0; i < rec.name.length; i++) out[offset++] = rec.name.charCodeAt(i) & 0xff;
    dv.setInt16(offset, rec.count, false);
    offset += 2;

    for (let i = 0; i < rec.count; i++) {
      const g = rec.groups[i];
      for (let j = 0; j < rec.axisCount; j++) {
        dv.setFloat32(offset, g[j], false);
        offset += FLOAT_SIZE;
      }
      for (let j = 0; j < 2; j++) {
        dv.setInt32(offset, g[rec.axisCount + j] ?? 0, false);
        offset += INT_SIZE;
      }
    }
  }

  return buffer;
}

function formatNum(v: number): string {
  return v.toFixed(6);
}

/** 数组多点名展开为 name[1]、name[2]...（单点保持原名） */
export function expandedName(name: string, count: number, index: number): string {
  return count > 1 ? `${name}[${index + 1}]` : name;
}

/** 将解析结果序列化为 CSV（复刻示教器导出的 sr81xx.csv 格式） */
export function toCsv(records: Sr81xxRecord[]): string {
  const lines: string[] = [];
  for (const rec of records) {
    for (let i = 0; i < rec.count; i++) {
      const name = expandedName(rec.name, rec.count, i);
      const g = rec.groups[i];
      const cols: string[] = [name];
      for (let j = 0; j < g.length; j++) {
        cols.push(formatNum(g[j]));
      }
      lines.push(cols.join(','));
    }
  }
  return lines.join('\r\n') + '\r\n';
}