<script lang="ts">
	import { onMount } from 'svelte';
	import { get } from 'svelte/store';
	import { activeChapter, activePlaces, focusPlace, mapDataError, selectedPlace } from './stores.js';
	import { loadMapPoints } from '../lib/firebaseMap.js';
	import { googleFormUrl } from '../lib/googleSheet.js';

	type Place = {
		type: 'Feature';
		geometry: { type: 'Point'; coordinates: [number, number] };
		properties: {
			Name: string;
			Type: string;
			Address: string;
			description: string;
			_index?: number;
			_id?: string;
			_source?: string;
		};
	};
	let places = $state.raw<Place[]>([]);
	// Customize chapter copy and category matching here. The active chapter controls Map.svelte.
	const chapters = [
		{
			id: 'all',
			kicker: 'liberating spaces',
			title: 'How do we liberate a space? How do we democratize information?',
			text: 'An interactive  map of the Lake Street Corridor. The map is constantly in progress, and represents not just Lake Street as we now know it, but also Lake Street as we remember it. We invite you to update and add points that are artistically significant. East Lake Street is a hub rich in history, culture, and art. Our collection includes the artists, the art, the gathering spaces, and the cultural centers that shape the corridor. ',
			filter: (_p: Place) => true
		},
		{
			id: 'gatherings',
			kicker: 'Gathering places',
			title: 'Lake Street as a site of gatherings.',
			text: 'Community assemblies and meetings regularly take place in the shared spaces along the corridor, cementing Lake Street as a place for people to gather.  ',
			filter: (p: Place) => /gatherings/i.test(p.properties.Type)
		},
		{
			id: 'events',
			kicker: 'Events',
			title: 'Community thrives together',
			text: 'Lake Street artists invite the wider community to witness the culminations of their projects through performances, showcases, and celebrations',
			filter: (p: Place) => /event/i.test(p.properties.Type)
		},
		{
			id: 'public_art',
			kicker: 'Public art',
			title: 'Art changes how we see a place.',
			text: 'The corridor functions as a dynamic outdoor art gallery, displaying a wide array of public-facing work lining the street.',
			filter: (p: Place) =>
				/installation|sculpture|exhibition|public art|mural/i.test(p.properties.Type)
		},
		{
			id: 'installations',
			kicker: 'Installations',
			title: 'Art for Lake Street',
			text: 'The corridor functions as a dynamic outdoor art gallery, displaying a wide array of public-facing work lining the street.',
			filter: (p: Place) =>
				/installation|sculpture|exhibition|public art|mural/i.test(p.properties.Type)
		},
		{
			id: 'places',
			kicker: 'Cultural and Community Spaces',
			title: 'Spaces make culture possible.',
			text: 'Organizations, venues, and independent places sustaining art and community along the corridor.',
			filter: (p: Place) =>
				!/event|performance|installation|sculpture|exhibition|mural/i.test(p.properties.Type)
		},
		{
			id: 'murals',
			kicker: 'Murals',
			title: 'Street art and visible culture on Lake Street',
			text: 'Murals that brighten the neighborhood and showcase the diversity of culture in Minnesota.',
			filter: (p: Place) => /mural/i.test(p.properties.Type)
		}
	];
	let listElement: HTMLElement;
	let search = $state('');
	let typeFilter = $state('All types');
	let types = $derived([
		'All types',
		...new Set(places.map((p) => p.properties.Type).filter(Boolean))
	]);
	let visiblePlaces = $derived(
		places.filter((p) => {
			const q = search.toLowerCase();
			return (
				chapters[$activeChapter].filter(p) &&
				(!q || `${p.properties.Name} ${p.properties.Address}`.toLowerCase().includes(q)) &&
				(typeFilter === 'All types' || p.properties.Type === typeFilter)
			);
		})
	);
	$effect(() => {
		const next = visiblePlaces;
		const previous = get(activePlaces) as Place[];
		if (next.length !== previous.length || next.some((place, index) => place !== previous[index]))
			activePlaces.set(next);
	});
	function choose(place: Place) {
		selectedPlace.set(place);
		focusPlace.set(place);
	}
	onMount(() => {
		let cancelled = false;
		void loadMapPoints()
			.then((items) => {
				if (cancelled) return;
				places = items as Place[];
				mapDataError.set(items.length ? '' : 'Firebase returned no valid map points.');
			})
			.catch((error) => {
				console.error('Unable to load Firebase map points:', error);
				if (!cancelled) mapDataError.set(`Unable to load map points: ${error.message ?? error}`);
			});
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries)
					if (entry.isIntersecting)
						activeChapter.set(Number((entry.target as HTMLElement).dataset.chapter));
			},
			{ rootMargin: '-40% 0px -40% 0px' }
		);
		listElement
			.querySelectorAll<HTMLElement>('[data-chapter]')
			.forEach((el) => observer.observe(el));
		return () => {
			cancelled = true;
			observer.disconnect();
		};
	});
</script>

<div class="list-column" bind:this={listElement}>
	<section class="intro" id="top">
		<h1>Art <br />on <i>Lake Street</i></h1>
		<p class="intro-copy">
			A map of the art, gathering places, and cultural spaces that make up the Lake Street corridor.
		</p>
		<a
					class="inline-flex min-h-11 items-center justify-center bg-[var(--color-primary-hover)] px-5 py-3 text-sm font-semibold text-white no-underline transition-colors hover:bg-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary-hover)]"
					href="https://docs.google.com/forms/d/e/1FAIpQLScSoyYU80aO6Yjo1LMOqIdeZ2gnS2bkjYrCPhGB09Z60q2bRQ/viewform?usp=dialog"
					target="_blank"
					rel="noopener noreferrer"
				>
					Add your points to the map!
				</a>
		{#if $mapDataError}<p role="alert" class="map-data-error">{$mapDataError}</p>{/if}
		{#if googleFormUrl}
			<a class="add-place" href={googleFormUrl} target="_blank" rel="noopener noreferrer"
				>Add a place to the map ↗</a
			>
		{/if}
		<a class="scroll-cue" href="#collection">scroll to explore</a>
	</section>
	<section class="chapters" id="collection" aria-label="Lake Street story chapters">
		{#each chapters as chapter, i (chapter.id)}<article
				class="chapter"
				data-chapter={i}
				class:active={$activeChapter === i}
			>
				<h2>{chapter.title}</h2>
				<p class="chapter-copy">{chapter.text}</p>
				<span class="chapter-count">{places.filter(chapter.filter).length} locations</span>
			</article>{/each}
	</section>
</div>

<style>
	.list-column {
		min-width: 0;
		background: var(--color-surface);
	}
	.intro {
		min-height: 570px;
		padding: 100px 11% 75px;
		position: relative;
		background: var(--color-bg);
	}
	.intro h1 {
		letter-spacing: -0.055em;
		margin: 0;
	}
	.intro h1 i {
	}
	.intro-copy {
		font:
			16px/1.65,
			serif;
		max-width: 360px;
		color: var(--color-text-muted);
		margin: 28px 0;
	}
	.add-place {
		display: inline-block;
		padding: 10px 16px;
		background: var(--color-primary-hover);
		color: var(--color-text-inverse);
		font-size: 12px;
		letter-spacing: 0.06em;
		text-decoration: none;
	}
	.add-place:hover,
	.add-place:focus-visible {
		background: var(--color-primary);
	}
	.scroll-cue {
		position: absolute;
		bottom: 34px;
		color: var(--color-text-muted);
		text-decoration: none;
		font-size: 9px;
		letter-spacing: 0.16em;
	}
	.chapter {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: 75px 12%;
		opacity: 0.48;
		transition: opacity 0.3s;
	}
	.chapter.active {
		opacity: 1;
	}
	.chapter h2 {
		font:
			400 clamp(38px, 4.6vw, 64px)/1.04,
			serif;
		letter-spacing: -0.04em;
		margin: 0 0 22px;
	}
	.chapter-copy {
		font:
			17px/1.7,
			serif;
		color: var(--color-text-muted);
		max-width: 410px;
		margin: 0;
	}
	.chapter-count {
		font-size: 9px;
		letter-spacing: 0.16em;
		color: var(--color-primary-hover);
		margin-top: 34px;
	}
	@media (max-width: 760px) {
		.intro {
			min-height: 450px;
			padding: 78px 9% 60px;
		}
		.chapter {
			min-height: 68vh;
			padding: 65px 10%;
			opacity: 1;
		}
	}
</style>
