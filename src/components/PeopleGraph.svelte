<script>
	/* eslint-disable svelte/prefer-svelte-reactivity -- D3 owns this chart's DOM, so these collections are intentionally not reactive. */
	import * as d3 from 'd3';
	import { onMount } from 'svelte';
	let { people } = $props();

	let container;
	let expandedCount = $state(0);
	let hoverCard = $state(null);
	let collapseHandler;
	let ageRanges = $derived(
		[...new Set(people.map((person) => person.ageRange?.trim() || 'Not provided'))].sort((a, b) =>
			a.localeCompare(b, undefined, { numeric: true })
		)
	);
	const ageColor = d3.scaleOrdinal(d3.schemeTableau10);
	const collapseAll = () => collapseHandler?.();
	function showHoverCard(event, node, graph) {
		const bounds = container.getBoundingClientRect();
		const neighbors = graph.links
			.filter((link) => link.a === node.id || link.b === node.id)
			.map((link) => graph.nodes.find((candidate) => candidate.id === (link.a === node.id ? link.b : link.a))?.name)
			.filter(Boolean);
		const listedBy = graph.links.find((link) => link.b === node.id)?.a;
		const listedByName = graph.nodes.find((candidate) => candidate.id === listedBy)?.name;
		hoverCard = {
			name: node.name,
			artisticPractice: node.artisticPractice,
			detail: node.main
				? `${neighbors.length} listed connection${neighbors.length === 1 ? '' : 's'}`
				: listedByName ? `Listed by ${listedByName}` : 'Listed connection',
			x: Math.min(event.clientX - bounds.left + 14, bounds.width - 220),
			y: Math.max(8, event.clientY - bounds.top - 16)
		};
	}

	const SUB_COLOR = 'var(--color-secondary)';
	const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
	const PRACTICE_TERM_GROUPS = [
		['technology', 'tech', 'technologies', 'technologist', 'technologists', 'technological', 'digital'],
		['media', 'multimedia', 'film', 'video', 'cinema'],
		['dance', 'dancer', 'dancers', 'choreography', 'choreographer', 'choreographers'],
		['music', 'musician', 'musicians', 'musical', 'singer'],
		['performance', 'theatre', 'theater', 'performer', 'performers', 'performing'],
		['actor', 'actors', 'acting', 'playwright', 'playwrights', 'improv', 'comedy'],
		['writing', 'writer', 'writers', 'poetry', 'poet', 'poets'],
		['photography', 'photo', 'photograph', 'photographer', 'photographers']
	];
	const PRACTICE_TERM_LOOKUP = new Map(
		PRACTICE_TERM_GROUPS.flatMap(([sharedTerm, ...terms]) =>
			[sharedTerm, ...terms].map((term) => [term, sharedTerm])
		)
	);
	function practiceWords(practices) {
		return new Set(
			practices
				.join(' ')
				.toLowerCase()
				.match(/[a-z]+/g)
				?.map((word) => PRACTICE_TERM_LOOKUP.get(word) ?? word)
				.filter((word) => word.length > 2 && !['artist', 'arts', 'creative', 'practice'].includes(word)) ?? []
		);
	}
	// Main nodes are the submitted people; sub points are their named collaborators.
	// A name that matches another submitted person links to that person's node.
	function toGraph(people) {
		const idByKey = new Map();
		for (const person of people) {
			idByKey.set(person.id, person.id);
			idByKey.set(person.name.toLowerCase(), person.id);
		}
		const resolveId = (name) => idByKey.get(name.toLowerCase()) ?? idByKey.get(slug(name)) ?? slug(name);

		const nodes = new Map();
		const links = [];
		const linkKeys = new Set();
		for (const person of people) {
			const artisticPractice = person.artisticPractice ?? [];
			nodes.set(person.id, {
				id: person.id,
				name: person.name,
				main: true,
				ageRange: person.ageRange?.trim() || 'Not provided',
				artisticPractice: artisticPractice,
				practiceWords: practiceWords(artisticPractice)
			});
		}
		for (const person of people) {
			for (const friendName of person.top8 ?? []) {
				const id = resolveId(friendName);
				if (id === person.id) continue;
				if (!nodes.has(id)) nodes.set(id, { id, name: friendName, main: false });
				const key = [person.id, id].sort().join('::');
				if (linkKeys.has(key)) continue;
				linkKeys.add(key);
				links.push({ key, a: person.id, b: id, main: nodes.get(id).main, source: person.id, target: id });
			}
		}
		return { nodes: [...nodes.values()], links };
	}

	onMount(() => {
		const graph = toGraph(people);
		ageColor.domain(ageRanges);
		const expanded = new Set();
		const width = 928;
		const height = 680;
		const radius = (node) => (node.main ? 13 : 5);
		const labelWidth = (node) => (node.main ? node.name.length * 7.9 + 18 : 0);
		const practiceLinks = [];
		const artists = graph.nodes.filter((node) => node.main);
		const practiceGroups = new Map();
		for (const artist of artists) {
			for (const word of artist.practiceWords) {
				if (!practiceGroups.has(word)) practiceGroups.set(word, []);
				practiceGroups.get(word).push(artist);
			}
		}
		const practiceLinkKeys = new Set();
		for (const group of practiceGroups.values()) {
			// A sparse ring keeps similarly tagged artists near one another without
			// adding a visible edge or a dense all-to-all force.
			for (let i = 0; i < group.length; i += 1) {
				for (const offset of [1, 2]) {
					if (group.length <= offset) continue;
					const a = group[i].id;
					const b = group[(i + offset) % group.length].id;
					const key = [a, b].sort().join('::');
					if (a !== b && !practiceLinkKeys.has(key)) {
						practiceLinkKeys.add(key);
						practiceLinks.push({ source: a, target: b });
					}
				}
			}
		}
		// Start the main nodes on a ring around the center rather than in a corner.
		graph.nodes
			.filter((node) => node.main)
			.forEach((node, index, mains) => {
				const angle = (index / mains.length) * 2 * Math.PI;
				node.x = width / 2 + Math.cos(angle) * 220;
				node.y = height / 2 + Math.sin(angle) * 200;
			});

		const svg = d3
			.select(container)
			.append('svg')
			.attr('viewBox', `0 0 ${width} ${height}`)
			.attr('role', 'group')
			.attr('aria-label', 'Individual network map')
			.style('width', '100%')
			.style('height', 'auto');

		const linkLayer = svg.append('g').attr('fill', 'none');
		const nodeLayer = svg.append('g');

		const simulation = d3
			// Initialize with all primary artists before registering their practice
			// links; forceLink resolves those IDs as soon as the force is attached.
			.forceSimulation(artists)
			.force(
				'link',
				d3
					.forceLink()
					.id((node) => node.id)
					.distance((link) => (link.main ? 150 : 48))
					.strength((link) => (link.main ? 0.25 : 0.9))
			)
			.force(
				'practice-clusters',
				d3.forceLink(practiceLinks).id((node) => node.id).distance(105).strength(0.22)
			)
			.force('charge', d3.forceManyBody().strength((node) => (node.main ? -900 : -70)))
			.force('x', d3.forceX(width / 2).strength(0.04))
			.force('y', d3.forceY(height / 2).strength(0.06))
			.force('collide', d3.forceCollide((node) => (node.main ? 30 : radius(node) + 4)))
			.force('labels', labelCollide());

		// Pushes apart nodes whose boxes overlap. A main node's box includes its label,
		// which extends to the right of the circle, so labels don't run into other nodes.
		function labelCollide(strength = 0.6, padding = 6) {
			let nodes = [];
			const box = (node) => {
				const r = radius(node);
				return [node.x - r, node.y - Math.max(r, 10), node.x + r + labelWidth(node), node.y + Math.max(r, 10)];
			};
			function force() {
				for (let i = 0; i < nodes.length; i += 1) {
					const a = nodes[i];
					const [ax1, ay1, ax2, ay2] = box(a);
					for (let j = i + 1; j < nodes.length; j += 1) {
						const b = nodes[j];
						if (!a.main && !b.main) continue;
						const [bx1, by1, bx2, by2] = box(b);
						const overlapX = Math.min(ax2, bx2) - Math.max(ax1, bx1) + padding;
						const overlapY = Math.min(ay2, by2) - Math.max(ay1, by1) + padding;
						if (overlapX <= 0 || overlapY <= 0) continue;
						// Separate along whichever axis needs the smaller move.
						if (overlapY < overlapX) {
							const push = (a.y < b.y ? -1 : 1) * overlapY * 0.5 * strength;
							a.vy += push;
							b.vy -= push;
						} else {
							const push = ((ax1 + ax2) / 2 < (bx1 + bx2) / 2 ? -1 : 1) * overlapX * 0.5 * strength;
							a.vx += push;
							b.vx -= push;
						}
					}
				}
			}
			force.initialize = (all) => (nodes = all);
			return force;
		}

		// A sub point is shown while any main node it belongs to is expanded.
		const isLinkVisible = (link) => link.main || expanded.has(link.a);
		const isNodeVisible = (node) => node.main || graph.links.some((link) => link.b === node.id && expanded.has(link.a));

		let linkSelection = linkLayer.selectAll('line');
		let nodeSelection = nodeLayer.selectAll('g');

		function toggle(node) {
			if (expanded.has(node.id)) expanded.delete(node.id);
			else expanded.add(node.id);
			update(node);
		}

		function update(origin) {
			expandedCount = expanded.size;
			const nodes = graph.nodes.filter(isNodeVisible);
			const visibleNodeIds = new Set(nodes.map((node) => node.id));
			// D3 forceLink mutates source/target from IDs into node objects. Give it
			// fresh link records for each update, and skip stale/dangling Firebase refs.
			const links = graph.links
				.filter(isLinkVisible)
				.filter((link) => visibleNodeIds.has(link.a) && visibleNodeIds.has(link.b))
				.map((link) => ({ ...link, source: link.a, target: link.b }));
			// Newly revealed sub points start on the node that was clicked and spread out from it.
			for (const node of nodes) {
				if (!node.main && !node.shown && origin) {
					node.x = origin.x + (Math.random() - 0.5) * 10;
					node.y = origin.y + (Math.random() - 0.5) * 10;
					node.vx = 0;
					node.vy = 0;
				}
			}
			for (const node of graph.nodes) node.shown = nodes.includes(node);

			linkSelection = linkLayer
				.selectAll('line')
				.data(links, (link) => link.key)
				.join('line')
				.attr('stroke', (link) => (link.main ? 'var(--color-primary-hover)' : 'var(--color-secondary)'))
				.attr('stroke-width', (link) => (link.main ? 1.6 : 1.1))
				.attr('stroke-opacity', 0.8);

			nodeSelection = nodeLayer
				.selectAll('g')
				.data(nodes, (node) => node.id)
				.join((enter) => {
					const group = enter.append('g').attr('class', (node) => (node.main ? 'main' : 'sub'));
					group
						.append('circle')
						.attr('r', radius)
						.attr('fill', (node) => (node.main ? ageColor(node.ageRange) : SUB_COLOR))
					.attr('stroke', 'var(--color-text-inverse)')
						.attr('stroke-width', 1.5);
					group
						.on('pointerenter', (event, node) => showHoverCard(event, node, graph))
						.on('pointermove', (event, node) => showHoverCard(event, node, graph))
						.on('pointerleave', () => (hoverCard = null));

					const main = group.filter((node) => node.main);
					main
						.attr('tabindex', 0)
						.attr('role', 'button')
						.style('cursor', 'pointer')
						.on('click', (_event, node) => toggle(node))
						.on('keydown', (event, node) => {
							if (event.key === 'Enter' || event.key === ' ') {
								event.preventDefault();
								toggle(node);
							}
						});
					main
						.append('text')
						.attr('class', 'toggle-sign')
						.attr('text-anchor', 'middle')
						.attr('dy', '0.35em')
						.attr('fill', 'var(--color-text-inverse)')
						.attr('font-size', 16)
						.attr('font-weight', 'bold')
						.attr('pointer-events', 'none');
					main
						.append('text')
						.text((node) => node.name)
						.attr('x', radius({ main: true }) + 5)
						.attr('dy', '0.35em')
						.attr('font-size', 13)
						.attr('fill', 'var(--color-text)')
						.attr('paint-order', 'stroke')
						.attr('stroke', 'var(--color-surface)')
						.attr('stroke-width', 4)
						.attr('stroke-linejoin', 'round')
						.attr('pointer-events', 'none');
					group.call(drag);
					return group;
				});

			// Expanded main nodes show "−" and a dark ring; collapsed ones show "+".
			nodeLayer
				.selectAll('g.main')
				.attr('aria-expanded', (node) => expanded.has(node.id))
				.attr('aria-label', (node) => `${expanded.has(node.id) ? 'Hide' : 'Show'} ${node.name}'s connections`)
				.call((group) => group.select('circle').attr('stroke', (node) => (expanded.has(node.id) ? 'var(--color-primary-hover)' : 'var(--color-text-inverse)')).attr('stroke-width', (node) => (expanded.has(node.id) ? 3 : 1.5)))
				.call((group) => group.select('.toggle-sign').text((node) => (expanded.has(node.id) ? '−' : '+')));

			simulation.nodes(nodes);
			simulation.force('link').links(links);
			simulation.alpha(origin ? 0.5 : 1).restart();
		}

		const drag = d3
			.drag()
			.on('start', (event, node) => {
				if (!event.active) simulation.alphaTarget(0.3).restart();
				node.fx = node.x;
				node.fy = node.y;
			})
			.on('drag', (event, node) => {
				node.fx = event.x;
				node.fy = event.y;
			})
			.on('end', (event, node) => {
				if (!event.active) simulation.alphaTarget(0);
				node.fx = null;
				node.fy = null;
			});

		simulation.on('tick', () => {
			// Keep circles and main-node labels inside the viewBox.
			for (const node of simulation.nodes()) {
				const r = radius(node);
				node.x = Math.max(r + 2, Math.min(width - r - labelWidth(node) - 2, node.x));
				node.y = Math.max(r + 2, Math.min(height - r - 2, node.y));
			}
			linkSelection
				.attr('x1', (link) => link.source.x)
				.attr('y1', (link) => link.source.y)
				.attr('x2', (link) => link.target.x)
				.attr('y2', (link) => link.target.y);
			nodeSelection.attr('transform', (node) => `translate(${node.x},${node.y})`);
		});

		collapseHandler = () => {
			expanded.clear();
			update();
		};
		update();
		return () => simulation.stop();
	});
</script>

<div class="network-chart">
	<div class="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs" role="group" aria-label="Network map legend">
		<strong class="font-semibold">Artist age range</strong>
		{#each ageRanges as ageRange (ageRange)}
			<span class="inline-flex items-center gap-1.5">
				<span class="size-3 rounded-full border border-white" style={`background-color: ${ageColor(ageRange)}`}></span>
				{ageRange}
			</span>
		{/each}
		<span class="inline-flex items-center gap-1.5">
			<span class="size-3 rounded-full border border-white" style={`background-color: ${SUB_COLOR}`}></span>
			Collaborator
		</span>
	</div>
	{#if hoverCard}
		<div class="hover-card" style:left="{hoverCard.x}px" style:top="{hoverCard.y}px" aria-hidden="true">
			<strong>{hoverCard.name}</strong>
			<span>{hoverCard.artisticPractice.join(', ')}</span>
			<span>{hoverCard.detail}</span>
		</div>
	{/if}
	{#if expandedCount > 0}
		<button class="hide-all" type="button" onclick={() => collapseAll()}>Hide all connections</button>
	{/if}
	<div bind:this={container}></div>
</div>

<style>
	.network-chart {
		position: relative;
		width: 100%;
		overflow: hidden;
	}
	.hide-all {
		position: absolute;
		top: 8px;
		right: 8px;
		padding: 6px 12px;
		border: 1px solid var(--color-text);
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
		font-size: 12px;
		cursor: pointer;
	}
	.hide-all:hover {
		background: var(--color-text);
		color: var(--color-surface);
	}
	.hover-card {
		position: absolute;
		z-index: 2;
		max-width: 220px;
		padding: 12px 14px;
		border: 1px solid var(--color-border);
		border-radius: 10px;
		background: var(--color-text-inverse);
		box-shadow: 0 8px 24px color-mix(in srgb, var(--color-text) 14%, transparent);
		pointer-events: none;
	}
	.hover-card strong, .hover-card span { display: block; }
	.hover-card strong { color: var(--color-text); }
	.hover-card span { margin-top: 5px; font-size: 11px; color: var(--color-text-muted); }
	.network-chart :global(g.main:focus-visible circle) {
		outline: none;
		stroke: var(--color-primary-hover);
		stroke-width: 3;
	}
	.network-chart :global(g.main:focus) {
		outline: none;
	}
</style>
