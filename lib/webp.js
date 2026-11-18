import sharp from 'sharp';
import fg from 'fast-glob';
import path from 'path';
import fs from 'fs';

const inputDir = 'src/img'
const outputDir = 'src/img/webp'

if (!fs.existsSync(outputDir)) {
	fs.mkdirSync(outputDir, { recursive: true })
}

async function convertToWebp() {
	const images = await fg(`${inputDir}/**/*.{jpg,jpeg,png}`, {
		ignore: [`${outputDir}/**`],
	})

	if (!images.length) {
		console.log('No images found to convert')
		return
	}

	console.log(`Found ${images.length} images to convert`)

	for (const file of images) {
		const relativePath = path.relative(inputDir, file)
		const parsedPath = path.parse(relativePath)
		const outputPath = path.join(outputDir, parsedPath.dir, `${parsedPath.name}.webp`)

		fs.mkdirSync(path.dirname(outputPath), { recursive: true })

		await sharp(file)
			.webp({ quality: 80 })
			.toFile(outputPath)
			.then(() => console.log(`Converted: ${path.relative(outputDir, outputPath)}`))
			.catch(err => console.error(`Error processing ${file}:`, err))
	}

	console.log('Conversion finished')
}

convertToWebp()
