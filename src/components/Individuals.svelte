<script>
	import { onMount } from 'svelte';
	import PeopleGraph from './PeopleGraph.svelte';
	import { watchPeopleSubmissions } from '../lib/firebasePeople.js';

	let people = $state([]);
	let connectionError = $state('');

	onMount(() =>
		watchPeopleSubmissions(
			(submissions) => {
				people = submissions;
				connectionError = '';
			},
			(error) => {
				connectionError = error;
			}
		)
	);
</script>

{#if connectionError}
<p class="connection-status" role="status">{connectionError}</p>
{/if}

{#if people.length === 0 && !connectionError}
	<p class="connection-status">No people submissions yet.</p>
{:else if people.length > 0}
	{#key people}
		<PeopleGraph {people} />
	{/key}
{/if}

<style>
	.connection-status { margin: 8px 0; color: var(--color-text-muted); font-size: 13px; }
</style>
