
<script lang="ts">
	import List from './List.svelte';
	import Map from './Map.svelte';
	import Network from './Network.svelte';
	import Individuals from './Individuals.svelte';
	import Landing from './Landing.svelte';
	type Page = 'home' | 'map' | 'network' | 'about';
	const pages: { id: Page; label: string }[] = [
		{ id: 'home', label: 'Home' },
		{ id: 'map', label: 'Map' },
		{ id: 'network', label: 'Network' },
		{ id: 'about', label: 'About' }
	];
	// The landing page is always the first page a visitor sees.
	let currentPage = $state<Page>('home');

	function navigate(page: Page) {
		currentPage = page;
		window.scrollTo(0, 0);
	}
</script>

<nav class="navbar">
	<a
		class="brand"
		href="/"
		aria-label="Lake Street Artists home"
		onclick={(event) => {
			event.preventDefault();
			navigate('home');
		}}
	>
		<img src="/logo/LakeStreetArtists-Logo-2000px.png" alt="Lake Street Artists" />
	</a>
	{#each pages as page (page.id)}
		<button
			type="button"
			class:active={currentPage === page.id}
			aria-current={currentPage === page.id ? 'page' : undefined}
			onclick={() => navigate(page.id)}>{page.label}</button
		>
	{/each}
</nav>

{#if currentPage === 'home'}
	<Landing onnavigate={navigate} />
{:else if currentPage === 'map'}
<div class="map-page">
	<section class="pane list-pane"><List /></section>
	<section class="pane map-pane"><Map /></section>

</div>
{:else if currentPage === 'network'}
	<div class="page-content network-page">
		<section aria-labelledby="org-network-title">
			<h2 id="org-network-title">Organizations</h2>
			<Network />
		</section>
		<section aria-labelledby="people-network-title">
			<h2 id="people-network-title">People</h2>
			<p class="network-hint">
				Click a <span class="dot dot-main"></span> blue node to show that person's top 8
				connections. Hover over an <span class="dot dot-sub"></span> orange dot to see a name.
			</p>
			<Individuals />
		</section>
	</div>
{:else if currentPage === 'about'}
	<div class="page-content">
		<h1>About Us</h1>
		<p>Learn more about our mission and values.</p>
	</div>
{/if}

<style>
	.navbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		background: var(--color-bg);
		padding: 1rem;
	}
	.brand { display: inline-flex; align-items: center; }
	.brand img { display: block; width: 150px; max-height: 46px; object-fit: contain; }
	.navbar button {
		margin: 0 1rem;
		padding: 0.5rem 1rem;
		color: var(--color-text);
		background: var(--color-bg);
		border: 1px solid var(--color-border);
		cursor: pointer;
	}
	.navbar button:hover,
	.navbar button.active {
		background: var(--color-primary);
		color: var(--color-text-inverse);
	}
	.network-page { max-width: 1000px; margin: auto; padding: 32px 16px 64px; }
	.network-page h2 {letter-spacing: -0.02em; margin: 24px 0 8px; }
	.network-hint { font-size: 13px; line-height: 1.6; color: var(--color-primary-hover); margin: 0 0 8px; }
	.dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; vertical-align: -1px; }
	.dot-main { background: var(--color-primary);}
	.dot-sub { background: var(--color-primary-hover);}
	@media (max-width: 520px) { .navbar { flex-wrap: wrap; padding: 0.75rem 0.5rem; } .navbar button { margin: 0 0.25rem; padding: 0.5rem 0.65rem; } }
:global(*) { box-sizing: border-box; }
	:global(html) { scroll-behavior: smooth; background: var(--color-surface); }
	:global(body) { margin: 0; color: var(--color-text); }
	.network { max-width: 928px; max-height: auto; margin: auto; display: flex; background:  var(--color-text-inverse);  }

	.map-page { max-width: 1600px; margin: auto; display: grid; grid-template-columns: 40% 60%; align-items: stretch; background: var(--color-text-inverse); }
	.pane { min-width: 0; }
	@media (max-width: 760px) { .map-page { display: flex; flex-direction: column-reverse; } .map-pane { width: 100%; height: 42vh; position: sticky; top: 0; z-index: 5; } .list-pane { width: 100%; } }
</style>
