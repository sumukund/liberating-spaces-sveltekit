<script lang="ts">
	import { googleFormUrl } from '../lib/googleSheet.js';

	type Page = 'map' | 'network' | 'about';
	let { onnavigate }: { onnavigate: (page: Page) => void } = $props();
</script>

<section class="landing" aria-labelledby="landing-title">
	<div class="hero">
		<p class="eyebrow">Liberating Spaces · Lake Street, Minneapolis</p>
		<h1 id="landing-title">
			How do we liberate a space?
			<i>How do we democratize information?</i>
		</h1>
		<p class="lede">
			An interactive map of the Lake Street corridor that is always in progress. It holds Lake Street
			as we know it now and Lake Street as we remember it: the artists, the art, the gathering
			spaces, and the cultural centers that shape the corridor.
		</p>
	</div>

	<div class="doors">
		<button class="door" type="button" onclick={() => onnavigate('map')}>
			<span class="door-kicker">01 · Map</span>
			<strong>Art on Lake Street</strong>
			<span class="door-copy">Murals, performances, installations, and the places that hold them.</span>
			<span class="door-arrow" aria-hidden="true">→</span>
		</button>
		<button class="door" type="button" onclick={() => onnavigate('network')}>
			<span class="door-kicker">02 · Network</span>
			<strong>Who connects the corridor</strong>
			<span class="door-copy">The organizations and people whose relationships sustain the work.</span>
			<span class="door-arrow" aria-hidden="true">→</span>
		</button>
		{#if googleFormUrl}
			<a class="door" href={googleFormUrl} target="_blank" rel="noopener noreferrer">
				<span class="door-kicker">03 · Contribute</span>
				<strong>Add a place to the map</strong>
				<span class="door-copy">Know a space that matters? Submit it and it appears on the map.</span>
				<span class="door-arrow" aria-hidden="true">↗</span>
			</a>
		{:else}
			<button class="door" type="button" onclick={() => onnavigate('about')}>
				<span class="door-kicker">03 · About</span>
				<strong>About the project</strong>
				<span class="door-copy">Why we are mapping Lake Street, and who is doing it.</span>
				<span class="door-arrow" aria-hidden="true">→</span>
			</button>
		{/if}
	</div>
</section>

<style>
	.landing {
		min-height: calc(100vh - 66px);
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		background: var(--color-vintage-lavender);
		color: #1f1b24;
	}
	.hero {
		max-width: 1100px;
		padding: clamp(56px, 10vh, 120px) clamp(16px, 7vw, 96px) 48px;
	}
	.eyebrow {
		font-size: 11px;
		letter-spacing: 0.17em;
		text-transform: uppercase;
		font-weight: bold;
		color: var(--color-deep-space-blue);
		margin: 0 0 28px;
	}
	h1 {
		font:
			400 clamp(40px, 6.4vw, 92px) / 0.98 Georgia,
			serif;
		letter-spacing: -0.045em;
		margin: 0;
		text-wrap: balance;
	}
	h1 i {
		display: block;
		margin-top: 0.12em;
		color: var(--color-deep-space-blue);
	}
	.lede {
		font:
			18px/1.65 Georgia,
			serif;
		max-width: 560px;
		color: #2c2533;
		margin: 32px 0 0;
	}
	.doors {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		border-top: 1px solid #1f1b2433;
		background: var(--color-lavender-veil);
	}
	.door {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 32px clamp(16px, 3vw, 40px) 40px;
		border: 0;
		border-right: 1px solid #1f1b2433;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
		text-decoration: none;
		cursor: pointer;
		transition: background 0.2s;
	}
	.door:last-child {
		border-right: 0;
	}
	.door:hover,
	.door:focus-visible {
		background: #fffdf8;
	}
	.door:focus-visible {
		outline: 2px solid var(--color-deep-space-blue);
		outline-offset: -4px;
	}
	.door-kicker {
		font-size: 10px;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--color-indigo-velvet);
	}
	.door strong {
		font:
			400 clamp(24px, 2.4vw, 32px) / 1.1 Georgia,
			serif;
		letter-spacing: -0.02em;
	}
	.door-copy {
		font:
			15px/1.55 Georgia,
			serif;
		color: #4a4352;
		max-width: 320px;
	}
	.door-arrow {
		position: absolute;
		top: 28px;
		right: clamp(16px, 3vw, 40px);
		font-size: 20px;
		color: var(--color-indigo-velvet);
		transition: transform 0.2s;
	}
	.door:hover .door-arrow {
		transform: translateX(4px);
	}
	@media (max-width: 760px) {
		.doors {
			grid-template-columns: 1fr;
		}
		.door {
			border-right: 0;
			border-bottom: 1px solid #1f1b2433;
		}
		.door:last-child {
			border-bottom: 0;
		}
	}
</style>
