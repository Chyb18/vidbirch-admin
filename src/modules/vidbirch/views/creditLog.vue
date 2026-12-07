<template>
  <CrudPage
    :service="service.vidbirch.credit_log"
    :columns="columns"
    readonly
    search-placeholder="搜索业务类型"
  />
</template>

<script lang="ts" setup>
defineOptions({ name: 'vidbirch-credit-log' });

import { useCool } from '/@/cool';
import CrudPage from '../components/CrudPage.vue';

const { service } = useCool();

const columns = [
  { label: '用户ID', prop: 'userId', width: 110 },
  { label: '方向', prop: 'direction', dict: ['收入', '支出'], width: 90 },
  { label: '积分', prop: 'credit', width: 90 },
  { label: '余额', prop: 'balance', width: 100 },
  { label: '业务类型', prop: 'bizType', minWidth: 140 },
  { label: '备注', prop: 'remark', minWidth: 180 },
  { label: '时间', prop: 'createTime', minWidth: 170 },
];
</script>
