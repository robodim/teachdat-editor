// 解析器校验：默认使用仓库内置合成样本（test/fixtures/）。
// 也可传参校验本地真实文件：node --experimental-strip-types test/verify.ts <DAT路径> [CSV路径]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseDat, toDat, toCsv } from '../src/index.ts';

const here = dirname(fileURLToPath(import.meta.url));
const useFixture = !process.argv[2];
const datPath = process.argv[2] ?? join(here, 'fixtures', 'synthetic.dat');
const csvPath =
  process.argv[3] ?? (useFixture ? join(here, 'fixtures', 'synthetic.csv') : null);

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error('断言失败：' + msg);
}

const dat = readFileSync(datPath);
const result = parseDat(dat.buffer.slice(dat.byteOffset, dat.byteOffset + dat.byteLength));
console.log(`记录数: ${result.records.length}，展开行数: ${result.expanded}`);

if (useFixture) {
  assert(result.records.length === 5, `记录数 ${result.records.length} != 5`);
  assert(result.expanded === 8, `展开行数 ${result.expanded} != 8`);
  assert(
    result.records.every(
      (r) => [4, 8, 12].includes(r.axisCount) && r.isArray === (r.count > 1),
    ),
    '轴数应为 4/8/12，且数组标志应与 count 一致',
  );

  const byName = new Map(result.records.map((r) => [r.name, r]));

  const p4 = byName.get('P_4AX')!;
  assert(p4.axisCount === 4 && p4.count === 1, 'P_4AX 轴数/ count');
  assert(p4.groups[0][0] === 0.5 && p4.groups[0][1] === -123.25, 'P_4AX 坐标');
  assert(p4.groups[0][4] === 1 && p4.groups[0][5] === -2, 'P_4AX 整数列');
  console.log('P_4AX: 通过');

  const p12 = byName.get('P_12AX')!;
  assert(p12.axisCount === 12 && p12.groups[0][11] === 11.5, 'P_12AX 轴数/坐标');
  console.log('P_12AX: 通过');

  const str = byName.get('STR1_01')!;
  assert(str.count === 3 && str.axisCount === 8, `STR1_01 count ${str.count} != 3`);
  assert(str.groups[2][0] === -10.25 && str.groups[2][9] === -1, 'STR1_01 第 3 组数值');
  console.log('STR1_01: count=3 通过');

  const arr4 = byName.get('ARR_4')!;
  assert(arr4.count === 2 && arr4.axisCount === 4 && arr4.isArray, 'ARR_4 数组记录');
  console.log('ARR_4: 通过');
}

// 往返校验：重新序列化后再解析，记录应完全一致
const rewritten = parseDat(toDat(result.records, result.header));
assert(rewritten.expanded === result.expanded, 'round-trip 展开行数不一致');
assert(
  JSON.stringify(rewritten.records) === JSON.stringify(result.records),
  'round-trip 记录不一致',
);
console.log('round-trip: 通过');

if (csvPath) {
  const expected = readFileSync(csvPath);
  const actual = Buffer.from(toCsv(result.records), 'latin1');
  console.log(`CSV 字节: ${actual.length}（期望 ${expected.length}）`);
  assert(actual.equals(expected), 'CSV 与基准不一致');
  console.log('CSV 对比: 通过');
}

console.log('\n全部校验通过 ✔');