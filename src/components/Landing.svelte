<script lang="ts">
	import { googleFormUrl } from '../lib/googleSheet.js';

	type Page = 'map' | 'network' | 'about';
	let { onnavigate }: { onnavigate: (page: Page) => void } = $props();
</script>

<section class="landing" aria-labelledby="landing-title">
	<div class="hero">
		<img class="landing-logo" src="/logo/LakeStreetArtists-Logo-2000px.png" alt="Lake Street Artists" />
		<h1 id="landing-title">
			How do we liberate a space?
			<i>How do we democratize information?</i>
		</h1>
		<p class="lede">
			An interactive map of the Lake Street corridor that is always in progress. It holds Lake
			Street as we know it now and Lake Street as we remember it: the artists, the art, the
			gathering spaces, and the cultural centers that shape the corridor.
		</p>
	</div>
</section>

<style>
	.landing {
		min-height: calc(100vh - 66px);
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		background: var(--color-surface);
		color: var(--color-text);
	}
	.landing-logo { display: block; width: min(340px, 70vw); height: auto; margin: 0 0 36px; }
	.hero {
		max-width: 1100px;
		padding: clamp(56px, 10vh, 120px) clamp(16px, 7vw, 96px) 48px;
	}
	h1 {
		letter-spacing: -0.045em;
		margin: 0;
		text-wrap: balance;
	}
	h1 i {
		display: block;
		margin-top: 0.12em;
		color: var(--color-primary-hover);
	}
</style>
