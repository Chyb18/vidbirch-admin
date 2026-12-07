import { proxy } from './proxy';

export default {
	// 根地址
	host: proxy['/prod/'].target,

	// 请求地址：部署到 GitHub Pages 等纯静态环境时，用 VITE_API_BASE 指向后端公网地址
	get baseUrl() {
		const envBase = import.meta.env.VITE_API_BASE;

		if (envBase) {
			return envBase.replace(/\/$/, '');
		}

		const mode = import.meta.env.MODE;

		if (mode == 'static') {
			return location.origin;
		} else {
			return '/api';
		}
	}
};
