// Reads the Google Sheet that a Google Form writes its responses to, and turns
// each response row into a map point. New form submissions appear on the map
// the next time the sheet is polled. See "Google Form responses" in README.md.
import { writable } from 'svelte/store';
import { parseCsv } from './csv.js';

const sheetUrl = (process.env.GOOGLE_SHEET_URL ?? '').trim();
/** Public link to the Google Form, used for "Add a place" buttons. */
export const googleFormUrl = (process.env.GOOGLE_FORM_URL ?? '').trim();
export const googleSheetConfigured = Boolean(sheetUrl);
/** GeoJSON features built from form responses. */
export const formPlaces = writable([]);

const REFRESH_MS = 30_000;
const LAKE_STREET = [-93.25, 44.948];
// Twin Cities metro area, used to keep address lookups near Lake Street.
const SEARCH_BBOX = [-93.6, 44.75, -92.9, 45.15];

// Columns that may hold respondent details. They are never read into the map.
const PRIVATE_COLUMN = /timestamp|e-?mail|phone|your name|submitter|respondent/i;

// Form questions are matched to map fields by their column header, so the form
// can word its questions naturally ("Name of the place", "Street address", …).
// Fields are claimed in this order, so "Artist name" becomes Artist, not Name.
const COLUMN_PATTERNS = [
	['latitude', [/^(geometry\.)?lat(itude)?$/i, /latitude/i]],
	['longitude', [/^(geometry\.)?(lon|lng|long|longitude)$/i, /longitude/i]],
	['Year', [/^(properties\.)?year$/i, /year/i, /\bwhen\b|date/i]],
	['Artist', [/^(properties\.)?artist$/i, /artist|creator|who (made|created)/i]],
	['Image', [/^(properties\.)?image$/i, /image|photo|picture/i]],
	['Type', [/^(properties\.)?type$/i, /type|category|kind of/i]],
	['Address', [/^(properties\.)?address$/i, /address/i, /location|where/i]],
	['description', [/^(properties\.)?description$/i, /describ/i, /about|story|significan|tell us|detail|note/i]],
	['Name', [/^(properties\.)?name$/i, /^(title|place|name of)/i, /name|title/i]]
];

/** Accepts a regular sheet link, a "Publish to web" link, or any CSV URL. */
export function toCsvUrl(url) {
	if (/\/spreadsheets\/d\/e\//.test(url)) {
		// "File → Share → Publish to web" link; make sure it returns CSV.
		const published = new URL(url.replace('/pubhtml', '/pub'));
		published.searchParams.set('output', 'csv');
		return published.toString();
	}
	const id = url.match(/\/spreadsheets\/d\/([\w-]+)/)?.[1];
	if (!id) return url;
	// Regular sheet link (shared as "Anyone with the link can view").
	const gid = url.match(/[#&?]gid=(\d+)/)?.[1];
	return `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv${gid ? `&gid=${gid}` : ''}`;
}

function mapColumns(headers) {
	const available = headers.filter((header) => header && !PRIVATE_COLUMN.test(header));
	const columns = {};
	for (const [field, patterns] of COLUMN_PATTERNS) {
		for (const pattern of patterns) {
			const header = available.find((candidate) => pattern.test(candidate));
			if (header) {
				columns[field] = header;
				available.splice(available.indexOf(header), 1);
				break;
			}
		}
	}
	return columns;
}

const geocodeCache = new Map();
const GEOCODE_STORAGE_KEY = 'liberating-spaces:geocode';
try {
	const stored = JSON.parse(localStorage.getItem(GEOCODE_STORAGE_KEY) ?? '{}');
	for (const [address, coordinates] of Object.entries(stored)) geocodeCache.set(address, coordinates);
} catch {
	// Storage can be unavailable (private windows, SSR); lookups still work without it.
}

async function geocode(address) {
	const key = address.toLowerCase();
	if (geocodeCache.has(key)) return geocodeCache.get(key);
	const token = process.env.MAPBOX_API_KEY;
	if (!token) return null;
	const params = new URLSearchParams({
		q: address,
		proximity: LAKE_STREET.join(','),
		bbox: SEARCH_BBOX.join(','),
		country: 'us',
		limit: '1',
		access_token: token
	});
	const response = await fetch(`https://api.mapbox.com/search/geocode/v6/forward?${params}`);
	if (!response.ok) return null;
	const result = await response.json();
	const coordinates = result.features?.[0]?.geometry?.coordinates ?? null;
	// Remember misses for this visit too, so a bad address isn't retried every poll.
	geocodeCache.set(key, coordinates);
	if (coordinates) {
		try {
			const stored = JSON.parse(localStorage.getItem(GEOCODE_STORAGE_KEY) ?? '{}');
			stored[key] = coordinates;
			localStorage.setItem(GEOCODE_STORAGE_KEY, JSON.stringify(stored));
		} catch {
			// Ignore storage failures; the in-memory cache still applies.
		}
	}
	return coordinates;
}

async function toFeature(record, columns, rowNumber) {
	const value = (field) => (columns[field] ? record[columns[field]] : '') ?? '';
	const Name = value('Name') || value('Address');
	const Address = value('Address');
	if (!Name) return null;

	const longitude = Number(value('longitude'));
	const latitude = Number(value('latitude'));
	const hasCoordinates =
		value('longitude') !== '' &&
		value('latitude') !== '' &&
		Number.isFinite(longitude) &&
		Number.isFinite(latitude) &&
		Math.abs(longitude) <= 180 &&
		Math.abs(latitude) <= 90;
	const coordinates = hasCoordinates
		? [longitude, latitude]
		: Address
			? await geocode(Address).catch(() => null)
			: null;
	if (!coordinates) {
		console.warn(`Google Form response row ${rowNumber} ("${Name}") has no usable coordinates or address; skipping.`);
		return null;
	}

	return {
		type: 'Feature',
		geometry: { type: 'Point', coordinates },
		properties: {
			Name,
			Type: value('Type'),
			Address,
			description: value('description'),
			Artist: value('Artist'),
			// Keep only a four-digit year so the map's year slider can filter it.
			Year: value('Year').match(/\b(1[89]|20)\d{2}\b/)?.[0] ?? '',
			Image: value('Image'),
			_id: `form-${rowNumber}`,
			_source: 'google-form'
		}
	};
}

export async function loadFormPlaces() {
	const url = new URL(toCsvUrl(sheetUrl), location.href);
	// Avoid a cached copy so new submissions show up promptly.
	url.searchParams.set('_', String(Date.now()));
	const response = await fetch(url);
	if (!response.ok) throw new Error(`Google Sheet request failed (${response.status}).`);
	const text = await response.text();
	if (/^\s*</.test(text)) {
		throw new Error('The Google Sheet returned a web page instead of CSV. Check that it is shared or published.');
	}
	const records = parseCsv(text);
	const columns = mapColumns(Object.keys(records[0] ?? {}));
	const features = await Promise.all(records.map((record, index) => toFeature(record, columns, index + 2)));
	return features.filter(Boolean);
}

/** Polls the sheet and keeps `formPlaces` current. Returns a stop function. */
export function watchFormPlaces(onError = console.error) {
	if (!googleSheetConfigured) return () => {};
	let stopped = false;
	let timer;
	let loading = false;
	let signature = '';

	async function refresh() {
		if (stopped || loading) return;
		clearTimeout(timer);
		loading = true;
		try {
			const places = await loadFormPlaces();
			const next = JSON.stringify(places);
			// Only publish real changes; every update re-fits the map to the points.
			if (!stopped && next !== signature) {
				signature = next;
				formPlaces.set(places);
			}
		} catch (error) {
			onError(error);
		} finally {
			loading = false;
			if (!stopped) timer = setTimeout(refresh, REFRESH_MS);
		}
	}
	// Someone who just submitted the form in another tab sees their point on return.
	const onVisible = () => {
		if (document.visibilityState === 'visible') void refresh();
	};

	void refresh();
	document.addEventListener('visibilitychange', onVisible);
	return () => {
		stopped = true;
		clearTimeout(timer);
		document.removeEventListener('visibilitychange', onVisible);
	};
}
