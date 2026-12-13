const MAPPOINTS_URL = 'https://network-mapping-lsa-default-rtdb.firebaseio.com/mappoints.json';
const authToken = (import.meta.env.DATABASE_SECRET ?? '').trim();
/** Load the GeoJSON records stored under Realtime Database's mappoints path. */
export async function loadMapPoints() {
	const url = new URL(MAPPOINTS_URL);
	if (authToken) url.searchParams.set('auth', authToken);
	const response = await fetch(url);
	if (!response.ok) throw new Error(`Firebase map request failed (${response.status}).`);
	const data = await response.json();
	if (!data || typeof data !== 'object') return [];

	// Realtime Database returns keyed objects, so unwrap the records with values().
	const records = data.type === 'FeatureCollection'
		? [data]
		: data.type === 'Feature'
			? [data]
			: Array.isArray(data)
				? data
				: Object.values(data);
	return records.flatMap((record, index) => {
		const features = record?.type === 'FeatureCollection' ? record.features : [record];
		return (Array.isArray(features) ? features : []).flatMap((feature, featureIndex) => {
			if (feature?.type !== 'Feature' || feature.geometry?.type !== 'Point') return [];
			const coordinates = feature.geometry.coordinates;
			if (!Array.isArray(coordinates) || coordinates.length < 2) return [];
			const [longitude, latitude] = coordinates.map(Number);
			if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return [];
			const properties = feature.properties ?? {};
			return [{
				...feature,
				id: feature.id ?? `firebase-${index}-${featureIndex}`,
				geometry: { ...feature.geometry, coordinates: [longitude, latitude] },
				properties: {
					...properties,
					Name: properties.Name ?? properties.name ?? 'Unknown',
					YearStarted: properties.YearStarted ?? properties.Year ?? properties.year ?? '',
					Address: properties.Address ?? properties.address ?? '',
					Artist: properties.Artist ?? properties.artist ?? '',
					Type: properties.Type ?? properties.type ?? '',
					Image: properties.Image ?? properties.image ?? ''
				}
			}];
		});
	});
}
