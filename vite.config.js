import { defineConfig } from 'vite';
import glob from 'fast-glob';
import path from 'path';
import { fileURLToPath } from 'node:url';
import { createHtmlPlugin } from 'vite-plugin-html';
import { existsSync, readFileSync } from 'fs';
import { ViteImageOptimizer } from 'vite-plugin-image-optimizer';

export default defineConfig({
	root: 'src',
	base: './',
	resolve: {
		alias: {
			'@': fileURLToPath(new URL('./src', import.meta.url)),
		},
	},

	plugins: [
		htmlIncludePlugin(),

		createHtmlPlugin({
			minify: false,
		}),

		ViteImageOptimizer({
			svg: {
				plugins: [
					'removeDoctype',
					'removeXMLProcInst',
					'minifyStyles',
					'sortAttrs',
					'sortDefsChildren',
				],
			},
			png: { quality: 80 },
			jpeg: { quality: 80 },
			jpg: { quality: 80 },
			webp: { quality: 80 },
			avif: { quality: 80 },
		}),
	],

	build: {
		outDir: '../dist',
		emptyOutDir: true,
		rollupOptions: {
			input: Object.fromEntries(
				glob
					.sync(['./src/*.html'])
					.map(file => [
						path.basename(file, '.html'),
						fileURLToPath(new URL(file, import.meta.url))
					])
			)
		}
	}
});

function htmlIncludePlugin() {
	return {
		name: 'html-include',
		transformIndexHtml: {
			order: 'pre',
			handler(html) {
				const xmlIncludeRegex = /<include\s+src=["']([^"']+)["']([^>]*?)\s*\/>/g

				html = html.replace(xmlIncludeRegex, (match, componentPath, attributes) => {
					try {
						let normalizedPath = componentPath.replace(/^partials\//, '').replace(/\.html$/, '')
						const componentFullPath = path.resolve(import.meta.dirname, `src/partials/${normalizedPath}.html`)

						if (!existsSync(componentFullPath)) {
							console.warn(`Component not found: ${componentPath}`)
							return ''
						}

						let componentContent = readFileSync(componentFullPath, 'utf-8')

						if (attributes.trim()) {
							const attrRegex = /(\w+)=["']([^"']+)["']/g
							let attrMatch
							while ((attrMatch = attrRegex.exec(attributes)) !== null) {
								const key = attrMatch[1]
								const value = attrMatch[2]
								const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g')
								componentContent = componentContent.replace(regex, value)
							}
						}

						return componentContent
					} catch (error) {
						console.warn(`Error including component ${componentPath}:`, error.message)
						return ''
					}
				})

				return html
			},
		},
	}
}
