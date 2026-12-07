<template>
  <CrudPage
    :service="service.vidbirch.user_account"
    :columns="columns"
    :items="items"
    search-placeholder="搜索用户ID"
  >
    <template #header>
      <el-alert
        type="warning"
        :closable="false"
        show-icon
        class="tip"
        title="本页已合并到「App 用户」"
        description="vidbirch_user_account 只是 App 用户按 userId 关联的积分 / 会员子表。请在「App 用户」里统一编辑积分、会员等级、会员到期（带二次确认）；本页菜单已收起，仅保留兼容入口。"
      />
    </template>
  </CrudPage>
</template>

<script lang="ts" setup>
defineOptions({ name: 'vidbirch-account' });

import { useCool } from '/@/cool';
import CrudPage from '../components/CrudPage.vue';

const { service } = useCool();

const vipLevelDict = [
  { label: '普通用户', value: 0 },
  { label: '会员', value: 1, type: 'success' },
];

const columns = [
  { type: 'selection' },
  { label: '用户ID', prop: 'userId', width: 120 },
  { label: '积分余额', prop: 'credit', width: 120 },
  { label: '累计积分', prop: 'totalCredit', width: 120 },
  { label: '会员等级', prop: 'vipLevel', dict: vipLevelDict, width: 110 },
  {
    label: '会员到期',
    prop: 'vipExpireTime',
    minWidth: 170,
    formatter: (row: any) =>
      row.vipExpireTime ? new Date(row.vipExpireTime).toLocaleString() : '永不过期',
  },
  { type: 'op', buttons: ['edit', 'delete'] },
];

const items = [
  { label: '用户ID', prop: 'userId', required: true, component: { name: 'el-input-number' } },
  { label: '积分余额', prop: 'credit', component: { name: 'el-input-number' } },
  { label: '累计积分', prop: 'totalCredit', component: { name: 'el-input-number' } },
  {
    label: '会员等级',
    prop: 'vipLevel',
    component: { name: 'cl-select', props: { options: vipLevelDict } },
  },
  {
    label: '会员到期（留空 = 永不过期）',
    prop: 'vipExpireTime',
    component: {
      name: 'el-date-picker',
      props: {
        type: 'datetime',
        'value-format': 'YYYY-MM-DD HH:mm:ss',
        placeholder: '留空表示永不过期',
        clearable: true,
      },
    },
  },
];
</script>

<style scoped>
.tip {
  margin-bottom: 10px;
}
</style>
