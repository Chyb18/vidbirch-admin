<template>
  <CrudPage
    :service="service.vidbirch.template_category"
    :columns="columns"
    :items="items"
    search-placeholder="搜索分类名称"
  >
    <template #header>
      <el-alert
        type="info"
        :closable="false"
        show-icon
        class="tip"
        title="分类驱动用户端首页分区"
        description="修改名称 / 类型 / 排序 / 状态后用户端下次拉取分类即生效；删除分类前请确认没有模板仍在引用该分类 ID，删除操作会二次确认。"
      />
    </template>
  </CrudPage>
</template>

<script lang="ts" setup>
defineOptions({ name: 'vidbirch-category' });

import { useCool } from '/@/cool';
import CrudPage from '../components/CrudPage.vue';

const { service } = useCool();

const typeDict = [
  { label: 'AI 视频', value: 0, type: 'primary' },
  { label: 'AI 图片', value: 1, type: 'success' },
];
const statusDict = [
  { label: '禁用', value: 0, type: 'danger' },
  { label: '启用', value: 1, type: 'success' },
];

const columns = [
  { type: 'selection' },
  { label: '分类名称', prop: 'name', minWidth: 160 },
  { label: '类型', prop: 'type', dict: typeDict, minWidth: 100 },
  { label: '图标', prop: 'icon', minWidth: 120 },
  { label: '排序', prop: 'sort', minWidth: 80 },
  { label: '状态', prop: 'status', dict: statusDict, minWidth: 90 },
  { type: 'op', buttons: ['edit', 'delete'] },
];

const items = [
  { label: '分类名称', prop: 'name', required: true, component: { name: 'el-input' } },
  {
    label: '类型',
    prop: 'type',
    component: { name: 'cl-select', props: { options: typeDict } },
  },
  { label: '图标', prop: 'icon', component: { name: 'el-input' } },
  { label: '排序', prop: 'sort', component: { name: 'el-input-number' } },
  {
    label: '状态',
    prop: 'status',
    component: { name: 'cl-select', props: { options: statusDict } },
  },
];
</script>

<style scoped>
.tip {
  margin-bottom: 10px;
}
</style>
