<template>
  <div class="overview">
    <el-scrollbar>
      <div class="overview__inner">
        <div class="hero">
          <div>
            <h1>VidBirch 管理后台</h1>
            <p>AI 视频 / 图片创作应用的运营中枢：模板、模型、用户、积分与订单统一维护。</p>
          </div>
          <el-tag type="success" effect="dark" size="large">运营中</el-tag>
        </div>

        <div v-loading="loading" class="stats">
          <el-row :gutter="16">
            <el-col v-for="s in stats" :key="s.label" :xs="12" :sm="8" :lg="4">
              <el-card shadow="hover" class="stat-card" @click="go(s.path)">
                <div class="stat-card__label">{{ s.label }}</div>
                <div class="stat-card__value">{{ s.value }}</div>
                <div class="stat-card__tip">{{ s.tip }}</div>
              </el-card>
            </el-col>
          </el-row>
        </div>

        <el-row :gutter="16" class="shortcuts">
          <el-col :xs="24" :md="12">
            <el-card shadow="never">
              <template #header><span>常用操作</span></template>
              <div class="links">
                <el-button
                  v-for="l in links"
                  :key="l.path"
                  type="primary"
                  plain
                  @click="go(l.path)"
                >
                  {{ l.label }}
                </el-button>
              </div>
            </el-card>
          </el-col>
          <el-col :xs="24" :md="12">
            <el-card shadow="never">
              <template #header><span>说明</span></template>
              <ul class="notes">
                <li>模板管理中「详情」可上传视频封面、修改生成提示词；提示词不会下发给用户端。</li>
                <li>创作记录、积分流水、订单、App 用户为业务数据，默认只读，避免误改。</li>
                <li>框架自带的教程、示例、插件与演示页已从菜单移除，仅保留后台权限与素材管理。</li>
              </ul>
            </el-card>
          </el-col>
        </el-row>
      </div>
    </el-scrollbar>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'vidbirch-overview' });

import { onMounted, reactive, ref } from 'vue';
import { useCool } from '/@/cool';

const { service, router } = useCool();
const loading = ref(false);

const stats = reactive([
  { label: '模板', value: 0, tip: '模板管理', path: '/vidbirch/template' },
  { label: 'AI 模型', value: 0, tip: '模型清单', path: '/vidbirch/model' },
  { label: '模板分类', value: 0, tip: '分区配置', path: '/vidbirch/category' },
  { label: 'App 用户', value: 0, tip: '注册用户', path: '/vidbirch/appUser' },
  { label: '创作记录', value: 0, tip: '生成任务', path: '/vidbirch/creation' },
  { label: '订单', value: 0, tip: '支付订单', path: '/vidbirch/order' },
]);

const sources: any[] = [
  () => service.vidbirch.template.page({ page: 1, size: 1 }),
  () => service.vidbirch.ai_model.page({ page: 1, size: 1 }),
  () => service.vidbirch.template_category.page({ page: 1, size: 1 }),
  () => service.user.info.page({ page: 1, size: 1 }),
  () => service.vidbirch.creation.page({ page: 1, size: 1 }),
  () => (service as any).payment.order.page({ page: 1, size: 1 }),
];

const links = [
  { label: '模板管理', path: '/vidbirch/template' },
  { label: 'AI 模型', path: '/vidbirch/model' },
  { label: 'App 用户', path: '/vidbirch/appUser' },
  { label: '业务配置', path: '/vidbirch/config' },
];

function go(path: string) {
  if (path) router.push(path);
}

async function load() {
  loading.value = true;
  const results = await Promise.all(
    sources.map((fn) => fn().catch(() => null))
  );
  results.forEach((res: any, i) => {
    const total = res?.pagination?.total ?? res?.total ?? res?.list?.length ?? 0;
    stats[i].value = Number(total) || 0;
  });
  loading.value = false;
}

onMounted(load);
</script>

<style scoped>
.overview {
  height: 100%;
  background: var(--el-bg-color-page);
}

.overview__inner {
  padding: 20px;
}

.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 28px;
  margin-bottom: 18px;
  border-radius: 10px;
  color: #fff;
  background: linear-gradient(120deg, #4b6cb7, #6a4bb7);
}

.hero h1 {
  margin: 0 0 8px;
  font-size: 24px;
  letter-spacing: 1px;
}

.hero p {
  margin: 0;
  font-size: 13px;
  opacity: 0.85;
}

.stat-card {
  margin-bottom: 16px;
  cursor: pointer;
}

.stat-card__label {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.stat-card__value {
  margin: 10px 0 4px;
  font-size: 30px;
  font-weight: 600;
  color: var(--el-color-primary);
}

.stat-card__tip {
  color: var(--el-text-color-placeholder);
  font-size: 12px;
}

.shortcuts {
  margin-top: 4px;
}

.links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.notes {
  margin: 0;
  padding-left: 18px;
  color: var(--el-text-color-regular);
  font-size: 13px;
  line-height: 2;
}
</style>
