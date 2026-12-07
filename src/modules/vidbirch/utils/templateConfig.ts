/**
 * 后台「模板配置」的可视化字段 ↔ params JSON 双向转换。
 *
 * 设计约定：模板的全部能力都收敛在 vidbirch_template.params（不加数据库列）。
 * 后台表单里带 `_` 前缀的是可视化临时字段，仅用于运营逐项编辑，
 * 提交前由 mergeFormToParams 合并进 params 并删除，不会发给后端。
 *
 * 其中 prompt（提示词工程）是独立实体列：仅后台维护、服务端强制使用，
 * 用户端任何页面都不展示，保证同一模板生成效果一致。
 */

export const SECTIONS = [
  { label: '百变造型', value: 'style' },
  { label: '最新上线', value: 'latest' },
  { label: '触碰心弦', value: 'touch' },
  { label: '随性舞动', value: 'dance' },
  { label: '唯美人像', value: 'portrait' },
];

/** 与用户端 VIDEO_MODES / IMAGE_MODES 一一对应 */
export const MODES = [
  { label: '文字转视频 t2v', value: 't2v' },
  { label: '图片转视频 i2v', value: 'i2v' },
  { label: '视频参考 vref', value: 'vref' },
  { label: '首尾帧视频 kf2v', value: 'kf2v' },
  { label: '多图参考 mref', value: 'mref' },
  { label: '文生图 t2i', value: 't2i' },
  { label: 'AI 图片编辑 i2i', value: 'i2i' },
];

export const MODEL_CODES = [
  'video-t2v', 'video-i2v', 'video-vref', 'video-kf2v', 'video-mref',
  'image-t2i', 'image-i2i',
].map((v) => ({ label: v, value: v }));

export const RATIOS = ['9:16', '16:9', '1:1', '3:4', '4:3'].map((v) => ({ label: v, value: v }));
export const RESOLUTIONS = ['720p', '1080p', '480p'].map((v) => ({ label: v, value: v }));

/** params 可能是对象、JSON 字符串或空值，统一解析成对象 */
export function parseParams(v: any): any {
  if (!v) return {};
  if (typeof v === 'object') return { ...v };
  try {
    const p = JSON.parse(v);
    return p && typeof p === 'object' ? { ...p } : {};
  } catch {
    return {};
  }
}

function setOrDelete(p: any, key: string, val: any) {
  if (val === undefined || val === null || val === '') delete p[key];
  else p[key] = val;
}

/** 列表用：判断该模板是否配置了封面视频 */
export function hasCoverVideo(row: any): boolean {
  const p = parseParams(row?.params);
  return !!p.videoUrl;
}

/**
 * 表单打开（新增/编辑）时，把 params 拆成可视化字段。
 * 注意：params 本身转成格式化 JSON 字符串，供「高级原始参数」textarea 展示，
 * 提交时 mergeFormToParams 会还原成对象。
 */
export function fillFormFromParams(data: any): any {
  const p = parseParams(data.params);

  // 展示素材
  data._coverVideo = p.videoUrl || '';
  data._covers = Array.isArray(p.covers) ? p.covers : [];
  data._section = p.section || 'style';
  data._exampleTitle = p.exampleTitle || '示例';
  data._notice = p.notice || '';
  data._disclaimer = p.disclaimer || '';

  // 生成配置（仅后台）
  data._mode = p.mode || 'i2v';
  data._modelCode = p.modelCode || 'video-i2v';
  data._costCredit = p.costCredit ?? 90;
  data._duration = p.duration ?? 6;
  data._ratio = p.ratio || '9:16';
  data._resolution = p.resolution || '720p';
  data._slots = JSON.stringify(p.slots || [], null, 2);

  data.params = JSON.stringify(p, null, 2);
  return data;
}

/**
 * 提交前：把可视化字段合并回 params 对象，并清除所有 `_` 临时字段。
 * 未知/自定义的 params 键会原样保留，方便后续扩展。
 */
export function mergeFormToParams(data: any): any {
  const p = parseParams(data.params);

  // 封面视频：上传后写入 params.videoUrl，用户端 MotionCover 会静音循环播放
  setOrDelete(p, 'videoUrl', data._coverVideo);
  if (Array.isArray(data._covers) && data._covers.length) {
    p.covers = data._covers.filter(Boolean);
  } else {
    delete p.covers;
  }

  setOrDelete(p, 'section', data._section);
  setOrDelete(p, 'exampleTitle', data._exampleTitle);
  setOrDelete(p, 'notice', data._notice);
  setOrDelete(p, 'disclaimer', data._disclaimer);

  setOrDelete(p, 'mode', data._mode);
  setOrDelete(p, 'modelCode', data._modelCode);
  setOrDelete(p, 'costCredit', data._costCredit);
  setOrDelete(p, 'duration', data._duration);
  setOrDelete(p, 'ratio', data._ratio);
  setOrDelete(p, 'resolution', data._resolution);

  if (data._slots !== undefined && data._slots !== '') {
    try {
      const s = JSON.parse(data._slots);
      if (Array.isArray(s)) p.slots = s;
    } catch {
      // 槽位 JSON 非法时保留原值，不阻断保存
    }
  }

  data.params = p;
  Object.keys(data).forEach((k) => {
    if (k.startsWith('_')) delete data[k];
  });
  return data;
}
