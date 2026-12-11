
<script lang="ts">
	import List from './List.svelte';
	import Map from './Map.svelte';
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
	<div class="page-content mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-12">
		<!-- <section aria-labelledby="org-network-title">
			 <h2 id="org-network-title">Organizations</h2>
			<Network /> 
		</section> -->
		<section aria-labelledby="people-network-title" class="space-y-6">
			<div class="max-w-3xl space-y-4">
				<h2 id="people-network-title" class="m-0 text-3xl font-medium tracking-tight md:text-4xl">
					Network Mapping
				</h2>
				<div class="space-y-4 text-base leading-relaxed md:text-lg">
					<p>
						Artists can feel alone or uncertain about the creative and practical processes relevant to their field. This map helps make visible the relationships and support networks among artists along Lake Street.
					</p>
					<p>
						Share your name, artistic practice, and age range to help us understand the experiences of artists in our community.
					</p>
					<p>
						You can also name up to eight colleagues, collaborators, or sounding boards. They can be anyone who supports your creative practice, from family members and mentors to supervisors. We’re interested in the networks of care and collaboration we build together.
					</p>
					<p>
						Thank you for contributing. Your responses will help us identify patterns and where our community needs more resources, time, and effort.
					</p>
				</div>
				<a
					class="inline-flex min-h-11 items-center justify-center bg-[var(--color-primary-hover)] px-5 py-3 text-sm font-semibold text-white no-underline transition-colors hover:bg-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary-hover)]"
					href="https://docs.google.com/forms/d/e/1FAIpQLSeHmTNmcSwAjf_1EIZmzlKu01iTSFlQJ3-USf8ljupngD3mQA/viewform"
					target="_blank"
					rel="noopener noreferrer"
				>
					Share your information
				</a>
			</div>

			<div class="max-w-5xl pt-2">
				<p class="mb-3 text-sm leading-relaxed text-[var(--color-primary-hover)]">
					Node colors show artists’ age ranges. Artists with similar practices are drawn closer together.
					Click an artist node to show their top eight connections; hover over a collaborator node to see a name.
				</p>
				<Individuals />
			</div>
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
	@media (max-width: 520px) { .navbar { flex-wrap: wrap; padding: 0.75rem 0.5rem; } .navbar button { margin: 0 0.25rem; padding: 0.5rem 0.65rem; } }
:global(*) { box-sizing: border-box; }
	:global(html) { scroll-behavior: smooth; background: var(--color-surface); }
	:global(body) { margin: 0; color: var(--color-text); }
	.network { max-width: 928px; max-height: auto; margin: auto; display: flex; background:  var(--color-text-inverse);  }

	.map-page { max-width: 1600px; margin: auto; display: grid; grid-template-columns: 40% 60%; align-items: stretch; background: var(--color-text-inverse); }
	.pane { min-width: 0; }
	@media (max-width: 760px) { .map-page { display: flex; flex-direction: column-reverse; } .map-pane { width: 100%; height: 42vh; position: sticky; top: 0; z-index: 5; } .list-pane { width: 100%; } }
</style>
