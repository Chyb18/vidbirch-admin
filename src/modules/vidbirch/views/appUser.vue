<template>
  <CrudPage
    :key="refreshKey"
    :service="service.user.info"
    :columns="columns"
    :show-add="false"
    :show-upsert="false"
    :show-multi-delete="true"
    search-placeholder="搜索昵称或登录标识"
  >
    <template #header>
      <el-alert
        type="info"
        :closable="false"
        show-icon
        class="tip"
        title="App 用户 = 用户端「我的账户」里的同一个用户"
        description="本页读的是 user_info（用户端显示的 ID、昵称、登录标识）。「用户账户」vidbirch_user_account 只是它按 userId 一对一关联的积分 / 会员子表，不是另一批用户。这里已把两张表合并展示与编辑：积分、会员等级、会员到期都可在「编辑」里改，保存与删除都需要二次确认；昵称等用户资料保持只读。原「用户账户」菜单已收起，无需再去那边操作。"
      />
    </template>
  </CrudPage>

  <el-dialog
    v-model="editVisible"
    title="编辑用户账户（积分 / 会员）"
    width="500px"
    append-to-body
  >
    <el-form label-width="110px">
      <el-form-item label="用户 ID">{{ editRow?.id }}</el-form-item>
      <el-form-item label="昵称（只读）">{{ editRow?.nickName || '—' }}</el-form-item>
      <el-form-item label="积分余额">
        <el-input-number v-model="form.credit" :min="0" :max="9999999" :step="10" />
        <span class="hint">原值：{{ editRow?.credit ?? 0 }}</span>
      </el-form-item>
      <el-form-item label="会员等级">
        <el-select v-model="form.vipLevel" style="width: 220px">
          <el-option label="普通用户" :value="0" />
          <el-option label="会员" :value="1" />
        </el-select>
        <span class="hint">原值：{{ editRow?.vipLevel > 0 ? '会员' : '普通用户' }}</span>
      </el-form-item>
      <el-form-item label="会员到期">
        <el-date-picker
          v-model="form.vipExpireTime"
          type="datetime"
          value-format="YYYY-MM-DD HH:mm:ss"
          placeholder="留空表示永不过期"
          clearable
          style="width: 240px"
        />
        <div class="hint">留空 = 永不过期；已过期则用户端不再判定为会员。</div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="editVisible = false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="saveEdit">保存（二次确认）</el-button>
    </template>
  </el-dialog>
</template>

<script lang="ts" setup>
defineOptions({ name: 'vidbirch-app-user' });

import { h, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useCool } from '/@/cool';
import CrudPage from '../components/CrudPage.vue';

const { service } = useCool();

const genderDict = [
  { label: '未知', value: 0 },
  { label: '男', value: 1, type: 'success' },
  { label: '女', value: 2, type: 'danger' },
];
const statusDict = [
  { label: '禁用', value: 0, type: 'danger' },
  { label: '正常', value: 1, type: 'success' },
  { label: '已注销', value: 2, type: 'warning' },
];
const loginTypeDict = [
  { label: '小程序', value: 0 },
  { label: '公众号', value: 1 },
  { label: 'H5', value: 2 },
];
const vipDict = [
  { label: '普通用户', value: false },
  { label: '✦ 会员', value: true, type: 'success' },
];
const vipLevelDict = [
  { label: '普通用户', value: 0 },
  { label: '会员', value: 1, type: 'success' },
];

const refreshKey = ref(0);
const editVisible = ref(false);
const editRow = ref<any>(null);
const saving = ref(false);
const form = ref<any>({ credit: 0, vipLevel: 0, vipExpireTime: '' });

function fmtTime(v: any): string {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function openEdit(row: any) {
  editRow.value = row;
  form.value = {
    credit: Number(row.credit || 0),
    vipLevel: Number(row.vipLevel || 0),
    vipExpireTime: fmtTime(row.vipExpireTime),
  };
  editVisible.value = true;
}

async function saveEdit() {
  const row = editRow.value;
  if (!row) return;
  if (!row.accountId) {
    ElMessage.error('该用户还没有积分账户，请先在用户端登录一次');
    return;
  }
  const nextExpire = form.value.vipExpireTime || null;
  const lines = [
    `用户：${row.nickName || '—'}（ID ${row.id}）`,
    `积分余额：${row.credit ?? 0} → ${form.value.credit}`,
    `会员等级：${row.vipLevel > 0 ? '会员' : '普通用户'} → ${form.value.vipLevel > 0 ? '会员' : '普通用户'}`,
    `会员到期：${fmtTime(row.vipExpireTime) || '永不过期'} → ${nextExpire || '永不过期'}`,
  ];
  try {
    await ElMessageBox.confirm(
      h('div', null, [
        h('p', { style: 'margin:0 0 8px;font-weight:600' }, '请确认以下账户变更：'),
        ...lines.map((t) => h('p', { style: 'margin:3px 0' }, t)),
        h('p', { style: 'margin:10px 0 0;color:#E6A23C' }, '修改会立即影响用户端的会员判断与可用积分。'),
      ]),
      '二次确认 · 修改用户账户',
      { type: 'warning', confirmButtonText: '确认修改', cancelButtonText: '取消' }
    );
  } catch {
    return;
  }

  saving.value = true;
  try {
    await service.vidbirch.user_account.update({
      id: row.accountId,
      credit: Number(form.value.credit),
      vipLevel: Number(form.value.vipLevel),
      vipExpireTime: nextExpire,
    });
    ElMessage.success('账户已更新');
    editVisible.value = false;
    refreshKey.value++;
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

async function removeUser(row: any) {
  try {
    await ElMessageBox.confirm(
      `确定删除用户「${row.nickName || row.id}」（ID ${row.id}）吗？该操作不可恢复，其积分账户与创作记录仍会保留在数据库中。`,
      '二次确认 · 删除用户',
      { type: 'error', confirmButtonText: '确认删除', cancelButtonText: '取消' }
    );
  } catch {
    return;
  }
  try {
    await service.user.info.delete({ ids: [row.id] });
    ElMessage.success('用户已删除');
    refreshKey.value++;
  } catch (e: any) {
    ElMessage.error(e?.message || '删除失败');
  }
}

const columns = [
  { type: 'selection' },
  { label: '用户ID', prop: 'id', width: 100 },
  { label: '头像', prop: 'avatarUrl', width: 90, formatter: (row: any) => (row.avatarUrl ? '已上传' : '—') },
  { label: '昵称（只读）', prop: 'nickName', minWidth: 150 },
  { label: '登录标识', prop: 'phone', minWidth: 200 },
  { label: '积分', prop: 'credit', width: 100 },
  { label: '会员等级', prop: 'vipLevel', dict: vipLevelDict, width: 110 },
  {
    label: '会员到期',
    prop: 'vipExpireTime',
    minWidth: 170,
    formatter: (row: any) => fmtTime(row.vipExpireTime) || '永不过期',
  },
  { label: '会员状态', prop: 'vip', dict: vipDict, width: 110 },
  { label: '性别', prop: 'gender', dict: genderDict, width: 90 },
  { label: '状态', prop: 'status', dict: statusDict, width: 100 },
  { label: '登录方式', prop: 'loginType', dict: loginTypeDict, width: 100 },
  { label: '账户ID', prop: 'accountId', width: 100 },
  { label: '注册时间', prop: 'createTime', minWidth: 170 },
  {
    type: 'op',
    width: 160,
    buttons: [
      { label: '编辑', type: 'primary', onClick: ({ scope }: any) => openEdit(scope.row) },
      { label: '删除', type: 'danger', onClick: ({ scope }: any) => removeUser(scope.row) },
    ],
  },
];
</script>

<style scoped>
.tip {
  margin-bottom: 10px;
}
.hint {
  color: #909399;
  font-size: 12px;
  line-height: 1.5;
  margin-left: 10px;
}
.el-form-item .hint {
  display: block;
  margin-left: 0;
}
</style>
