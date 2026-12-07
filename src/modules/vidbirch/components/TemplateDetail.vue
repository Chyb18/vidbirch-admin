<template>
  <el-drawer
    v-model="visible"
    :title="isNew ? '新增模板' : `编辑模板 · ${form.name || form.id}`"
    size="820px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <div v-loading="loading" class="template-detail">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="编辑与详情已合并为一个弹窗"
        description="这里维护用户端模板的基础信息、展示素材与生成提示词。提示词仅后台可见，用户端不会展示；点击保存前会二次确认。"
      />

      <el-divider content-position="left">基础信息</el-divider>
      <el-form label-width="120px" label-position="left">
        <el-form-item label="模板 ID">
          <span>{{ isNew ? '新增后自动生成' : form.id }}</span>
        </el-form-item>
        <el-form-item label="模板名称" required>
          <el-input v-model="form.name" placeholder="用户端卡片与详情页标题" />
        </el-form-item>
        <el-form-item label="分类 ID" required>
          <el-input-number v-model="form.categoryId" :min="1" />
          <span class="hint inline">对应「模板分类」里的分类</span>
        </el-form-item>
        <el-form-item label="类型">
          <el-select v-model="form.type" style="width: 220px">
            <el-option label="AI 视频" :value="0" />
            <el-option label="AI 图片" :value="1" />
          </el-select>
        </el-form-item>
        <el-form-item label="热门">
          <el-select v-model="form.hot" style="width: 220px">
            <el-option label="否" :value="0" />
            <el-option label="是" :value="1" />
          </el-select>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="form.status" style="width: 220px">
            <el-option label="禁用" :value="0" />
            <el-option label="启用" :value="1" />
          </el-select>
        </el-form-item>
      </el-form>

      <el-divider content-position="left">视频封面（用户端卡片静音循环播放）</el-divider>
      <div class="cover-block">
        <div class="cover-preview">
          <video
            v-if="form.videoUrl"
            :src="form.videoUrl"
            controls
            muted
            playsinline
            preload="metadata"
          />
          <div v-else class="cover-empty">
            <el-icon :size="32"><VideoCamera /></el-icon>
            <span>尚未上传视频封面</span>
          </div>
        </div>
        <div class="cover-actions">
          <cl-upload
            v-model="form.videoUrl"
            type="file"
            accept="video/*,.mp4,.webm,.mov"
            :limit-size="200"
            :show-tag="false"
            text="上传视频封面"
          />
          <p class="hint">建议竖版 9:16，单个文件不超过 200MB；也可直接粘贴视频地址。</p>
          <el-input v-model="form.videoUrl" placeholder="视频地址" clearable />
          <el-button v-if="form.videoUrl" link type="danger" @click="form.videoUrl = ''">
            移除视频封面
          </el-button>
          <p class="hint">静态封面（卡片兜底图）：</p>
          <cl-upload v-model="form.cover" accept="image/*" text="上传静态封面" />
          <p class="hint">额外预览帧（无视频时多帧淡入，最多 3 张）：</p>
          <cl-upload v-model="form.covers" :multiple="true" :limit="3" />
        </div>
      </div>

      <el-divider content-position="left">展示文案</el-divider>
      <el-form label-width="120px" label-position="left">
        <el-form-item label="所属分区">
          <el-select v-model="form.section" style="width: 240px" clearable>
            <el-option v-for="s in SECTIONS" :key="s.value" :label="s.label" :value="s.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="示例标题">
          <el-input v-model="form.exampleTitle" />
        </el-form-item>
        <el-form-item label="示例说明">
          <el-input v-model="form.notice" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="授权提示">
          <el-input v-model="form.disclaimer" />
        </el-form-item>
      </el-form>

      <el-divider content-position="left">生成配置（仅后台，用户端不可见）</el-divider>
      <el-form label-width="120px" label-position="left">
        <el-form-item label="提示词工程" required>
          <el-input
            v-model="form.prompt"
            type="textarea"
            :rows="6"
            placeholder="用英文描述画面主体、运镜、光线、风格。模板创作时服务端强制使用此提示词。"
          />
        </el-form-item>
        <el-form-item label="生成模式">
          <el-select v-model="form.mode" style="width: 240px" filterable allow-create>
            <el-option v-for="m in MODES" :key="m.value" :label="m.label" :value="m.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="模型代码">
          <el-select v-model="form.modelCode" style="width: 240px" filterable allow-create>
            <el-option v-for="m in MODEL_CODES" :key="m.value" :label="m.label" :value="m.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="消耗积分">
          <el-input-number v-model="form.costCredit" :min="1" />
        </el-form-item>
        <el-form-item label="时长(秒)">
          <el-input-number v-model="form.duration" :min="1" />
          <span class="hint inline">图片模板可留空</span>
        </el-form-item>
        <el-form-item label="画面比例">
          <el-select v-model="form.ratio" style="width: 240px" clearable>
            <el-option v-for="r in RATIOS" :key="r.value" :label="r.label" :value="r.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="分辨率">
          <el-select v-model="form.resolution" style="width: 240px" clearable>
            <el-option v-for="r in RESOLUTIONS" :key="r.value" :label="r.label" :value="r.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="素材槽位 JSON">
          <el-input
            v-model="form.slotsText"
            type="textarea"
            :rows="3"
            placeholder='[{"kind":"image","label":"人物","desc":"请上传清晰的正面全身照。"}]'
          />
        </el-form-item>
      </el-form>
    </div>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="save">
        {{ isNew ? '确认新增' : '保存修改' }}
      </el-button>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { VideoCamera } from '@element-plus/icons-vue';
import { useCool } from '/@/cool';
import {
  SECTIONS, MODES, MODEL_CODES, RATIOS, RESOLUTIONS, parseParams,
} from '../utils/templateConfig';

const props = defineProps<{
  modelValue: boolean;
  /** null / 无 id = 新增模式 */
  row: any;
}>();

const emit = defineEmits(['update:modelValue', 'saved']);

const visible = computed({
  get: () => props.modelValue,
  set: (val: boolean) => emit('update:modelValue', val),
});

const { service } = useCool();

const loading = ref(false);
const saving = ref(false);
const isNew = computed(() => !props.row?.id);

function emptyForm(): any {
  return {
    id: 0,
    name: '',
    categoryId: 1,
    type: 0,
    hot: 0,
    sort: 0,
    status: 1,
    cover: '',
    prompt: '',
    videoUrl: '',
    covers: [],
    section: 'style',
    exampleTitle: '',
    notice: '',
    disclaimer: '',
    mode: 'i2v',
    modelCode: 'video-i2v',
    costCredit: 90,
    duration: 6,
    ratio: '9:16',
    resolution: '720p',
    slotsText: '[]',
    params: {},
  };
}

const form = ref<any>(emptyForm());

async function load() {
  if (isNew.value) {
    form.value = emptyForm();
    return;
  }
  loading.value = true;
  try {
    const data: any = await service.vidbirch.template.info({ id: props.row.id });
    const p = parseParams(data?.params);
    form.value = {
      id: data?.id || props.row.id,
      name: data?.name || '',
      categoryId: data?.categoryId ?? 1,
      type: data?.type ?? 0,
      hot: data?.hot ?? 0,
      sort: data?.sort ?? 0,
      status: data?.status ?? 1,
      cover: data?.cover || '',
      prompt: data?.prompt || '',
      videoUrl: p.videoUrl || '',
      covers: Array.isArray(p.covers) ? p.covers : [],
      section: p.section || '',
      exampleTitle: p.exampleTitle || '',
      notice: p.notice || '',
      disclaimer: p.disclaimer || '',
      mode: p.mode || 'i2v',
      modelCode: p.modelCode || 'video-i2v',
      costCredit: p.costCredit ?? 90,
      duration: p.duration ?? 6,
      ratio: p.ratio || '9:16',
      resolution: p.resolution || '720p',
      slotsText: JSON.stringify(p.slots || [], null, 2),
      params: p,
    };
  } catch (e: any) {
    ElMessage.error(e?.message || '加载模板详情失败');
  } finally {
    loading.value = false;
  }
}

function buildParams(p: any) {
  const set = (k: string, v: any) => {
    if (v === undefined || v === null || v === '') delete p[k];
    else p[k] = v;
  };
  set('videoUrl', form.value.videoUrl);
  set('covers', Array.isArray(form.value.covers) && form.value.covers.length ? form.value.covers.filter(Boolean) : null);
  set('section', form.value.section);
  set('exampleTitle', form.value.exampleTitle);
  set('notice', form.value.notice);
  set('disclaimer', form.value.disclaimer);
  set('mode', form.value.mode);
  set('modelCode', form.value.modelCode);
  set('costCredit', form.value.costCredit);
  set('duration', form.value.duration);
  set('ratio', form.value.ratio);
  set('resolution', form.value.resolution);
  if (form.value.slotsText?.trim()) {
    try {
      const s = JSON.parse(form.value.slotsText);
      if (Array.isArray(s)) p.slots = s;
    } catch {
      // 槽位 JSON 非法时保留原值，不阻断保存
    }
  }
  return p;
}

async function save() {
  if (!form.value.name?.trim()) {
    ElMessage.warning('模板名称不能为空');
    return;
  }
  if (!form.value.prompt?.trim()) {
    ElMessage.warning('提示词不能为空');
    return;
  }
  try {
    await ElMessageBox.confirm(
      `确定${isNew.value ? '新增' : '保存'}模板「${form.value.name}」吗？\n保存后会立即影响用户端模板展示与生成效果，请确认提示词与素材无误。`,
      '二次确认',
      { type: 'warning', confirmButtonText: '确认保存', cancelButtonText: '再检查一下' }
    );
  } catch {
    return;
  }

  saving.value = true;
  try {
    const params = buildParams(parseParams(form.value.params));
    const payload: any = {
      name: form.value.name.trim(),
      categoryId: form.value.categoryId,
      type: form.value.type,
      hot: form.value.hot,
      sort: form.value.sort,
      status: form.value.status,
      cover: form.value.cover || '',
      prompt: form.value.prompt.trim(),
      params,
    };
    if (isNew.value) {
      await service.vidbirch.template.add(payload);
    } else {
      await service.vidbirch.template.update({ id: form.value.id, ...payload });
    }
    ElMessage.success(isNew.value ? '模板已新增' : '模板已保存');
    visible.value = false;
    emit('saved');
  } catch (e: any) {
    ElMessage.error(e?.message || '保存模板失败');
  } finally {
    saving.value = false;
  }
}

watch(
  () => props.modelValue,
  (val) => {
    if (val) load();
  }
);
</script>

<style scoped>
.template-detail {
  padding-right: 4px;
}
.cover-block {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 18px;
  align-items: start;
}
.cover-preview {
  width: 240px;
  height: 420px;
  max-height: 56vh;
  overflow: hidden;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-fill-color-light);
  display: flex;
  align-items: center;
  justify-content: center;
}
.cover-preview video {
  width: 100%;
  height: 100%;
  object-fit: contain;
  background: #000;
}
.cover-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
.cover-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.hint {
  margin: 0;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.6;
  word-break: break-all;
}
.hint.inline {
  margin-left: 12px;
}
@media (max-width: 900px) {
  .cover-block {
    grid-template-columns: 1fr;
  }
  .cover-preview {
    width: 100%;
    height: 360px;
  }
}
</style>
