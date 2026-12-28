import fg from 'fast-glob'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const INPUT = 'src/img'
const OUTPUT = 'src/img/webp'

const source_images = await fg(`${INPUT}/**/*.{jpg,jpeg,png}`, {
	ignore: [`${OUTPUT}/**`],
	caseSensitiveMatch: false
})

if (!source_images.length) {
	console.log('No images found to convert')
	process.exit(0)
}

const targets = new Map<string, { source: string, output: string }>()

for (const file of source_images) {
	const { dir, name } = path.parse(path.relative(INPUT, file))
	const output_path = path.join(OUTPUT, dir, `${name}.webp`)
	const key = output_path.toLowerCase()

	const conflict = targets.get(key)
	if (conflict) {
		throw new Error(`Name collision: ${conflict.source} and ${file} -> ${output_path}`)
	}

	targets.set(key, { source: file, output: output_path })
}

const jobs = [...targets.values()]

const results = await Promise.allSettled(
	jobs.map(async ({ source, output }) => {
		fs.mkdirSync(path.dirname(output), { recursive: true })
		await sharp(source).rotate().webp({ quality: 80 }).toFile(output)
		console.log(`Converted: ${source}`)
	})
)

const failed = results.flatMap((result, i) =>
	result.status === 'rejected'
		? [{ source: jobs[i].source, reason: String(result.reason) }]
		: []
)

console.log(`Done: ${jobs.length - failed.length}/${jobs.length}`)
if (failed.length) console.table(failed)
