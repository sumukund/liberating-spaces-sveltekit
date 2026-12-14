<script>
	import { onMount } from 'svelte';
	import { Garten } from 'garten';
	import * as d3 from 'd3';

	import { data } from '#lib/flare.ts';
	let container;
	let gardenElement;
	let sceneElement;
	let selectedNode = null;

	onMount(() => {
		const root = d3.hierarchy(data).sort((a, b) => d3.ascending(a.data.name, b.data.name));
		const rowSpacing = 25;
		const columnSpacing = 90;
		d3.tree().nodeSize([rowSpacing, columnSpacing])(root);

		let minX = Infinity;
		let maxX = -Infinity;
		let orderIndex = 0;

		// Assign a sequential index (0, 1, 2, ...) to each node in pre-order traversal
		root.eachBefore((node) => {
			node.order = orderIndex++;
			minX = Math.min(minX, node.x);
			maxX = Math.max(maxX, node.x);
		});
		const totalSteps = Math.max(1, orderIndex - 1);

		const margin = { top: 20, right: 200, bottom: 30, left: 80 };
		const width = root.height * columnSpacing + margin.left + margin.right;
		const height = maxX - minX + margin.top + margin.bottom;
		const svg = d3
			.select(container)
			.append('svg')
			.attr('class', 'tree-svg')
			.attr('width', width)
			.attr('height', height)
			.attr('viewBox', `0 0 ${width} ${height}`)
			.attr('role', 'group')
			.attr('aria-label', 'Clickable flower cards in the Flare tree diagram');

		const point = (node) => [node.y + margin.left, node.x - minX + margin.top];
		const links = svg
			.append('g')
			.attr('fill', 'none')
			.attr('stroke', 'brown')
			.attr('stroke-opacity', 0.52)
			.attr('stroke-width', 1.5)
			.selectAll('path')
			.data(root.links())
			.join('path')
			.attr('class', 'tree-link')
			.attr('d', d3.linkHorizontal().x((d) => point(d)[0]).y((d) => point(d)[1]));

		// Cache total length on each link and start fully hidden
		links.each(function (link) {
			link.totalLength = this.getTotalLength();
			this.style.strokeDasharray = `${link.totalLength}`;
			this.style.strokeDashoffset = `${link.totalLength}`;
		});

		const nodes = svg
			.append('g')
			.selectAll('g')
			.data(root.descendants())
			.join('g')
			.attr('class', 'tree-node')
			.attr('transform', (node) => {
				const [x, y] = point(node);
				return `translate(${x},${y})`;
			})
			.attr('role', 'button')
			.attr('tabindex', 0)
			.attr('aria-pressed', 'false')
			.attr('aria-label', (node) => `Show ${node.data.name}${node.parent ? `, under ${node.parent.data.name}` : ''}`)
			.style('opacity', 0);

		const petalColors = ['#e88e9b', '#f2c66d', '#9c7bc1', '#f6efe0', '#d77c8b', '#b6c881', '#e6a45c', '#87a9c2'];
		const flowers = nodes.append('g').attr('class', 'node-flower').attr('aria-hidden', 'true');
		flowers
			.selectAll('ellipse')
			.data(petalColors)
			.join('ellipse')
			.attr('cx', (_color, index) => Math.cos((index / petalColors.length) * Math.PI * 2) * 7)
			.attr('cy', (_color, index) => Math.sin((index / petalColors.length) * Math.PI * 2) * 7)
			.attr('rx', 6)
			.attr('ry', 3)
			.attr('transform', (_color, index) => {
				const angle = (index / petalColors.length) * Math.PI * 2;
				const x = Math.cos(angle) * 7;
				const y = Math.sin(angle) * 7;
				return `rotate(${(angle * 180) / Math.PI},${x},${y})`;
			})
			.attr('fill', (color) => color)
			.attr('stroke', '#fffaf0')
			.attr('stroke-width', 0.1);
		flowers.append('circle').attr('r', 2).attr('fill', '#d99a3d');

		nodes
			.append('text')
			.attr('class', 'tree-label')
			.text((node) => node.data.name)
			.attr('transform', 'rotate(270)');

		function selectNode(_event, node) {
			selectedNode = {
				name: node.data.name,
				parent: node.parent?.data.name ?? 'Top level'
			};
			nodes.attr('aria-pressed', (candidate) => String(candidate === node));
			nodes.classed('is-selected', (candidate) => candidate === node);
		}

		nodes
			.on('click', selectNode)
			.on('keydown', (event, node) => {
				if (event.key === 'Enter' || event.key === ' ') {
					event.preventDefault();
					selectNode(event, node);
				}
			});

		const garden = new Garten({
			container: gardenElement,
			duration: 300,
			generations: 30,
			speed: 1,
			timingCurve: 'ease-out',
			maxHeight: 0.72,
			density: 'normal',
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

		const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		let ticking = false;

		function updateBranchesOnScroll() {
			ticking = false;
			if (!sceneElement) return;

			if (prefersReducedMotion) {
				links.style('stroke-dashoffset', 0);
				nodes.style('opacity', 1);
				return;
			}

			const rect = sceneElement.getBoundingClientRect();
			const scrollableDistance = Math.max(1, rect.height - window.innerHeight);
			const progress = Math.max(0, Math.min(1, -rect.top / scrollableDistance));
			const stepSize = 1 / totalSteps;

			// Draw one link at a time in pre-order sequence
			links.style('stroke-dashoffset', (link) => {
				const index = link.target.order - 1;
				const branchStart = index * stepSize;
				const branchProgress = Math.max(0, Math.min(1, (progress - branchStart) / stepSize));
				return link.totalLength * (1 - branchProgress);
			});

			// Reveal the root node immediately, then each target node right as its branch finishes
			nodes.style('opacity', (node) => {
				if (node.order === 0) return progress > 0 ? 1 : 0;
				const branchEnd = node.order * stepSize;
				const fadeWindow = stepSize * 0.35;
				return Math.max(0, Math.min(1, (progress - (branchEnd - fadeWindow)) / fadeWindow));
			});
		}

		function onScroll() {
			if (!ticking) {
				requestAnimationFrame(updateBranchesOnScroll);
				ticking = true;
			}
		}

		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll, { passive: true });
		updateBranchesOnScroll();

		return () => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
			svg.remove();
			garden.destroy();
		};
	});
</script>

<section class="garden-scene" bind:this={sceneElement}>
	<div class="garden-sticky">
		<div class="garden-backdrop" bind:this={gardenElement}></div>
		<div class="garden-content">
			<header>
				<h1>What do artists need from the community?</h1>
			</header>
			<div bind:this={container} class="tree-chart" aria-label="Flare hierarchy"></div>
			{#if selectedNode}
				<aside class="node-details" aria-live="polite">
					<strong>{selectedNode.name}</strong>
					<span>under {selectedNode.parent}</span>
				</aside>
			{/if}
		</div>
	</div>
</section>

<style>
	.garden-scene {
		position: relative;
		isolation: isolate;
		min-height: 350vh;
	}
	.garden-sticky {
		position: sticky;
		top: 0;
		min-height: 100vh;
		overflow: hidden;
		padding: clamp(2rem, 5vw, 5rem);
	}
	.tree-chart {
		width: 100%;
		overflow: auto;
		overscroll-behavior: contain;
		transform: rotate(90deg);
	}
	.garden-backdrop {
		position: absolute;
		z-index: 0;
		inset: 0;
		min-height: 100%;
		pointer-events: none;
		transform: rotate(180deg);
	}
	.tree-chart :global(.tree-svg) {
		display: block;
		width: 100%;
		min-width: 680px;
		height: auto;
	}
	.tree-chart :global(.tree-node) {
		cursor: pointer;
		outline: none;
	}
	.tree-chart :global(.tree-node:focus .node-flower),
	.tree-chart :global(.tree-node:hover .node-flower),
	.tree-chart :global(.tree-node.is-selected .node-flower) {
		filter: drop-shadow(0 2px 3px rgb(41 75 56 / 45%));
	}
	.tree-chart :global(.tree-node:focus .node-flower),
	.tree-chart :global(.tree-node.is-selected .node-flower) {
		transform: scale(1.35);
		transform-box: fill-box;
		transform-origin: center;
	}
	.tree-chart :global(.tree-label) {
		fill: #294b38;
		stroke: #dce9d6;
		stroke-width: 2px;
		paint-order: stroke;
		font-size: 4px;
		pointer-events: none;
	}
	.node-details {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 0.75rem;
		width: fit-content;
		margin: 1rem auto 0;
		padding: 0.75rem 1rem;
		border-radius: 999px;
		background: rgb(255 255 255 / 78%);
		color: #294b38;
	}
	.garden-content {
		position: relative;
		z-index: 1;
		width: min(1320px, 100%);
		margin: 0 auto;
				fill: #294b38;
		stroke: #dce9d6;
		stroke-width: 2px;
		paint-order: stroke;
	}
	.garden-content > header {
		max-width: 620px;
		margin: 0 auto 2.75rem;
		text-align: center;
		color: #294b38;
	}
	@media (max-width: 760px) {
		.garden-sticky {
			padding: 2.5rem 1rem;
		}
		.tree-chart :global(.tree-svg) {
			min-width: 640px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.tree-chart :global(.tree-node) {
			opacity: 1 !important;
		}
		.tree-chart :global(.tree-link) {
			stroke-dashoffset: 0 !important;
		}
		.tree-chart :global(.tree-node:hover .node-flower),
		.tree-chart :global(.tree-node:focus .node-flower),
		.tree-chart :global(.tree-node.is-selected .node-flower) {
			transform: none;
		}
	}
</style>
