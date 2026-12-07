import { type ModuleConfig } from '/@/cool';

/**
 * 开发调试面板（Eps / 代理 / 字典 / 文档）属于框架开发期工具，
 * 在 VidBirch 运营后台中不再挂载，避免页面出现框架模块名与调试入口。
 */
export default (): ModuleConfig => {
	return {};
};
