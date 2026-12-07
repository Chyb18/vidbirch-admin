<template>
  <CrudPage
    :service="service.vidbirch.ai_model"
    :columns="columns"
    :items="items"
    :on-opened="fillForm"
    :transform="mergeForm"
    search-placeholder="搜索模型名称或编码"
  >
    <template #header>
      <el-alert
        type="info"
        :closable="false"
        show-icon
        class="model-tip"
        title="模型完全由后台配置：填专属 Key + 接口地址 + 真实模型名即可接入新模型"
        description="「接口协议」决定调用方式（百炼 / 通用 HTTP / 演示），「模型」是协议下的一个实例。新增模型无需改代码；Key 与请求模板只保存在服务端，不下发用户端。真实模型名会显示在用户端模型选择器中。"
      />
      <div class="model-actions">
        <el-button size="small" @click="guideVisible = true">接入指南</el-button>
        <el-button size="small" type="primary" plain :loading="checking" @click="runCheck">
          检查模型配置
        </el-button>
      </div>

      <el-dialog v-model="guideVisible" title="如何接入一个新模型" width="780px" top="6vh">
        <div class="guide">
          <h4>三步接入（不需要写代码）</h4>
          <ol>
            <li>点「新增模型」，填名称、编码、类型（视频 / 图片）、创作模式、消耗积分、状态启用。</li>
            <li>选「接口协议」：百炼系模型选 <b>dashscope</b> 并填真实模型名即可；任意第三方 HTTP 模型选 <b>http</b>，再填专属 API Key、Base URL、真实模型名，并选一个协议预设。</li>
            <li>保存后点「检查模型配置」确认无缺项，用户端对应模式下立即出现该模型；建议用测试账号提交一次生成验证。</li>
          </ol>
          <p class="guide-note">
            已移除内置的火山方舟专用模型与专用适配代码。若以后要接方舟或任何同类 API，用「通用 HTTP 接口」填配置即可，无需再改代码。
          </p>

          <h4>示例一 · 同步图片（OpenAI 兼容 /images/generations）</h4>
          <pre>{{ EXAMPLE_IMAGE }}</pre>

          <h4>示例二 · 异步任务视频（提交 + 轮询）</h4>
          <pre>{{ EXAMPLE_VIDEO }}</pre>

          <h4>可用模板占位符</h4>
          <p class="guide-note">
            {{'{{model}}'}} {{'{{prompt}}'}} {{'{{promptText}}'}} {{'{{images}}'}} {{'{{images[0]}}'}} {{'{{image}}'}}
            {{'{{videoUrls}}'}} {{'{{duration}}'}} {{'{{ratio}}'}} {{'{{resolution}}'}} {{'{{size}}'}}
            {{'{{apiKey}}'}} {{'{{baseUrl}}'}} {{'{{taskId}}'}} {{'{{mode}}'}} {{'{{type}}'}}
          </p>
          <p class="guide-note">
            路径支持点路径（如 <code>data.0.url</code>）与多个候选（逗号分隔）；轮询路径可用 <code>{taskId}</code> 占位。
          </p>
        </div>
        <template #footer>
          <el-button @click="guideVisible = false">关闭</el-button>
        </template>
      </el-dialog>

      <el-dialog v-model="checkVisible" title="模型配置自检（不发起真实调用、不产生费用）" width="760px" top="8vh">
        <el-table :data="checkRows" size="small" max-height="420">
          <el-table-column prop="name" label="模型" min-width="150" />
          <el-table-column prop="code" label="编码" min-width="140" />
          <el-table-column prop="provider" label="协议" width="110" />
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
                {{ row.status === 1 ? '启用' : '禁用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="结论" min-width="260">
            <template #default="{ row }">
              <span :class="row.ok ? 'check-ok' : 'check-bad'">
                {{ row.ok ? '✓ ' : '✗ ' }}{{ row.message }}
              </span>
            </template>
          </el-table-column>
        </el-table>
        <template #footer>
          <el-button type="primary" @click="checkVisible = false">知道了</el-button>
        </template>
      </el-dialog>
    </template>
  </CrudPage>
</template>

<script lang="ts" setup>
defineOptions({ name: 'vidbirch-model' });

import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useCool } from '/@/cool';
import CrudPage from '../components/CrudPage.vue';
import { MODES, RATIOS, RESOLUTIONS, parseParams } from '../utils/templateConfig';

const { service } = useCool();

const typeDict = [
  { label: 'AI 视频', value: 0, type: 'primary' },
  { label: 'AI 图片', value: 1, type: 'success' },
];
const statusDict = [
  { label: '禁用', value: 0, type: 'danger' },
  { label: '启用', value: 1, type: 'success' },
];

/** 与后端 AIService 注册表保持一致（server/src/modules/ai/interface.ts） */
const PROTOCOLS = [
  { label: 'dashscope · 阿里云百炼（万相 / Qwen Image）', value: 'dashscope' },
  { label: 'http · 通用 HTTP 接口（可接任意供应商）', value: 'http' },
  { label: 'mock · 演示占位（不调用真实接口）', value: 'mock' },
];

/** 与后端 HTTP_PRESETS 保持一致 */
const PRESETS = [
  { label: '同步图片 · POST 一次即返回图片', value: 'sync-image' },
  { label: '异步任务视频 · 提交 + 轮询', value: 'async-video' },
  { label: '完全自定义 · 手写请求模板', value: 'custom' },
];

const AUTH_TYPES = [
  { label: 'Bearer Token（默认）', value: 'bearer' },
  { label: '自定义 Header', value: 'header' },
  { label: '无需鉴权', value: 'none' },
];

const METHODS = [
  { label: 'POST', value: 'POST' },
  { label: 'GET', value: 'GET' },
  { label: 'PUT', value: 'PUT' },
];

const EXAMPLE_IMAGE = `{
  "mode": "t2i",
  "apiKey": "sk-你的专属Key",
  "baseUrl": "https://api.example.com/v1",
  "apiModel": "your-image-model-id",
  "http": {
    "preset": "sync-image",
    "authType": "bearer",
    "submit": { "path": "/images/generations" },
    "syncResultPath": ["data.0.url"]
  }
}`;

const EXAMPLE_VIDEO = `{
  "mode": "t2v",
  "apiKey": "你的专属Key",
  "baseUrl": "https://api.example.com/v3",
  "apiModel": "模型ID 或 ep-接入点ID",
  "http": {
    "preset": "async-video",
    "submit": { "path": "/contents/generations/tasks" },
    "taskIdPath": ["id"],
    "poll": {
      "path": "/contents/generations/tasks/{taskId}",
      "statusPath": "status",
      "successValues": ["succeeded"],
      "failValues": ["failed", "cancelled"],
      "resultPath": ["content.video_url"]
    },
    "promptSuffix": " --dur {{duration}} --rs {{resolution}} --rt {{ratio}}"
  }
}`;

const columns = [
  { type: 'selection' },
  { label: '模型名称', prop: 'name', minWidth: 160 },
  { label: '编码', prop: 'code', minWidth: 150 },
  { label: '类型', prop: 'type', dict: typeDict, minWidth: 100 },
  { label: '接口协议', prop: 'provider', minWidth: 120 },
  {
    label: '创作模式',
    prop: 'mode',
    minWidth: 110,
    formatter: (row: any) => parseParams(row.params).mode || '全部模式',
  },
  {
    label: '真实调用模型名',
    prop: 'apiModel',
    minWidth: 200,
    formatter: (row: any) => {
      const p = parseParams(row.params);
      return p.apiModel || '协议默认映射';
    },
  },
  {
    label: 'Key 配置',
    prop: 'keyState',
    minWidth: 120,
    formatter: (row: any) => (parseParams(row.params).apiKey ? '● 后台配置' : '环境变量 / 无需'),
  },
  { label: '消耗积分', prop: 'costCredit', minWidth: 100 },
  { label: '排序', prop: 'sort', minWidth: 80 },
  { label: '状态', prop: 'status', dict: statusDict, minWidth: 90 },
  { type: 'op', buttons: ['edit', 'delete'] },
];

const items = [
  { label: '模型名称', prop: 'name', required: true, component: { name: 'el-input' } },
  {
    label: '模型编码（唯一，如 video-t2v-pro）',
    prop: 'code',
    required: true,
    component: { name: 'el-input' },
  },
  {
    label: '类型（0 视频 / 1 图片）',
    prop: 'type',
    component: { name: 'cl-select', props: { options: typeDict } },
  },
  {
    label: '接口协议',
    prop: 'provider',
    required: true,
    component: {
      name: 'cl-select',
      props: { options: PROTOCOLS, filterable: true },
    },
  },
  {
    label: '创作模式（留空 = 该类型下所有模式可见）',
    prop: '_mode',
    component: { name: 'cl-select', props: { options: MODES, clearable: true } },
  },
  { label: '封面', prop: 'cover', component: { name: 'cl-upload' } },
  { label: '描述', prop: 'description', component: { name: 'el-input', props: { type: 'textarea' } } },
  { label: '消耗积分', prop: 'costCredit', component: { name: 'el-input-number' } },
  { label: '排序', prop: 'sort', component: { name: 'el-input-number' } },
  {
    label: '状态',
    prop: 'status',
    component: { name: 'cl-select', props: { options: statusDict } },
  },

  // 凭证与模型名：三条协议通用
  {
    label: '① 专属 API Key｜通用 HTTP 协议必填',
    prop: '_apiKey',
    component: {
      name: 'el-input',
      props: { 'show-password': true, placeholder: 'sk-… 仅存服务端，不下发用户端', clearable: true },
    },
  },
  {
    label: '② 接口地址 Base URL｜通用 HTTP 协议必填',
    prop: '_baseUrl',
    component: { name: 'el-input', props: { placeholder: 'https://api.example.com/v1', clearable: true } },
  },
  {
    label: '③ 真实模型名 apiModel｜用户端选择器显示此值',
    prop: '_apiModel',
    component: {
      name: 'el-input',
      props: { placeholder: '供应商 Model ID 或 ep-接入点ID；填写后用于实际调用', clearable: true },
    },
  },

  // 通用 HTTP 协议专用（provider=http 时生效，留空则用协议预设默认值）
  {
    label: '【HTTP】协议预设',
    prop: '_httpPreset',
    component: { name: 'cl-select', props: { options: PRESETS, clearable: true } },
  },
  {
    label: '【HTTP】鉴权方式',
    prop: '_authType',
    component: { name: 'cl-select', props: { options: AUTH_TYPES, clearable: true } },
  },
  {
    label: '【HTTP】鉴权 Header 名（自定义 Header 时）',
    prop: '_authHeader',
    component: { name: 'el-input', props: { placeholder: '如 X-Api-Key', clearable: true } },
  },
  {
    label: '【HTTP】鉴权值模板',
    prop: '_authValue',
    component: { name: 'el-input', props: { placeholder: '留空 = Bearer {{apiKey}}', clearable: true } },
  },
  {
    label: '【HTTP】提交路径（留空用预设默认）',
    prop: '_submitPath',
    component: { name: 'el-input', props: { placeholder: '/images/generations', clearable: true } },
  },
  {
    label: '【HTTP】提交方法',
    prop: '_submitMethod',
    component: { name: 'cl-select', props: { options: METHODS, clearable: true } },
  },
  {
    label: '【HTTP】额外请求头 JSON',
    prop: '_submitHeaders',
    component: { name: 'el-input', props: { type: 'textarea', rows: 3, placeholder: '{ "X-Foo": "bar" }' } },
  },
  {
    label: '【HTTP】请求体模板 JSON（留空用预设生成）',
    prop: '_bodyTemplate',
    component: {
      name: 'el-input',
      props: { type: 'textarea', rows: 4, placeholder: '{ "model": "{{model}}", "prompt": "{{prompt}}" }' },
    },
  },
  {
    label: '【HTTP】任务 ID 路径（异步，多个用逗号分隔）',
    prop: '_taskIdPath',
    component: { name: 'el-input', props: { placeholder: 'id, output.task_id', clearable: true } },
  },
  {
    label: '【HTTP】同步结果路径（多个用逗号分隔）',
    prop: '_syncResultPath',
    component: { name: 'el-input', props: { placeholder: 'data.0.url, images.0.url', clearable: true } },
  },
  {
    label: '【HTTP】轮询路径（可用 {taskId}）',
    prop: '_pollPath',
    component: { name: 'el-input', props: { placeholder: '/tasks/{taskId}', clearable: true } },
  },
  {
    label: '【HTTP】轮询状态路径',
    prop: '_pollStatusPath',
    component: { name: 'el-input', props: { placeholder: 'status', clearable: true } },
  },
  {
    label: '【HTTP】成功状态值（逗号分隔）',
    prop: '_successValues',
    component: { name: 'el-input', props: { placeholder: 'succeeded, SUCCEEDED', clearable: true } },
  },
  {
    label: '【HTTP】失败状态值（逗号分隔）',
    prop: '_failValues',
    component: { name: 'el-input', props: { placeholder: 'failed, cancelled', clearable: true } },
  },
  {
    label: '【HTTP】轮询结果路径（多个用逗号分隔）',
    prop: '_pollResultPath',
    component: { name: 'el-input', props: { placeholder: 'content.video_url, output.video_url', clearable: true } },
  },
  {
    label: '【HTTP】失败原因路径',
    prop: '_failReasonPath',
    component: { name: 'el-input', props: { placeholder: 'error.message', clearable: true } },
  },
  {
    label: '【HTTP】提示词后缀模板',
    prop: '_promptSuffix',
    component: {
      name: 'el-input',
      props: { placeholder: ' --dur {{duration}} --rs {{resolution}}', clearable: true },
    },
  },

  // 默认生成参数：用户端未选择时兜底
  { label: '默认时长(秒)', prop: '_duration', component: { name: 'el-input-number', props: { min: 1, max: 60 } } },
  { label: '默认画面比例', prop: '_ratio', component: { name: 'cl-select', props: { options: RATIOS, clearable: true } } },
  { label: '默认分辨率', prop: '_resolution', component: { name: 'cl-select', props: { options: RESOLUTIONS, clearable: true } } },
  { label: '默认图片尺寸', prop: '_size', component: { name: 'el-input', props: { placeholder: '1024x1024 / 2K', clearable: true } } },

  {
    label: '高级｜完整参数 JSON（上方字段自动合并，可在此手写全部 http 模板）',
    prop: 'params',
    component: { name: 'el-input', props: { type: 'textarea', rows: 7 } },
  },
];

/** 数组/字符串 -> 文本框展示 */
function toText(v: any): string {
  if (Array.isArray(v)) return v.join(', ');
  return v === undefined || v === null ? '' : String(v);
}

/** 文本框 -> 路径数组；空则返回 undefined（让预设默认值生效） */
function toPaths(v: any): string[] | undefined {
  const list = String(v || '')
    .split(/[,，\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
  return list.length ? list : undefined;
}

/** JSON 文本框解析：空 -> undefined（删除）；非法 -> null（保留原值） */
function parseJsonField(v: any): any {
  const s = String(v || '').trim();
  if (!s) return undefined;
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

/** 打开表单：把 params + params.http 拆到可视化字段 */
function fillForm(data: any) {
  const p = parseParams(data.params);
  const http = p.http && typeof p.http === 'object' ? p.http : {};
  const submit = http.submit && typeof http.submit === 'object' ? http.submit : {};
  const poll = http.poll && typeof http.poll === 'object' ? http.poll : {};

  data._mode = p.mode || '';
  data._apiKey = p.apiKey || '';
  data._baseUrl = p.baseUrl || '';
  data._apiModel = p.apiModel || '';
  data._duration = p.duration ?? undefined;
  data._ratio = p.ratio || '';
  data._resolution = p.resolution || '';
  data._size = p.size || '';

  data._httpPreset = http.preset || '';
  data._authType = http.authType || '';
  data._authHeader = http.authHeader || '';
  data._authValue = http.authValue || '';
  data._promptSuffix = http.promptSuffix || '';
  data._submitPath = submit.path || '';
  data._submitMethod = submit.method || '';
  data._submitHeaders = submit.headers && Object.keys(submit.headers).length
    ? JSON.stringify(submit.headers, null, 2) : '';
  data._bodyTemplate = submit.body && Object.keys(submit.body).length
    ? JSON.stringify(submit.body, null, 2) : '';
  data._taskIdPath = toText(http.taskIdPath);
  data._syncResultPath = toText(http.syncResultPath);
  data._pollPath = poll.path || '';
  data._pollStatusPath = poll.statusPath || '';
  data._successValues = toText(poll.successValues);
  data._failValues = toText(poll.failValues);
  data._pollResultPath = toText(poll.resultPath);
  data._failReasonPath = toText(poll.failReasonPath);

  data.params = JSON.stringify(p, null, 2);
}

/** 提交：可视化字段合并回 params.http，清理临时字段 */
function mergeForm(data: any) {
  const p = parseParams(data.params);
  const http: any = p.http && typeof p.http === 'object' ? { ...p.http } : {};
  const submit: any = http.submit && typeof http.submit === 'object' ? { ...http.submit } : {};
  const poll: any = http.poll && typeof http.poll === 'object' ? { ...http.poll } : {};

  const set = (obj: any, key: string, v: any) => {
    if (v === undefined || v === null || v === '') delete obj[key];
    else obj[key] = v;
  };
  const setJson = (obj: any, key: string, v: any) => {
    const parsed = parseJsonField(v);
    if (parsed === null) return; // 非法 JSON：保留高级框里的原值，不阻断保存
    set(obj, key, parsed);
  };

  set(p, 'mode', data._mode);
  set(p, 'apiKey', data._apiKey);
  set(p, 'baseUrl', data._baseUrl);
  set(p, 'apiModel', data._apiModel);
  set(p, 'duration', data._duration);
  set(p, 'ratio', data._ratio);
  set(p, 'resolution', data._resolution);
  set(p, 'size', data._size);

  set(http, 'preset', data._httpPreset);
  set(http, 'authType', data._authType);
  set(http, 'authHeader', data._authHeader);
  set(http, 'authValue', data._authValue);
  set(http, 'promptSuffix', data._promptSuffix);
  set(http, 'taskIdPath', toPaths(data._taskIdPath));
  set(http, 'syncResultPath', toPaths(data._syncResultPath));

  set(submit, 'path', data._submitPath);
  set(submit, 'method', data._submitMethod);
  setJson(submit, 'headers', data._submitHeaders);
  setJson(submit, 'body', data._bodyTemplate);

  set(poll, 'path', data._pollPath);
  set(poll, 'statusPath', data._pollStatusPath);
  set(poll, 'successValues', toPaths(data._successValues));
  set(poll, 'failValues', toPaths(data._failValues));
  set(poll, 'resultPath', toPaths(data._pollResultPath));
  set(poll, 'failReasonPath', toPaths(data._failReasonPath));

  // custom 预设填了轮询路径即启用轮询；其它预设由代码内置配置决定
  if (http.preset === 'custom' && poll.path) poll.enabled = true;
  else delete poll.enabled;

  if (Object.keys(submit).length) http.submit = submit;
  else delete http.submit;
  if (Object.keys(poll).length) http.poll = poll;
  else delete http.poll;
  if (Object.keys(http).length) p.http = http;
  else delete p.http;

  data.params = p;
  Object.keys(data).forEach((k) => {
    if (k.startsWith('_')) delete data[k];
  });
  return data;
}

/** 配置自检：不发起真实模型调用，只校验必填项与协议是否注册 */
const checking = ref(false);
const checkVisible = ref(false);
const checkRows = ref<any[]>([]);
const guideVisible = ref(false);

async function runCheck() {
  checking.value = true;
  try {
    const res: any = await (service.vidbirch.ai_model as any).request({
      url: '/check',
      method: 'GET',
    });
    const rows = Array.isArray(res) ? res : res?.data ?? res?.list ?? [];
    checkRows.value = Array.isArray(rows) ? rows : [];
    if (!checkRows.value.length) {
      ElMessage.warning('未读取到模型配置');
      return;
    }
    checkVisible.value = true;
  } catch (e: any) {
    ElMessage.error(e?.message || '配置自检接口调用失败');
  } finally {
    checking.value = false;
  }
}
</script>

<style scoped>
.model-tip {
  margin-bottom: 8px;
}
.model-actions {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}
.guide {
  font-size: 13px;
  line-height: 1.7;
  color: var(--el-text-color-primary);
}
.guide h4 {
  margin: 16px 0 6px;
  font-size: 14px;
}
.guide ol {
  padding-left: 20px;
  margin: 6px 0;
}
.guide li {
  margin-bottom: 4px;
}
.guide pre {
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  padding: 10px 12px;
  font-size: 12px;
  line-height: 1.5;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-all;
}
.guide-note {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  margin: 6px 0;
}
.guide code {
  background: var(--el-fill-color);
  padding: 1px 4px;
  border-radius: 4px;
}
.check-ok {
  color: var(--el-color-success);
}
.check-bad {
  color: var(--el-color-danger);
}
</style>
