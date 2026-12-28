import fg from 'fast-glob'
import fs from 'node:fs'
import path from 'node:path'
import ttf2woff2 from 'ttf2woff2'

const INPUT = 'src/fonts'
const OUTPUT = 'src/css/_fonts.css'

const WEIGHTS: Record<string, number> = {
	thin: 100,
	extralight: 200,
	light: 300,
	regular: 400,
	medium: 500,
	semibold: 600,
	bold: 700,
	extrabold: 800,
	black: 900
}

const SUFFIX = new RegExp(`[-_](${Object.keys(WEIGHTS).join('|')})?[-_]?(italic)?$`, 'i')
const VARIABLE = /(?:[-_](italic))?(?:[-_]VariableFont_[\w,]*wght|\[[\w,]*wght])$/i

const toFontFace = (file_name: string, woff2_path: string): string => {
	const variable = file_name.match(VARIABLE)
	const match = variable ?? file_name.match(SUFFIX)
	const family = match ? file_name.slice(0, match.index) : file_name
	const weight = variable ? '100 900' : WEIGHTS[match?.[1]?.toLowerCase() ?? 'regular']
	const style = (variable ? variable[1] : match?.[2]) ? 'italic' : 'normal'
	const url = path.relative(path.dirname(OUTPUT), woff2_path).replaceAll(path.sep, '/')

	return `@font-face {
  font-family: '${family}';
  src: url('${url}') format('woff2');
  font-weight: ${weight};
  font-style: ${style};
  font-display: swap;
}`
}

const source_fonts = (await fg(`${INPUT}/**/*.ttf`, { caseSensitiveMatch: false })).sort()

if (!source_fonts.length) {
	console.log('No .ttf fonts found to convert')
	process.exit(0)
}

const results = await Promise.allSettled(
	source_fonts.map(async (source) => {
		const { dir, name } = path.parse(source)
		const output = path.join(dir, `${name}.woff2`)

		if (!fs.existsSync(output)) {
			fs.writeFileSync(output, ttf2woff2(fs.readFileSync(source)))
			console.log(`Converted: ${name}`)
		}

		return toFontFace(name, output)
	})
)

const rules = results.flatMap((result) =>
	result.status === 'fulfilled' ? [result.value] : []
)

const failed = results.flatMap((result, i) =>
	result.status === 'rejected'
		? [{ source: source_fonts[i], reason: String(result.reason) }]
		: []
)

fs.mkdirSync(path.dirname(OUTPUT), { recursive: true })
fs.writeFileSync(OUTPUT, `${rules.join('\n\n')}\n`)

console.log(`Done: ${rules.length}/${source_fonts.length}`)
if (failed.length) console.table(failed)
