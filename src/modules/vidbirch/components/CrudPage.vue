<template>
  <cl-crud ref="Crud">
    <slot name="header" />
    <cl-row>
      <cl-refresh-btn />
      <cl-add-btn v-if="canAdd" />
      <slot name="toolbar" />
      <cl-multi-delete-btn v-if="canMultiDelete" />
      <cl-flex1 />
      <cl-search-key :placeholder="searchPlaceholder" />
    </cl-row>

    <cl-row>
      <cl-table ref="Table" />
    </cl-row>

    <cl-row>
      <cl-flex1 />
      <cl-pagination />
    </cl-row>

    <cl-upsert ref="Upsert" v-if="canUpsert" />
  </cl-crud>
</template>

<script lang="ts" setup>
import { computed, type PropType } from 'vue';
import { useCrud, useTable, useUpsert } from '@cool-vue/crud';

/**
 * 注意：三个开关必须用「运行时 props + default: undefined」声明。
 * 若用 `<script setup>` 的类型式 Boolean props，Vue 会把「未传」隐式转成 false，
 * 于是 canAdd/canUpsert 全为 false —— cl-upsert 不挂载，表格「编辑」按钮发出的
 * crud.proxy 事件没有任何组件接收，表现为「点击编辑没反应」。
 */
const props = defineProps({
  service: { type: Object as PropType<any>, required: true },
  columns: { type: Array as PropType<any[]>, required: true },
  items: { type: Array as PropType<any[]>, default: () => [] },
  searchPlaceholder: { type: String, default: '' },
  readonly: { type: Boolean, default: undefined },
  showAdd: { type: Boolean, default: undefined },
  showMultiDelete: { type: Boolean, default: undefined },
  showUpsert: { type: Boolean, default: undefined },
  onOpened: { type: Function as PropType<(data: any) => void>, default: undefined },
  transform: { type: Function as PropType<(data: any) => any>, default: undefined },
});

const canAdd = computed(() => props.showAdd ?? !props.readonly);
const canMultiDelete = computed(() => props.showMultiDelete ?? !props.readonly);
const canUpsert = computed(() => props.showUpsert ?? !props.readonly);

const Crud = useCrud({ service: props.service }, (app) => app.refresh({ size: 10 }));

const Table = useTable({
  columns: props.columns,
});

const Upsert = useUpsert({
  items: props.items || [],
  onOpened: (data: any) => {
    props.onOpened?.(data);
  },
  // 传了 transform 就接管提交；否则交给框架走默认 next(data)
  onSubmit: props.transform
    ? (data: any, { next }: any) => next(props.transform!(data))
    : undefined,
});
</script>
