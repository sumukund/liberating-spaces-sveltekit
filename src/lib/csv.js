// Small RFC 4180 CSV parser shared by the browser (Google Sheet responses) and
// scripts/csv-to-geojson.js. Returns one object per row, keyed by trimmed header.
export function parseCsv(text) {
	const rows = [];
	let row = [];
	let field = '';
	let quoted = false;

	for (let i = 0; i < text.length; i += 1) {
		const char = text[i];
		if (quoted) {
			if (char === '"' && text[i + 1] === '"') {
				field += '"';
				i += 1;
			} else if (char === '"') {
				quoted = false;
			} else {
				field += char;
			}
		} else if (char === '"' && field.length === 0) {
			quoted = true;
		} else if (char === ',') {
			row.push(field);
			field = '';
		} else if (char === '\n' || char === '\r') {
			if (char === '\r' && text[i + 1] === '\n') i += 1;
			row.push(field);
			if (row.some((value) => value.trim() !== '')) rows.push(row);
			row = [];
			field = '';
		} else {
			field += char;
		}
	}

	if (field.length || row.length) {
		row.push(field);
		if (row.some((value) => value.trim() !== '')) rows.push(row);
	}
	if (quoted) throw new Error('CSV contains an unclosed quoted field.');
	if (rows.length === 0) return [];

	const headers = rows[0].map((header) => header.trim()); // trim() also strips a leading byte-order mark
	return rows.slice(1).map((values, index) => {
		if (values.length > headers.length) {
			throw new Error(`CSV row ${index + 2} has more values than the header.`);
		}
		return Object.fromEntries(headers.map((header, column) => [header, (values[column] ?? '').trim()]));
	});
}
