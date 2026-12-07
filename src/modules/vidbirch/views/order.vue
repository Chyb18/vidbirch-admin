<template>
  <CrudPage
    :service="(service as any).payment.order"
    :columns="columns"
    readonly
    search-placeholder="搜索订单号 / 商品"
  />
</template>

<script lang="ts" setup>
defineOptions({ name: 'vidbirch-order' });

import { useCool } from '/@/cool';
import CrudPage from '../components/CrudPage.vue';

const { service } = useCool();

const columns = [
  { label: '订单号', prop: 'orderNo', minWidth: 200 },
  { label: '用户ID', prop: 'userId', width: 100 },
  { label: '商品', prop: 'productName', minWidth: 140 },
  { label: '金额(分)', prop: 'amount', width: 110 },
  { label: '渠道', prop: 'provider', width: 110 },
  {
    label: '状态',
    prop: 'status',
    dict: ['待支付', '已支付', '已关闭', '已退款', '支付失败'],
    width: 100,
  },
  { label: '支付时间', prop: 'paidTime', minWidth: 170 },
  {
    label: '支付结果',
    prop: 'extra',
    minWidth: 180,
    // cl-table 的 formatter 第一个参数是整行 row，不是单元格值，需从 row.extra 取
    formatter: (row: any) => {
      const raw = row?.extra;
      if (!raw) return '-';
      let e: any;
      try {
        e = typeof raw === 'string' ? JSON.parse(raw) : raw;
      } catch {
        return '-';
      }
      if (!e || typeof e !== 'object') return '-';
      if (e.lastOutcome === 'fail') {
        return `失败：${e.failReason || '未完成'}${e.failCount ? ` (${e.failCount}次)` : ''}`;
      }
      return e.lastOutcome === 'success' ? '成功' : '-';
    },
  },
];
</script>
