<template>
  <CrudPage
    :service="service.vidbirch.creation"
    :columns="columns"
    readonly
    search-placeholder="搜索提示词"
  />
</template>

<script lang="ts" setup>
defineOptions({ name: 'vidbirch-creation' });

import { useCool } from '/@/cool';
import CrudPage from '../components/CrudPage.vue';

const { service } = useCool();

const columns = [
  { label: 'ID', prop: 'id', width: 80 },
  { label: '用户ID', prop: 'userId', width: 100 },
  { label: '类型', prop: 'type', dict: ['AI视频', 'AI图片'], width: 100 },
  { label: '模型', prop: 'modelCode', minWidth: 140 },
  { label: '提示词', prop: 'prompt', minWidth: 240 },
  { label: '状态', prop: 'status', dict: ['排队中', '生成中', '成功', '失败'], width: 100 },
  { label: '消耗积分', prop: 'credit', width: 100 },
  { label: '创建时间', prop: 'createTime', minWidth: 170 },
];
</script>
