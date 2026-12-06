// 生成内置合成样本（脱敏，可随仓库公开）：
//   node --experimental-strip-types test/make-fixture.ts
// 覆盖 4 / 8 / 12 轴单点与多点数组记录；坐标均为 float32 可精确表示的值。
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { toDat, toCsv, type Sr81xxRecord } from '../src/index.ts';

const here = dirname(fileURLToPath(import.meta.url));

const records: Sr81xxRecord[] = [
  {
    type: 0x00,
    name: 'P_4AX',
    isArray: false,
    axisCount: 4,
    count: 1,
    groups: [[0.5, -123.25, 100, -0.5, 1, -2]],
  },
  {
    type: 0x08,
    name: 'P_8AX',
    isArray: false,
    axisCount: 8,
    count: 1,
    groups: [[1.5, -2.25, 300, -400.5, 0.125, 600, -700, 800.75, 0, 14]],
  },
  {
    type: 0x10,
    name: 'P_12AX',
    isArray: false,
    axisCount: 12,
    count: 1,
    groups: [[0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5, 10.5, 11.5, -1, 2]],
  },
  {
    type: 0x09,
    name: 'STR1_01',
    isArray: true,
    axisCount: 8,
    count: 3,
    groups: [
      [10, 20, 30, 40, 50, 60, 70, 80, 1, 0],
      [10.5, 20.5, 30.5, 40.5, 50.5, 60.5, 70.5, 80.5, 1, 1],
      [-10.25, -20.25, -30.25, -40.25, -50.25, -60.25, -70.25, -80.25, 0, -1],
    ],
  },
  {
    type: 0x01,
    name: 'ARR_4',
    isArray: true,
    axisCount: 4,
    count: 2,
    groups: [
      [1.25, 2.25, 3.25, 4.25, 0, 1],
      [-1.25, -2.25, -3.25, -4.25, -1, 0],
    ],
  },
];

const fixturesDir = join(here, 'fixtures');
mkdirSync(fixturesDir, { recursive: true });
writeFileSync(join(fixturesDir, 'synthetic.dat'), Buffer.from(toDat(records, new Uint8Array(64))));
writeFileSync(join(fixturesDir, 'synthetic.csv'), Buffer.from(toCsv(records), 'latin1'));
console.log(`已生成 fixtures：${records.length} 条记录，展开 ${records.reduce((s, r) => s + r.count, 0)} 行`);