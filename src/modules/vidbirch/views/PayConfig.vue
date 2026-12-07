<template>
  <div class="pay-config">
    <el-alert
      type="success"
      :closable="false"
      show-icon
      class="tip"
      title="当前支付通道：模拟支付（mock）"
      description="按项目决策不使用聚合支付。模拟支付无需商户参数、不产生真实扣款，用户端可直接验证「下单 → 支付成功/失败 → 权益到账」完整流程。下方聚合支付配置已停用，仅作保留，填写与否都不影响用户端支付。"
    />

    <div class="layout">
      <div class="main">
        <el-form :model="form" label-width="150px" size="small" class="form">
          <el-divider content-position="left">聚合支付配置（已停用，仅作保留）</el-divider>
          <el-form-item label="启用支付">
            <el-switch v-model="form.enabled" active-text="已启用" inactive-text="已关闭" />
            <span class="inline-hint">关闭时用户端提示「支付通道配置中，暂不可用」</span>
          </el-form-item>
          <el-form-item label="用户端展示名">
            <el-input v-model="form.label" placeholder="聚合支付" style="width: 320px" />
          </el-form-item>
          <el-form-item label="网关地址" required>
            <el-input v-model="form.gateway" placeholder="https://pay.example.com" style="width: 420px" />
            <span class="inline-hint">不带尾斜杠，必须 https</span>
          </el-form-item>
          <el-form-item label="商户号 / PID" required>
            <el-input v-model="form.mchId" placeholder="聚合平台分配的商户 ID" style="width: 320px" />
          </el-form-item>
          <el-form-item label="商户密钥" required>
            <el-input
              v-model="form.apiKey"
              type="password"
              show-password
              placeholder="留空或保持掩码 = 不修改；输入新值才会覆盖"
              style="width: 420px"
            />
            <span class="inline-hint">
              {{ apiKeySet ? '已配置（显示的是掩码，保存时不会覆盖）' : '尚未配置' }}
              · 也可用环境变量 AGG_PAY_API_KEY 覆盖
            </span>
          </el-form-item>
          <el-form-item label="签名方式">
            <el-select v-model="form.signType" style="width: 220px">
              <el-option label="MD5（易支付系默认）" value="MD5" />
              <el-option label="HMAC-SHA256" value="HMAC-SHA256" />
            </el-select>
          </el-form-item>
          <el-form-item label="支付类型 type">
            <el-input v-model="form.payType" placeholder="留空 = 由聚合收银台自选微信/支付宝" style="width: 320px" />
          </el-form-item>

          <el-divider content-position="left">接口路径</el-divider>
          <el-form-item label="下单路径">
            <el-input v-model="form.createPath" placeholder="/submit.php" style="width: 320px" />
            <el-select v-model="form.createMethod" style="width: 100px; margin-left: 8px">
              <el-option label="POST" value="POST" />
              <el-option label="GET" value="GET" />
            </el-select>
          </el-form-item>
          <el-form-item label="查单路径">
            <el-input v-model="form.queryPath" placeholder="/api.php?act=order" style="width: 420px" />
          </el-form-item>
          <el-form-item label="异步回调地址">
            <el-input v-model="form.notifyUrl" placeholder="留空 = 自动用 PUBLIC_DOMAIN 拼接" style="width: 420px" />
            <div class="inline-hint block">
              填到聚合平台后台的 notify_url。当前生效值：
              <code>{{ checkInfo.notifyUrl || '未生成（请先配置 PUBLIC_DOMAIN）' }}</code>
            </div>
          </el-form-item>
          <el-form-item label="支付回跳地址">
            <el-input v-model="form.returnUrl" placeholder="留空 = 自动用 PUBLIC_DOMAIN 拼接" style="width: 420px" />
          </el-form-item>

          <el-divider content-position="left">高级：协议字段映射</el-divider>
          <p class="advanced-tip">
            默认对齐「易支付系」聚合收银台。若你的平台字段名不同（例如用 <code>mch_id</code> 而不是
            <code>pid</code>、返回 <code>data.pay_url</code> 而不是 <code>payurl</code>），
            直接改下面 4 段 JSON 即可，无需改代码。
          </p>
          <el-form-item label="请求字段 fields">
            <el-input v-model="advanced.fields" type="textarea" :rows="5" spellcheck="false" />
          </el-form-item>
          <el-form-item label="响应字段 resp">
            <el-input v-model="advanced.resp" type="textarea" :rows="4" spellcheck="false" />
          </el-form-item>
          <el-form-item label="回调字段 notify">
            <el-input v-model="advanced.notify" type="textarea" :rows="5" spellcheck="false" />
          </el-form-item>
          <el-form-item label="查单字段 query">
            <el-input v-model="advanced.query" type="textarea" :rows="4" spellcheck="false" />
          </el-form-item>

          <div class="actions">
            <el-button type="primary" :loading="saving" @click="save">保存配置</el-button>
            <el-button :loading="checking" @click="runCheck">刷新支付状态</el-button>
            <el-button @click="resetProtocol">恢复默认协议</el-button>
            <span class="save-hint">保存后即时生效，无需重启服务</span>
          </div>
        </el-form>
      </div>

      <aside class="side">
        <el-card shadow="never" class="card">
          <template #header><b>模拟支付状态</b></template>
          <div v-if="!checked" class="muted">点「刷新支付状态」查看当前通道。</div>
          <template v-else>
            <div class="check-line">
              <span>状态</span>
              <el-tag :type="checkInfo.ready ? 'success' : 'danger'" size="small">
                {{ checkInfo.ready ? '可下单' : '未就绪' }}
              </el-tag>
            </div>
            <div class="check-line"><span>通道</span><b>{{ checkInfo.mode || '-' }}</b></div>
            <div class="check-line"><span>启用</span><b>{{ checkInfo.enabled ? '是' : '否' }}</b></div>
            <div class="check-line"><span>密钥来源</span><b>{{ checkInfo.secretSource || '-' }}</b></div>
            <div class="check-line"><span>回调时效</span><b>{{ checkInfo.ttlSeconds ? checkInfo.ttlSeconds + ' 秒' : '-' }}</b></div>
            <div class="check-url">
              <div class="check-url-label">说明</div>
              <code>{{ checkInfo.note || '-' }}</code>
            </div>
          </template>
        </el-card>

        <el-card shadow="never" class="card">
          <template #header><b>模拟支付流程</b></template>
          <div class="proto">
            <p><b>下单</b> POST /app/payment/order/create</p>
            <p>返回 actions.success / actions.fail 两条独立回调参数</p>
            <p><b>成功</b> POST /open/payment/notify/mock/success</p>
            <p><b>失败</b> POST /open/payment/notify/mock/fail</p>
            <p>回调验签 HMAC-SHA256 + 5 分钟时效 + nonce 防重放</p>
            <p>成功才发权益；失败订单标记「支付失败」且可重试</p>
            <p><b>不产生真实扣款</b>，不可用于真实收款</p>
          </div>
        </el-card>

        <el-card shadow="never" class="card">
          <template #header><b>验证清单</b></template>
          <ol class="todo">
            <li>用户端进入「会员与积分」，确认支付方式显示「模拟支付」</li>
            <li>选套餐下单 → 点「确认支付」→ 成功页权益到账</li>
            <li>再下一单 → 点「模拟支付失败」→ 失败页且不发权益</li>
            <li>失败页点「重新支付」可重试成功</li>
            <li>此通道仅用于演示 / 联调；真实收款需另行接入持牌渠道</li>
          </ol>
        </el-card>
      </aside>
    </div>
  </div>
</template>

<script lang="ts" setup>
defineOptions({ name: 'vidbirch-pay-config' });

import { onMounted, reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useCool } from '/@/cool';

const { service } = useCool();
const svc = () => (service.vidbirch.config as any);

const form = reactive<any>({
  enabled: false,
  label: '聚合支付',
  gateway: '',
  mchId: '',
  apiKey: '',
  signType: 'MD5',
  payType: '',
  createPath: '/submit.php',
  createMethod: 'POST',
  queryPath: '/api.php?act=order',
  notifyUrl: '',
  returnUrl: '',
});
const advanced = reactive({ fields: '{}', resp: '{}', notify: '{}', query: '{}' });
const apiKeySet = ref(false);
const saving = ref(false);
const checking = ref(false);
const checked = ref(false);
const checkInfo = ref<any>({});
let defaults: any = null;

const ADV_KEYS = ['fields', 'resp', 'notify', 'query'] as const;
const json = (v: any) => JSON.stringify(v ?? {}, null, 2);

function apply(data: any) {
  if (!data || typeof data !== 'object') return;
  Object.keys(form).forEach(k => {
    if (data[k] !== undefined) form[k] = data[k];
  });
  apiKeySet.value = !!data.apiKeySet;
  if (data.defaults) defaults = data.defaults;
  const src = data.defaults || {};
  ADV_KEYS.forEach(k => {
    advanced[k] = json(data[k] ?? src[k]);
  });
  if (data.notifyUrl === '' && data.envOverrides?.length) {
    // 环境变量覆盖时不覆盖表单，仅提示
  }
}

async function load() {
  try {
    const res: any = await svc().request({ url: '/payment', method: 'GET' });
    apply(res?.data ?? res);
  } catch (e: any) {
    ElMessage.error(e?.message || '读取聚合支付配置失败');
  }
}

function parseAdvanced(): any | null {
  const out: any = {};
  for (const k of ADV_KEYS) {
    try {
      const v = JSON.parse(advanced[k]);
      if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('必须是对象');
      out[k] = v;
    } catch (e: any) {
      ElMessage.error(`高级配置「${k}」不是合法 JSON：${e.message}`);
      return null;
    }
  }
  return out;
}

async function save() {
  const adv = parseAdvanced();
  if (!adv) return;
  if (form.enabled && !/^https?:\/\//i.test(form.gateway || '')) {
    ElMessage.warning('启用前请填写合法的网关地址（http(s):// 开头）');
    return;
  }
  try {
    await ElMessageBox.confirm(
      '当前支付通道为模拟支付（mock），下方聚合配置已停用，保存不会改变用户端支付行为。确定保存吗？',
      '保存聚合配置（已停用）',
      { type: 'warning', confirmButtonText: '确认保存', cancelButtonText: '再检查一下' }
    );
  } catch {
    return;
  }
  saving.value = true;
  try {
    await svc().request({
      url: '/payment',
      method: 'POST',
      data: { ...form, ...adv },
    });
    ElMessage.success('已保存（聚合配置已停用，不影响用户端模拟支付）');
    await load();
    await runCheck();
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

async function runCheck() {
  checking.value = true;
  try {
    const res: any = await svc().request({ url: '/payment/check', method: 'GET' });
    checkInfo.value = res?.data ?? res;
    checked.value = true;
  } catch (e: any) {
    ElMessage.error(e?.message || '获取支付状态失败');
  } finally {
    checking.value = false;
  }
}

async function resetProtocol() {
  try {
    await ElMessageBox.confirm(
      '把 4 段字段映射恢复为默认「易支付系」协议（需再点保存才会写入），确定继续？',
      '恢复默认协议',
      { type: 'warning', confirmButtonText: '恢复', cancelButtonText: '取消' }
    );
  } catch {
    return;
  }
  const src = defaults || {};
  ADV_KEYS.forEach(k => { advanced[k] = json(src[k]); });
  ElMessage.success('已填入默认协议，请点击「保存配置」');
}

onMounted(async () => {
  await load();
  await runCheck();
});
</script>

<style scoped>
.pay-config { padding: 4px 0 10px; }
.tip { margin-bottom: 14px; }
.layout { display: flex; gap: 16px; align-items: flex-start; }
.main { flex: 1; min-width: 0; }
.side { width: 330px; flex-shrink: 0; }
.form { max-width: 760px; }
.inline-hint { color: #909399; font-size: 12px; margin-left: 10px; }
.inline-hint.block { display: block; margin: 4px 0 0; line-height: 18px; }
code { background: #f4f5f7; padding: 1px 5px; border-radius: 4px; font-size: 11px; word-break: break-all; }
.advanced-tip { color: #606266; font-size: 12px; line-height: 20px; margin: 0 0 14px 150px; }
.actions { display: flex; align-items: center; gap: 10px; margin: 18px 0 0 150px; }
.save-hint { color: #909399; font-size: 12px; }
.card { margin-bottom: 14px; }
.muted { color: #909399; font-size: 12px; }
.check-line { display: flex; justify-content: space-between; align-items: center; font-size: 12px; padding: 5px 0; border-bottom: 1px dashed #ebeef5; }
.check-line span { color: #909399; }
.missing { margin-top: 10px; background: #fef0f0; border-radius: 6px; padding: 8px 10px; font-size: 12px; color: #f56c6c; }
.missing-title { font-weight: 700; margin-bottom: 4px; }
.missing-item { line-height: 18px; }
.check-url { margin-top: 10px; font-size: 11px; }
.check-url-label { color: #909399; margin-bottom: 4px; }
.check-url code { display: block; line-height: 1.6; }
.proto p { font-size: 11.5px; line-height: 18px; color: #606266; margin: 0 0 6px; word-break: break-all; }
.proto p b { color: #303133; }
.todo { margin: 0; padding-left: 18px; font-size: 11.5px; line-height: 20px; color: #606266; }
.todo li { margin-bottom: 6px; }
@media (max-width: 1100px) {
  .layout { flex-direction: column; }
  .side { width: 100%; }
  .advanced-tip, .actions { margin-left: 0; }
}
</style>
