<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComponentPublicInstance,
} from 'vue';
import { parseDat, toCsv, toDat, expandedName, type Sr81xxRecord } from '@teachdat/parser';
import type { EditorPlatform, OpenedFile } from './platform';

const props = defineProps<{ platform: EditorPlatform }>();

interface Row {
  name: string;
  baseName: string;
  axisCount: number;
  values: number[];
  recIndex: number;
  groupIndex: number;
}

interface EditCell {
  recIndex: number;
  groupIndex: number;
  col: number;
}

const records = ref<Sr81xxRecord[]>([]);
const header = ref<Uint8Array | null>(null);
const fileName = ref('');
const currentPath = ref<string | null>(null);
const fileSize = ref(0);
const errorMsg = ref('');
const search = ref('');
const isDragging = ref(false);
const dirty = ref(false);

const editCell = ref<EditCell | null>(null);
const editValue = ref('');
const cellInput = ref<HTMLInputElement | null>(null);
const editError = ref('');

const supportsOverwrite = props.platform.supportsOverwrite;

const axisCount = computed(() => records.value[0]?.axisCount ?? 8);

const numericHeaders = computed<string[]>(() => {
  const n = axisCount.value;
  const headers = Array.from({ length: n }, (_, i) => `轴${i + 1}`);
  headers.push(`整数${n + 1}`, `整数${n + 2}`);
  return headers;
});

const rows = computed<Row[]>(() => {
  const out: Row[] = [];
  records.value.forEach((rec, recIndex) => {
    for (let i = 0; i < rec.count; i++) {
      out.push({
        name: expandedName(rec.name, rec.count, i),
        baseName: rec.name,
        axisCount: rec.axisCount,
        values: rec.groups[i],
        recIndex,
        groupIndex: i,
      });
    }
  });
  return out;
});

const filteredRows = computed<Row[]>(() => {
  const kw = search.value.trim().toLowerCase();
  if (!kw) return rows.value;
  return rows.value.filter((r) => r.name.toLowerCase().includes(kw));
});

const recordCount = computed(() => records.value.length);

/** 显示：轴坐标固定 3 位小数，整型列原样 */
function formatCell(v: number, idx: number, axisCount: number): string {
  return idx < axisCount ? v.toFixed(3) : String(v);
}

function isEditing(r: Row, col: number): boolean {
  const e = editCell.value;
  return !!e && e.recIndex === r.recIndex && e.groupIndex === r.groupIndex && e.col === col;
}

function setCellInput(el: Element | ComponentPublicInstance | null) {
  cellInput.value = (el as HTMLInputElement | null) ?? null;
}

function startCellEdit(r: Row, col: number) {
  editError.value = '';
  editCell.value = { recIndex: r.recIndex, groupIndex: r.groupIndex, col };
  editValue.value =
    col < r.axisCount ? r.values[col].toFixed(3) : String(r.values[col]);
}

function cancelCell() {
  editCell.value = null;
}

function commitCell(r: Row) {
  const target = editCell.value;
  if (!target) return;
  editCell.value = null;

  const n = Number(editValue.value.trim());
  if (!Number.isFinite(n)) {
    editError.value = '请输入有效数字';
    return;
  }

  const rec = records.value[target.recIndex];
  const current = rec.groups[target.groupIndex];
  const next = [...current];

  if (target.col < r.axisCount) {
    next[target.col] = Math.fround(Number(n.toFixed(3)));
  } else {
    if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) {
      editError.value = '整型列必须是 32 位整数';
      return;
    }
    next[target.col] = n;
  }

  rec.groups[target.groupIndex] = next;
  editError.value = '';
  dirty.value = true;
}

watch(editCell, async (val) => {
  if (!val) return;
  await nextTick();
  cellInput.value?.focus();
  cellInput.value?.select();
});

/** 把选中的文件内容载入编辑器 */
function loadOpened(opened: OpenedFile) {
  errorMsg.value = '';
  if (!opened.name.toLowerCase().endsWith('.dat')) {
    errorMsg.value = '请选择 .DAT 示教数据文件';
    return;
  }
  try {
    const result = parseDat(opened.data);
    records.value = result.records;
    header.value = result.header;
    fileName.value = opened.name;
    currentPath.value = opened.path;
    fileSize.value = opened.data.byteLength;
    search.value = '';
    dirty.value = false;
    editCell.value = null;
    editError.value = '';
  } catch (e) {
    errorMsg.value = e instanceof Error ? e.message : String(e);
    records.value = [];
    header.value = null;
    currentPath.value = null;
    fileName.value = '';
  }
}

async function openFile() {
  errorMsg.value = '';
  const opened = await props.platform.openFile();
  if (opened) loadOpened(opened);
}

/** 桌面端：按路径读取（系统拖入） */
async function openPath(path: string) {
  if (!props.platform.readPath) return;
  errorMsg.value = '';
  try {
    loadOpened(await props.platform.readPath(path));
  } catch (e) {
    errorMsg.value = `无法读取 ${path}：${e instanceof Error ? e.message : String(e)}`;
  }
}

async function onDrop(e: DragEvent) {
  isDragging.value = false;
  const f = e.dataTransfer?.files?.[0];
  if (!f) return;
  loadOpened({ name: f.name, path: null, data: await f.arrayBuffer() });
}

function onDropzoneClick() {
  openFile();
}

function exportCsv() {
  if (!records.value.length) return;
  const bytes = new TextEncoder().encode(toCsv(records.value));
  props.platform.saveFile(bytes.buffer as ArrayBuffer, {
    suggestedName: 'sr81xx.csv',
    mime: 'text/csv;charset=utf-8',
    filterName: 'CSV 表格',
    extensions: ['csv'],
  });
}

async function saveDat() {
  if (!records.value.length || !header.value) return;
  const buffer = toDat(records.value, header.value);
  const base = fileName.value.replace(/\.dat$/i, '') || 'SR81XX';
  const result = await props.platform.saveFile(buffer, {
    suggestedName: supportsOverwrite ? `${base}.dat` : `${base}.edited.dat`,
    mime: 'application/octet-stream',
    filterName: '示教数据',
    extensions: ['dat'],
    currentPath: supportsOverwrite ? currentPath.value : null,
  });
  if (!result) return;
  currentPath.value = result.path ?? currentPath.value;
  fileName.value = result.name;
  dirty.value = false;
}

function formatSize(n: number): string {
  if (n >= 1024 * 1024) return (n / 1024 / 1024).toFixed(2) + ' MB';
  if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
  return n + ' B';
}

function onKeydown(e: KeyboardEvent) {
  if (!(e.ctrlKey || e.metaKey)) return;
  const key = e.key.toLowerCase();
  if (key === 's') {
    e.preventDefault();
    void saveDat();
  } else if (key === 'o') {
    e.preventDefault();
    void openFile();
  }
}

let unsubscribeDrop: (() => void) | null = null;

onMounted(() => {
  window.addEventListener('keydown', onKeydown);
  unsubscribeDrop =
    props.platform.onDragDrop?.({
      onEnter: () => {
        isDragging.value = true;
      },
      onLeave: () => {
        isDragging.value = false;
      },
      onDrop: (paths) => {
        isDragging.value = false;
        if (paths[0]) void openPath(paths[0]);
      },
    }) ?? null;
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown);
  unsubscribeDrop?.();
});
</script>

<template>
  <div class="page">
    <header class="header">
      <h1>TeachDat Editor · 示教数据编辑器</h1>
      <p class="subtitle">解析 Sankyo SR81xx 搬运机器人的 SR81XX.DAT 示教文件（支持 4 / 8 / 12 轴），可浏览、编辑示教点并写回 DAT 或导出 CSV。</p>
    </header>

    <div
      class="dropzone"
      :class="{ dragging: isDragging }"
      @click="onDropzoneClick"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="onDrop"
    >
      <div class="drop-icon">⬇</div>
      <div class="drop-text">拖拽 <b>SR81XX.DAT</b> 到此处，或点击选择文件</div>
    </div>

    <p v-if="errorMsg" class="error">{{ errorMsg }}</p>
    <p v-if="editError" class="error">{{ editError }}</p>

    <section v-if="records.length" class="panel">
      <div class="toolbar">
        <div class="summary">
          <span v-if="fileName" class="file-chip" :title="currentPath ?? ''">{{ fileName }} · {{ formatSize(fileSize) }}</span>
          <span>记录 {{ recordCount }} 条 · 展开 {{ rows.length }} 行</span>
          <span v-if="dirty" class="dirty-flag">有未保存的修改</span>
        </div>
        <div class="actions">
          <input v-model="search" type="search" class="search" placeholder="按点名筛选…" />
          <button class="btn ghost" @click="openFile">打开…</button>
          <button class="btn" @click="exportCsv">导出 CSV</button>
          <button class="btn primary" @click="saveDat">保存 DAT</button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th class="idx">#</th>
              <th class="name">点名</th>
              <th v-for="h in numericHeaders" :key="h">{{ h }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in filteredRows" :key="`${r.recIndex}-${r.groupIndex}`">
              <td class="idx">{{ i + 1 }}</td>
              <td class="name">{{ r.name }}</td>
              <td
                v-for="(v, j) in r.values"
                :key="j"
                class="num"
                :class="{ editing: isEditing(r, j) }"
                @dblclick="startCellEdit(r, j)"
              >
                <input
                  v-if="isEditing(r, j)"
                  :ref="setCellInput"
                  v-model="editValue"
                  class="cell-input"
                  :class="{ int: j >= r.axisCount }"
                  @keydown.enter.prevent="commitCell(r)"
                  @keydown.esc.prevent="cancelCell"
                  @blur="commitCell(r)"
                />
                <template v-else>{{ formatCell(v, j, r.axisCount) }}</template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="caption">
        双击任意数值单元格即可编辑（回车确认、Esc 取消）。轴坐标统一按 <b>3 位小数</b> 显示与保存；后 2 列为整型参数（int32）。「保存 DAT」
        {{ supportsOverwrite ? '直接写回当前文件（Ctrl+S，无对话框）' : '下载为新的 *.edited.dat 文件' }}；导出 CSV 仍沿用示教器原始格式（6 位小数）。
        快捷键：Ctrl+O 打开、Ctrl+S 保存。
      </p>
    </section>

    <footer class="footer">© 2026 ovmap · {{ platform.name }}</footer>
  </div>
</template>