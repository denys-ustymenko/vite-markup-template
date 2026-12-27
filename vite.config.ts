import fg from 'fast-glob'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import { createHtmlPlugin } from 'vite-plugin-html'
import { ViteImageOptimizer } from 'vite-plugin-image-optimizer'

export default defineConfig({
	root: 'src',
	base: './',
	publicDir: '../public',
	resolve: {
		alias: {
			'@': fileURLToPath(new URL('./src', import.meta.url))
		}
	},

	plugins: [
		htmlIncludePlugin(),

		createHtmlPlugin({
			minify: false
		}),

		ViteImageOptimizer({
			svg: {
				plugins: [
					'removeDoctype',
					'removeXMLProcInst',
					'minifyStyles',
					'sortAttrs',
					'sortDefsChildren'
				]
			},
			png: { quality: 80 },
			jpeg: { quality: 80 },
			jpg: { quality: 80 },
			webp: { quality: 80 },
			avif: { quality: 80 }
		})
	],

	build: {
		outDir: '../dist',
		emptyOutDir: true,
		rolldownOptions: {
			input: Object.fromEntries(
				fg
					.sync(['./src/*.html'])
					.map(file => [
						path.basename(file, '.html'),
						fileURLToPath(new URL(file, import.meta.url))
					])
			)
		}
	}
})

function htmlIncludePlugin(): Plugin {
	return {
		name: 'html-include',
		transformIndexHtml: {
			order: 'pre',
			handler(html: string): string {
				const xmlIncludeRegex = /<include\s+src=["']([^"']+)["']([^>]*?)\s*\/>/g

				html = html.replace(
					xmlIncludeRegex,
					(_match: string, componentPath: string, attributes: string) => {
						try {
							const normalizedPath = componentPath
								.replace(/^partials\//, '')
								.replace(/\.html$/, '')
							const componentFullPath = path.resolve(
								import.meta.dirname,
								`src/partials/${normalizedPath}.html`
							)

							if (!existsSync(componentFullPath)) {
								console.warn(`Component not found: ${componentPath}`)
								return ''
							}

							let componentContent = readFileSync(componentFullPath, 'utf-8')

							if (attributes.trim()) {
								const attrRegex = /(\w+)=["']([^"']+)["']/g
								let attrMatch: RegExpExecArray | null
								while ((attrMatch = attrRegex.exec(attributes)) !== null) {
									const key = attrMatch[1]
									const value = attrMatch[2]
									const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g')
									componentContent = componentContent.replace(regex, value)
								}
							}

							return componentContent
						} catch (error) {
							const message =
								      error instanceof Error ? error.message : String(error)
							console.warn(
								`Error including component ${componentPath}:`,
								message
							)
							return ''
						}
					}
				)

				return html
			}
		}
	}
}
