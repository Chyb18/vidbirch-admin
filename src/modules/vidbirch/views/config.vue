<template>
  <CrudPage
    :service="service.vidbirch.config"
    :columns="columns"
    :items="items"
    search-placeholder="搜索配置键或内容"
  >
    <template #header>
      <el-alert
        type="info"
        :closable="false"
        show-icon
        class="tip"
        title="这些内容直接体现在用户端的「说明 / 条款」页面"
        description="修改 cValue 保存后，用户端说明页、会员引导文案、版本号会立即读到新内容。首页轮播 / AI 能力入口 / 会员套餐是 JSON 结构，请到「内容与套餐」页结构化编辑，不建议在此直接改文本。"
      />
    </template>
  </CrudPage>
</template>

<script lang="ts" setup>
defineOptions({ name: 'vidbirch-config' });

import { useCool } from '/@/cool';
import CrudPage from '../components/CrudPage.vue';

const { service } = useCool();

/** 标准配置键 -> 用户端展示位置 */
const KEY_MAP: Record<string, string> = {
  'boot.showMemberGuide': '启动会员引导开关（1 展示 / 0 关闭）',
  'member.message': '会员引导页文案',
  'text.about': '我的账户 → 关于我们',
  'text.contact': '我的账户 → 联系我们',
  'text.faq': '我的账户 → 常见问题',
  'text.terms': '我的账户 → 服务条款',
  'text.privacy': '我的账户 → 隐私政策',
  'text.credit': '什么是积分 / 积分说明',
  'text.version': '我的账户 → 版本',
  'home.banners': '首页轮播（JSON → 内容与套餐页）',
  'home.capabilities': 'AI 能力入口（JSON → 内容与套餐页）',
  'pay.products': '会员套餐（JSON → 内容与套餐页）',
  'template.showDemo': '演示模板混入开关（1 开启 / 0 关闭）',
};

const keyOptions = Object.keys(KEY_MAP).map((k) => ({
  label: `${k}（${KEY_MAP[k]}）`,
  value: k,
}));

const columns = [
  { label: '配置键', prop: 'cKey', minWidth: 200 },
  {
    label: '用户端展示位置',
    prop: 'usage',
    minWidth: 240,
    formatter: (row: any) => KEY_MAP[row.cKey] || '自定义键（用户端按 key 读取）',
  },
  { label: '配置值', prop: 'cValue', minWidth: 300, showOverflowTooltip: true },
  { label: '备注', prop: 'remark', minWidth: 150 },
  { type: 'op', buttons: ['edit', 'delete'] },
];

const items = [
  {
    label: '配置键',
    prop: 'cKey',
    required: true,
    component: {
      name: 'cl-select',
      props: {
        options: keyOptions,
        filterable: true,
        allowCreate: true,
        placeholder: '选择标准键，或输入自定义键',
      },
    },
  },
  {
    label: '配置值（用户端说明正文，可多行）',
    prop: 'cValue',
    component: { name: 'el-input', props: { type: 'textarea', rows: 6 } },
  },
  { label: '备注', prop: 'remark', component: { name: 'el-input' } },
];
</script>

<style scoped>
.tip {
  margin-bottom: 10px;
}
</style>
