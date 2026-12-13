<script>
	import { onMount } from 'svelte';
	import { Garten } from 'garten';

	let gardenElement;

	onMount(() => {
        

		const garden = new Garten({
			container: gardenElement,
			duration: 300,
			generations: 30,
			speed: 1,
			timingCurve: 'ease-out',
			maxHeight: 0.72,
			density: 'dense',
			colors: {
				accent: '#548b68',
				palette: 'natural',
				accentWeight: 0.35,
				flowerColors: ['#e88e9b', '#f2c66d', '#9c7bc1', '#f6efe0'],
				foliageColors: ['#477957', '#78985c', '#597e62']
			},
			autoplay: true,
			loop: false,
			seed: 12345,
			zIndex: 0
		});

		return () => garden.destroy();
	});
</script>
<section class="garden-scene" aria-labelledby="buckets-title">

	<div class="garden-backdrop" bind:this={gardenElement}></div>
	<div class="garden-content">
		<header>
			<h1 id="buckets-title">
What do artists need from the community? 
</h1>
		</header>

		<div class="bucket-grid">
			{#each Array.from({ length: 8 }) as _, i}
				<article
					class="bucket-card"
					style={`--flower-hue: ${[350, 42, 275, 130, 18, 205, 320, 70][i]}deg`}
				>
					<div class="card-petals" aria-hidden="true">

						{#each Array.from({ length: 8 }) as _, petal}
							<span class="petal" style={`--petal: ${petal}`}></span>
						{/each}
					</div>
					<div class="flower-center">
						<div class="bucket-copy">
                            <h2>issue {i + 1} </h2>
                            <p class="bucket-note">lorem ipsum</p>
						</div>
					</div>
				</article>
			{/each}
		</div>
	</div>
</section>

<style>

	.garden-scene {
		position: relative;
		isolation: isolate;
		min-height: calc(100vh - 80px);
		overflow: hidden;
		padding: clamp(2rem, 5vw, 5rem);
		background: #dce9d6;
	}
	.garden-backdrop {
		position: absolute;
		z-index: 0;
		inset: 0;
		min-height: 100%;
		pointer-events: none;
	}
	.garden-content {
		position: relative;
		z-index: 1;
		width: min(1320px, 100%);
		margin: 0 auto;
	}
	.garden-heading {
		max-width: 620px;
		margin: 0 auto 2.75rem;
		text-align: center;
		color: #294b38;
	}
	.eyebrow,
	.bucket-number {
		margin: 0 0 0.45rem;
		font-size: 0.72rem;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}
	.garden-heading > p:last-child {
		margin: 1rem 0 0;
		color: #526c57;
	}
	.bucket-grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: clamp(1rem, 3vw, 2.5rem);
	}
	.bucket-card {
		position: relative;
		aspect-ratio: 1;
		min-width: 0;
		display: grid;
		place-items: center;
		isolation: isolate;
		transition: transform 240ms ease;
	}
	.bucket-card:hover,
	.bucket-card:focus-within {
		transform: translateY(-8px) rotate(-2deg) scale(1.025);
	}
	.card-petals {
		position: absolute;
		inset: 0;
		z-index: -1;
		filter: drop-shadow(0 10px 10px rgb(37 67 42 / 78%));
	}
	.petal {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 39%;
		height: 43%;
		transform: translate(-50%, -50%) rotate(calc(var(--petal) * 45deg)) translateY(-65%);
		border: 2px solid var(--color-border);
		border-radius: 50% 50% 42% 42%;
		background: var(--color-secondary);
        opacity: 0.7;
	}
	.flower-center {
		width: 72%;
		aspect-ratio: 1;
		display: grid;
		place-items: center;
		padding: 1rem;
		text-align: center;
	}
	.bucket-number {
		color: #638264;
	}
	.bucket-copy h2 {
		margin: 0.65rem 0;
		color: var(--color-text-inverse);
	}
	.bucket-note {
		margin: 0;
		color: var(--color-text-inverse);
		font-size: 0.9rem;
		line-height: 1.5;
	}
	@media (max-width: 760px) {
		.bucket-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2.5rem 1rem; }
		.garden-scene { padding: 2.5rem 1rem; }
	}
	@media (max-width: 380px) {
		.flower-center { width: 76%; padding: 0.5rem; }
		.bucket-copy h2 { font-size: 1rem; }
	}
	@media (prefers-reduced-motion: reduce) {
		.bucket-card { transition: none; }
		.bucket-card:hover { transform: none; }
	}

    
</style>


