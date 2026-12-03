#!/usr/bin/env node

import { readFile, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { parseCsv } from '../src/lib/csv.js';

export function csvToGeoJson(csv, { name = 'CSV import' } = {}) {
	const records = parseCsv(csv);
	const features = records.flatMap((record, index) => {
		const longitude = Number(record['geometry.longitude']);
		const latitude = Number(record['geometry.latitude']);
		if (
			record['geometry.longitude'] === '' ||
			record['geometry.latitude'] === '' ||
			!Number.isFinite(longitude) ||
			!Number.isFinite(latitude) ||
			longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90
		) {
			console.warn(`Skipping CSV row ${index + 2}: missing or invalid coordinates.`);
			return [];
		}

		const properties = {};
		for (const [header, value] of Object.entries(record)) {
			if (header.startsWith('properties.')) {
				properties[header.slice('properties.'.length)] = value;
			}
		}

		return [{
			type: 'Feature',
			properties,
			geometry: { type: record['geometry.type'] || 'Point', coordinates: [longitude, latitude] }
		}];
	});

	return { type: 'FeatureCollection', name, features };
}

async function main() {
	const [, , inputArg, outputArg] = process.argv;
	if (!inputArg) {
		console.error('Usage: npm run csv-to-geojson -- <input.csv> [output.geojson]');
		process.exitCode = 1;
		return;
	}
	const input = resolve(inputArg);
	const output = resolve(outputArg ?? input.replace(/\.csv$/i, '.geojson'));
	const geojson = csvToGeoJson(await readFile(input, 'utf8'), { name: basename(output, '.geojson') });
	await writeFile(output, `${JSON.stringify(geojson, null, 2)}\n`);
	console.log(`Wrote ${geojson.features.length} features to ${output}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
	main().catch((error) => {
		console.error(error.message);
		process.exitCode = 1;
	});
}
