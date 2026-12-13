<script lang="ts">
	import { onMount } from 'svelte';
	import type { GeoJSONSource, Map as MapboxMapInstance } from 'mapbox-gl';
	import 'mapbox-gl/dist/mapbox-gl.css';
	import { activeChapter, activePlaces, activeYear, currentYear, focusPlace, selectedPlace } from './stores.js';
	type Place = {
		type: 'Feature';
		geometry: { type: 'Point'; coordinates: [number, number] };
		properties: Record<string, unknown> & { Name?: string; Type?: string; Address?: string; Artist?: string; Image?: string; YearStarted?: string | number };
	};
	let mapElement: HTMLDivElement;
	let map: MapboxMapInstance;
	let LngLatBoundsClass: typeof import('mapbox-gl').LngLatBounds;
	let ready = $state(false);
	let mapError = $state('');
	let places = $state<Place[]>([]);
	let selected: Place | null = $state(null);
	let year = $state(currentYear);
	const unsubscribePlaces = activePlaces.subscribe((value) => {
		places = value as Place[];
		updatePlaces();
		fitPlaces();
	});
	const unsubscribeChapter = activeChapter.subscribe(() => fitPlaces());
	const unsubscribeYear = activeYear.subscribe((value) => {
		year = value;
		updatePlaces();
	});
	const unsubscribeFocus = focusPlace.subscribe((value) => {
		const focus = value as Place | null;
		if (focus) map?.flyTo({ center: focus.geometry.coordinates, zoom: 15, duration: 700 });
	});
	const unsubscribeSelected = selectedPlace.subscribe(
		(value) => (selected = value as Place | null)
	);
	function visiblePlaces() {
		return places.filter((place) => {
			const featureYear = Number(place.properties.YearStarted);
			return !Number.isFinite(featureYear) || featureYear <= year;
		});
	}
	function updatePlaces() {
		if (!ready || !map?.getSource('art-places')) return;
		(map.getSource('art-places') as GeoJSONSource).setData({
			type: 'FeatureCollection',
			features: visiblePlaces()
		});
	}
	function fitPlaces() {
		const filtered = visiblePlaces();
		if (!ready || !map || !filtered.length) return;
		const bounds = filtered.reduce(
			(result, place) => result.extend(place.geometry.coordinates),
			new LngLatBoundsClass(filtered[0].geometry.coordinates, filtered[0].geometry.coordinates)
		);
		map.fitBounds(bounds, { padding: 80, maxZoom: 14, duration: 800 });
	}
	onMount(() => {
		let disposed = false;
		async function createMap() {
			const mapboxgl = (await import('mapbox-gl/dist/esm/mapbox-gl.js')) as unknown as {
				Map: typeof import('mapbox-gl').Map;
				LngLatBounds: typeof import('mapbox-gl').LngLatBounds;
				NavigationControl: typeof import('mapbox-gl').NavigationControl;
			};
			if (disposed) return;
			LngLatBoundsClass = mapboxgl.LngLatBounds;
			const token = process.env.MAPBOX_API_KEY;
			if (!token) {
				console.error('Mapbox API key is missing');
				return;
			}
			map = new mapboxgl.Map({
				accessToken: token,
				container: mapElement,
				center: [-93.25, 44.948],
				zoom: 12.5,
				style: 'mapbox://styles/mapbox/light-v11'
			});
			map.on('error', () => {
				if (!ready)
					mapError =
						'Mapbox could not load the map. Check the access token and map requests in the browser console.';
			});
			map.addControl(new mapboxgl.NavigationControl(), 'top-right');
			map.on('load', () => {
				const themeColor = (name: string) =>
					getComputedStyle(document.documentElement).getPropertyValue(name).trim();
				const eventColor = themeColor('--color-primary');
				const artColor = themeColor('--color-secondary');
				const organizationColor = themeColor('--color-primary-hover');
				const mutedColor = themeColor('--color-text-muted');
				const inverseColor = themeColor('--color-text-inverse');
				map.addSource('art-places', {
					type: 'geojson',
					data: { type: 'FeatureCollection', features: places }
				});
				map.addLayer({
					id: 'art-place-points',
					type: 'circle',
					source: 'art-places',
					paint: {
						'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 5, 15, 9],
						'circle-color': [
							'match',
							['get', 'Type'],
							'Event', eventColor,
							'Performance', eventColor,
							'Installation', artColor,
							'Sculpture', artColor,
							'Exhibition', artColor,
							'Art Organization', organizationColor,
							'Cultural Organization', organizationColor,
							'Community Center', organizationColor,
							mutedColor
						],
						'circle-stroke-color': inverseColor,
						'circle-stroke-width': 2
					}
				});
				map.on('click', 'art-place-points', (event) => {
					const feature = event.features?.[0] as unknown as Place | undefined;
					if (feature) selectedPlace.set(feature);
				});
				map.on('mouseenter', 'art-place-points', () => (map.getCanvas().style.cursor = 'pointer'));
				map.on('mouseleave', 'art-place-points', () => (map.getCanvas().style.cursor = ''));
				ready = true;
				updatePlaces();
				fitPlaces();
			});
		}
		void createMap();
		return () => {
			disposed = true;
			map?.remove();
			unsubscribePlaces();
			unsubscribeChapter();
			unsubscribeYear();
			unsubscribeFocus();
			unsubscribeSelected();
		};
	});
</script>

<aside class="map-column" aria-label="Interactive Lake Street map">
	<div class="map-sticky">
		<div bind:this={mapElement} class="map" aria-label="Map of Lake Street locations"></div>
		{#if !ready}<div class="map-loading">
				{mapError || 'Loading map…'}
			</div>{/if}{#if selected}<article class="popup">
				<button class="close" aria-label="Close details" onclick={() => selectedPlace.set(null)}
					>×</button
				>
				<h2>{selected.properties.Name}</h2>
				<p>{selected.properties.Artist}</p>
				{#if selected.properties.YearStarted}<p>{selected.properties.YearStarted}</p>{/if}
				{#if selected.properties.Image}<img src={selected.properties.Image} alt={selected.properties.Name ?? 'Map point'} />{/if}
				<p>{selected.properties.Address}</p>
			</article>{/if}
		<div class="year-control">
			<label for="map-year"
				><span>Explore Lake Street over the past 30 years</span><strong>{year}</strong></label
			><input
				id="map-year"
				type="range"
				min="1995"
				max={currentYear}
				step="1"
				value={year}
				oninput={(event) => activeYear.set(Number(event.currentTarget.value))}
			/>
			<div class="year-range"><span>1995</span><span>{currentYear}</span></div>
		</div>
		<div class="map-caption">
			{visiblePlaces().length} locations through {year} <span>·</span> Lake Street, Minneapolis
		</div>
	</div>
</aside>

<style>
	.map-column {
		height: 100vh;
		position: sticky;
		top: 0;
		min-width: 0;
		align-self: start;
		background: var(--color-surface);
	}
	.map-sticky {
		height: 100%;
		position: relative;
		overflow: hidden;
	}
	.map {
		position: absolute;
		inset: 0;
	}
	.map-loading {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		background: var(--color-surface);
		color: var(--color-text-muted);
		font-size: 13px;
	}
	.map-caption {
		position: absolute;
		left: 20px;
		bottom: 20px;
		font-size: 10px;
		letter-spacing: 0.04em;
		color: var(--color-text-muted);
	}
	.map-caption span {
		padding: 0 5px;
		color: var(--color-primary);
	}
	.year-control {
		position: absolute;
		left: 20px;
		right: 20px;
		bottom: 56px;
		padding: 12px 16px 10px;
		background: color-mix(in srgb, var(--color-text-inverse) 93%, transparent);
		box-shadow: 0 3px 16px color-mix(in srgb, var(--color-text) 9%, transparent);
	}
	.year-control label {
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 10px;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--color-text-muted);
	}
	.year-control strong {
		font:
			22px,
			serif;
		color: var(--color-primary);
		letter-spacing: 0;
	}
	.year-control input {
		display: block;
		width: 100%;
		height: 16px;
		margin: 7px 0 0;
		accent-color: var(--color-primary);
		cursor: pointer;
	}
	.year-range {
		display: flex;
		justify-content: space-between;
		color: var(--color-text-muted);
		font-size: 9px;
	}
	.popup {
		position: absolute;
		left: 20px;
		top: 20px;
		padding: 22px 25px;
		background: var(--color-text-inverse);
		box-shadow: 0 5px 25px color-mix(in srgb, var(--color-text) 15%, transparent);
		max-width: 290px;
	}
	.popup h2 {
		font:
			23px,
			serif;
		margin: 0 0 8px;
	}
	.popup p:last-child {
		font-size: 12px;
		color: var(--color-text-muted);
	}
	.close {
		position: absolute;
		right: 8px;
		top: 5px;
		border: 0;
		background: none;
		font-size: 22px;
		cursor: pointer;
	}
	@media (max-width: 760px) {
		.map-column {
			position: relative;
			top: auto;
			height: 100%;
			min-height: 0;
			width: 100%;
			z-index: auto;
		}

		.map-caption {
			left: 10px;
			bottom: 12px;
		}
		.year-control {
			left: 10px;
			right: 10px;
			bottom: 40px;
		}
		.popup {
			left: 10px;
			top: 10px;
			padding: 15px;
		}
		.popup h2 {
			font-size: 18px;
		}
	}
</style>
