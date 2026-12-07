<template>
  <CrudPage
    :key="refreshKey"
    :service="service.vidbirch.template"
    :columns="columns"
    :show-add="false"
    :show-upsert="false"
    :show-multi-delete="true"
    search-placeholder="搜索模板名称"
  >
    <template #header>
      <el-alert
        type="info"
        :closable="false"
        show-icon
        class="tip"
        title="编辑与详情已合二为一"
        description="点击「编辑」或「新增模板」都打开同一个弹窗，可直接改基础信息、上传视频封面、编辑提示词与生成配置；保存前会二次确认。"
      />
    </template>
    <template #toolbar>
      <el-button type="primary" @click="openNew">新增模板</el-button>
    </template>
  </CrudPage>

  <TemplateDetail
    v-model="detailVisible"
    :row="detailRow"
    @saved="refreshKey++"
  />
</template>

<script lang="ts" setup>
defineOptions({ name: 'vidbirch-template' });

import { ref } from 'vue';
import { useCool } from '/@/cool';
import CrudPage from '../components/CrudPage.vue';
import TemplateDetail from '../components/TemplateDetail.vue';
import { hasCoverVideo } from '../utils/templateConfig';

const { service } = useCool();

const detailVisible = ref(false);
const detailRow = ref<any>(null);
const refreshKey = ref(0);

function openDetail(row: any) {
  detailRow.value = row;
  detailVisible.value = true;
}

function openNew() {
  detailRow.value = null;
  detailVisible.value = true;
}

const columns = [
  { type: 'selection' },
  { label: '模板名称', prop: 'name', minWidth: 170 },
  { label: '分类ID', prop: 'categoryId', minWidth: 90 },
  { label: '类型', prop: 'type', dict: [{ label: 'AI视频', value: 0 }, { label: 'AI图片', value: 1 }], minWidth: 90 },
  {
    label: '封面视频',
    prop: 'params',
    minWidth: 110,
    formatter: (row: any) => (hasCoverVideo(row) ? '● 已配置' : '— 未配置'),
  },
  { label: '热门', prop: 'hot', dict: [{ label: '否', value: 0 }, { label: '是', value: 1 }], minWidth: 75 },
  { label: '使用次数', prop: 'useCount', minWidth: 95 },
  { label: '收藏数', prop: 'collectCount', minWidth: 85 },
  { label: '排序', prop: 'sort', minWidth: 75 },
  { label: '状态', prop: 'status', dict: [{ label: '禁用', value: 0 }, { label: '启用', value: 1 }], minWidth: 85 },
  {
    type: 'op',
    width: 170,
    buttons: [
      {
        label: '编辑',
        type: 'primary',
        onClick: ({ scope }: any) => openDetail(scope.row),
      },
      'delete',
    ],
  },
];
</script>

<style scoped>
.tip {
  margin-bottom: 10px;
}
</style>
