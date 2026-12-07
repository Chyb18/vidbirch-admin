const proxy = {
	// 与用户端、GitHub 上的 config.json 保持一致（NATAPP 公网隧道 → 本机 8001）
	'/dev/': {
		target: 'http://b6e6bd2d.natappfree.cc',
		changeOrigin: true,
		rewrite: (path: string) => path.replace(/^\/dev/, '')
	},

	'/prod/': {
		target: 'http://b6e6bd2d.natappfree.cc',
		changeOrigin: true,
		rewrite: (path: string) => path.replace(/^\/prod/, '')
	}
};

const value = 'dev';
const host = proxy[`/${value}/`]?.target;

export { proxy, host, value };
