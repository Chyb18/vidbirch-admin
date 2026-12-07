<template>
  <div class="content-config">
    <el-alert
      type="info"
      :closable="false"
      show-icon
      class="tip"
      title="用户端首页轮播、AI 能力面板、会员套餐与唯一支付通道在这里配置"
      description="保存后：轮播 / 能力入口在用户端下次启动读取启动配置时生效；套餐由服务端即时下发；聚合支付配置即时生效、无需重启。内容填错或留空时会自动回退到内置默认，不会白屏。套餐金额单位为「分」（990 = ¥9.90），定价与权益发放以服务端为准。"
    />

    <el-tabs v-model="activeKey" @tab-change="load">
      <el-tab-pane
        v-for="tab in TABS"
        :key="tab.key"
        :label="tab.label"
        :name="tab.key"
      >
        <PayConfig v-if="tab.key === 'pay.aggregate'" />
        <template v-else>
        <div class="toolbar">
          <el-button type="primary" plain size="small" @click="addRow">+ 新增一行</el-button>
          <el-button size="small" @click="resetDefault">恢复默认</el-button>
          <el-button size="small" @click="previewVisible = true">查看 JSON</el-button>
          <span class="count">共 {{ rows.length }} 条 · 数组顺序即展示顺序</span>
          <div class="spacer" />
          <el-button type="primary" size="small" :loading="saving" @click="save">
            保存并发布
          </el-button>
        </div>

        <el-table :data="rows" size="small" border class="grid">
          <el-table-column type="index" label="#" width="48" />
          <el-table-column
            v-for="col in currentColumns"
            :key="col.prop"
            :label="col.label"
            :width="col.width"
            :min-width="col.minWidth"
          >
            <template #default="{ row }">
              <el-input-number
                v-if="col.type === 'number'"
                v-model="row[col.prop]"
                size="small"
                :min="0"
                :controls="false"
                style="width: 100%"
              />
              <el-input
                v-else
                v-model="row[col.prop]"
                size="small"
                :placeholder="col.hint || ''"
              />
            </template>
          </el-table-column>
          <el-table-column label="操作" width="148" fixed="right">
            <template #default="{ $index }">
              <el-button link size="small" :disabled="$index === 0" @click="move($index, -1)">上移</el-button>
              <el-button
                link
                size="small"
                :disabled="$index === rows.length - 1"
                @click="move($index, 1)"
              >下移</el-button>
              <el-button link type="danger" size="small" @click="remove($index)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>

        <p class="hint-line">{{ tab.hint }}</p>
        </template>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="previewVisible" title="配置 JSON 预览" width="760px" top="8vh">
      <pre class="json-pre">{{ previewText }}</pre>
      <template #footer>
        <el-button @click="previewVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
defineOptions({ name: 'vidbirch-content' });

import { computed, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useCool } from '/@/cool';
import PayConfig from './PayConfig.vue';

const { service } = useCool();

type Col = {
  prop: string;
  label: string;
  width?: number;
  minWidth?: number;
  type?: 'number' | 'text';
  hint?: string;
};

const TABS = [
  {
    key: 'home.banners',
    label: '首页轮播',
    hint: '封面 URL 必填；点击跳转的「模板 ID」可在「模板管理」中查到。额外帧填多个 URL 用英文逗号分隔，会与封面交叉淡入。',
  },
  {
    key: 'home.capabilities',
    label: 'AI 能力入口',
    hint: '路由示例：/create/video?mode=t2v、/create/image?mode=i2i、/(tabs)/templates?section=style。图标名使用 Ionicons 名称。',
  },
  {
    key: 'pay.products',
    label: '会员套餐',
    hint: '金额单位「分」。赠送积分与会员天数填 0 表示不发放。套餐编码必须唯一，下单后服务端会保存快照，改价不影响历史订单。',
  },
  {
    key: 'pay.aggregate',
    label: '聚合支付',
    hint: 'VidBirch 唯一的真实支付通道。填网关地址、商户号、密钥并启用后，用户端才会开放支付；配置缺失时下单明确报错，不会回落到任何沙箱/模拟支付。',
  },
];

const COLUMNS: Record<string, Col[]> = {
  'home.banners': [
    { prop: 'tag', label: '角标', width: 110, hint: '本周热门' },
    { prop: 'title', label: '主标题', width: 150 },
    { prop: 'subtitle', label: '副标题', width: 180 },
    { prop: 'cover', label: '封面图片 URL', minWidth: 250 },
    { prop: 'coversText', label: '额外帧 URL（逗号分隔）', minWidth: 210 },
    { prop: 'videoUrl', label: '视频封面 URL（可选）', minWidth: 190 },
    { prop: 'templateId', label: '跳转模板 ID', width: 140, hint: '如 1' },
  ],
  'home.capabilities': [
    { prop: 'key', label: '标识 key', width: 110 },
    { prop: 'label', label: '名称', width: 120 },
    { prop: 'route', label: '跳转路由', minWidth: 210, hint: '/create/video?mode=t2v' },
    { prop: 'colorsText', label: '渐变色（起始,结束）', minWidth: 190, hint: '#A66CFF,#6A3BFF' },
    { prop: 'icon', label: '主图标', width: 120, hint: 'sparkles' },
    { prop: 'badge', label: '角标图标', width: 120, hint: 'images' },
    { prop: 'badgeColor', label: '角标颜色', width: 120, hint: '#FF6B9A' },
  ],
  'pay.products': [
    { prop: 'code', label: '套餐编码（唯一）', width: 170 },
    { prop: 'name', label: '展示名称', width: 150 },
    { prop: 'amount', label: '金额（分）', width: 130, type: 'number' },
    { prop: 'credit', label: '赠送积分', width: 120, type: 'number' },
    { prop: 'vipDays', label: '会员天数', width: 120, type: 'number' },
  ],
};

/** 与用户端内置常量 / db.json 初始值一致的默认内容 */
const U = (id: string) => `https://images.unsplash.com/${id}?w=900&q=85`;
const DEFAULTS: Record<string, any[]> = {
  'home.banners': [
    { id: 1, tag: '本周热门', title: '让照片动起来', subtitle: '一张照片，生成电影感短片', cover: U('photo-1515886657613-9f3515b0c78f'), covers: [U('photo-1539109136881-3be0616acf4b')], videoUrl: '', templateId: 1 },
    { id: 2, tag: '新品上线', title: '闪耀登场', subtitle: '海边转身，光线替你说话', cover: U('photo-1539109136881-3be0616acf4b'), covers: [U('photo-1529139574466-a303027c1d8b')], videoUrl: '', templateId: 2 },
    { id: 3, tag: '灵感推荐', title: '随性舞动', subtitle: '每一次转身，都自带节奏', cover: U('photo-1531123897727-8f129e1688ce'), covers: [U('photo-1517841905240-472988babdf9')], videoUrl: '', templateId: 8 },
    { id: 4, tag: '限时精选', title: '裙摆生花', subtitle: '花瓣与慢镜头，浪漫刚好', cover: U('photo-1529139574466-a303027c1d8b'), covers: [U('photo-1531123897727-8f129e1688ce')], videoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', templateId: 3 },
  ],
  'home.capabilities': [
    { key: 'vref', label: '视频参考', route: '/create/video?mode=vref', colors: ['#A66CFF', '#6A3BFF'], icon: 'videocam', badge: 'images', badgeColor: '#FF6B9A' },
    { key: 't2v', label: '文字转视频', route: '/create/video?mode=t2v', colors: ['#FF9A5A', '#FF5B6E'], icon: 'document-text', badge: 'play', badgeColor: '#8B5CF6' },
    { key: 'kf2v', label: '首尾帧视频', route: '/create/video?mode=kf2v', colors: ['#4AA8FF', '#2E6BFF'], icon: 'play', badge: 'images', badgeColor: '#7C5CFF' },
    { key: 'i2i', label: 'AI 图片编辑', route: '/create/image?mode=i2i', colors: ['#38CFA0', '#12A87B'], icon: 'sparkles', badge: 'color-wand', badgeColor: '#2ED6A8' },
    { key: 'outfit', label: 'AI 换装', route: '/(tabs)/templates?section=style', colors: ['#FF6B9A', '#E63C7A'], icon: 'shirt', badge: 'sparkles', badgeColor: '#A66CFF' },
    { key: 't2i', label: '文生图', route: '/create/image?mode=t2i', colors: ['#42C6FF', '#2E7CFF'], icon: 'text', badge: 'add', badgeColor: '#5AC8FA' },
  ],
  'pay.products': [
    { code: 'credit_100', name: '100 积分', amount: 990, credit: 100, vipDays: 0 },
    { code: 'credit_500', name: '500 积分', amount: 3990, credit: 500, vipDays: 0 },
    { code: 'vip_week', name: '周会员', amount: 1499, credit: 1500, vipDays: 7 },
    { code: 'vip_month', name: '会员月卡', amount: 1990, credit: 0, vipDays: 30 },
    { code: 'vip_year', name: '年会员', amount: 2999, credit: 1500, vipDays: 365 },
  ],
};

const activeKey = ref(TABS[0].key);
const rows = ref<any[]>([]);
const saving = ref(false);
const previewVisible = ref(false);

const currentColumns = computed<Col[]>(() => COLUMNS[activeKey.value] || []);
const previewText = computed(() => JSON.stringify(toPayload(activeKey.value, rows.value), null, 2));

/** 接口返回 → 表格行（数组字段转成可编辑的逗号分隔文本） */
function fromPayload(key: string, items: any[]): any[] {
  return (items || []).map((it: any) => {
    const row: any = { ...it };
    if (key === 'home.banners') {
      row.coversText = Array.isArray(it.covers) ? it.covers.join(',') : '';
    }
    if (key === 'home.capabilities') {
      row.colorsText = Array.isArray(it.colors) ? it.colors.join(',') : '';
    }
    return row;
  });
}

/** 表格行 → 提交给服务端的 payload */
function toPayload(key: string, list: any[]): any[] {
  return (list || []).map((r: any, i: number) => {
    const { coversText, colorsText, ...rest } = r;
    const out: any = { ...rest };
    if (key === 'home.banners') {
      out.id = Number(r.id) || i + 1;
      out.covers = String(coversText || '').split(',').map((s: string) => s.trim()).filter(Boolean);
      const tid = String(r.templateId ?? '').trim();
      out.templateId = /^\d+$/.test(tid) ? Number(tid) : tid;
    }
    if (key === 'home.capabilities') {
      const cs = String(colorsText || '').split(',').map((s: string) => s.trim()).filter(Boolean);
      out.colors = cs.length >= 2 ? [cs[0], cs[1]] : ['#7C5CFF', '#4A2FD6'];
    }
    if (key === 'pay.products') {
      out.amount = Number(r.amount) || 0;
      out.credit = Number(r.credit) || 0;
      out.vipDays = Number(r.vipDays) || 0;
    }
    return out;
  });
}

function validate(key: string, payload: any[]): string {
  if (!payload.length) return '至少保留一条内容';
  const codes = new Set<string>();
  for (let i = 0; i < payload.length; i++) {
    const p = payload[i];
    if (key === 'home.banners') {
      if (!p.cover || p.templateId === '' || p.templateId === undefined) {
        return `第 ${i + 1} 行：封面 URL 与跳转模板 ID 必填`;
      }
    } else if (key === 'home.capabilities') {
      if (!p.label || !p.route) return `第 ${i + 1} 行：名称与跳转路由必填`;
    } else if (key === 'pay.products') {
      if (!p.code || !p.name) return `第 ${i + 1} 行：套餐编码与名称必填`;
      if (!(p.amount > 0)) return `第 ${i + 1} 行：金额必须大于 0（单位：分）`;
      if (codes.has(p.code)) return `第 ${i + 1} 行：套餐编码重复（${p.code}）`;
      codes.add(p.code);
    }
  }
  return '';
}

async function load() {
  // 聚合支付是对象型配置，由 PayConfig.vue 自己读写，不走 /section 数组接口
  if (activeKey.value === 'pay.aggregate') return;
  try {
    const res: any = await (service.vidbirch.config as any).request({
      url: '/section',
      method: 'GET',
      params: { key: activeKey.value },
    });
    const items = Array.isArray(res) ? res : res?.data ?? res?.list ?? [];
    rows.value = fromPayload(activeKey.value, Array.isArray(items) ? items : []);
  } catch (e: any) {
    ElMessage.error(e?.message || '读取配置失败');
    rows.value = [];
  }
}

function addRow() {
  const blank: any = {};
  currentColumns.value.forEach((c) => { blank[c.prop] = c.type === 'number' ? 0 : ''; });
  if (activeKey.value === 'home.capabilities') {
    blank.colorsText = '#7C5CFF,#4A2FD6';
    blank.icon = 'sparkles';
    blank.badge = 'sparkles';
    blank.badgeColor = '#FF6B9A';
  }
  if (activeKey.value === 'pay.products') blank.amount = 990;
  rows.value.push(blank);
}

function remove(index: number) {
  rows.value.splice(index, 1);
}

function move(index: number, delta: number) {
  const target = index + delta;
  if (target < 0 || target >= rows.value.length) return;
  const list = [...rows.value];
  [list[index], list[target]] = [list[target], list[index]];
  rows.value = list;
}

async function resetDefault() {
  try {
    await ElMessageBox.confirm(
      '将当前页内容恢复为系统默认值（需再点「保存并发布」才会写入），确定继续？',
      '恢复默认',
      { type: 'warning', confirmButtonText: '恢复', cancelButtonText: '取消' }
    );
  } catch {
    return;
  }
  rows.value = fromPayload(activeKey.value, DEFAULTS[activeKey.value] || []);
  ElMessage.success('已填入默认值，请点击「保存并发布」');
}

async function save() {
  const payload = toPayload(activeKey.value, rows.value);
  const err = validate(activeKey.value, payload);
  if (err) {
    ElMessage.warning(err);
    return;
  }
  try {
    await ElMessageBox.confirm(
      `确认将 ${payload.length} 条内容发布到用户端？${activeKey.value === 'pay.products' ? '套餐价格与权益会立即影响新订单。' : ''}`,
      '保存并发布',
      { type: 'warning', confirmButtonText: '确认发布', cancelButtonText: '再检查一下' }
    );
  } catch {
    return;
  }
  saving.value = true;
  try {
    await (service.vidbirch.config as any).request({
      url: '/section',
      method: 'POST',
      data: { key: activeKey.value, items: payload },
    });
    ElMessage.success('已保存并发布');
    await load();
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.content-config {
  padding: 10px;
}
.tip {
  margin-bottom: 12px;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 6px 0 12px;
}
.spacer {
  flex: 1;
}
.count {
  color: #909399;
  font-size: 12px;
  margin-left: 6px;
}
.grid {
  width: 100%;
}
.hint-line {
  color: #909399;
  font-size: 12px;
  line-height: 20px;
  margin-top: 12px;
}
.json-pre {
  max-height: 56vh;
  overflow: auto;
  background: #f6f7f9;
  border-radius: 6px;
  padding: 14px;
  font-size: 12px;
  line-height: 1.6;
}
</style>
