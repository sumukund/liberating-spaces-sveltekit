// Firebase Realtime Database streams updates using Server-Sent Events.
// Both settings are browser-visible because the network is rendered client-side;
// database rules must restrict reads to the intended public submissions data.
const databaseUrl = (import.meta.env.FIREBASE_DB_URL ?? '').replace(/\/$/, '');
const authToken = import.meta.env.DATABASE_SECRET ?? '';

function asList(value) {
	if (Array.isArray(value)) return value.filter((item) => typeof item === 'string' && item.trim());
	if (value && typeof value === 'object')
		return Object.values(value).filter((item) => typeof item === 'string' && item.trim());
	return [];
}

function toPeople(data) {
	if (!data || typeof data !== 'object') return [];
	return Object.entries(data)
		.filter(([, entry]) => entry && typeof entry === 'object')
		.map(([id, entry]) => ({
			id: `firebase-${id}`,
			name: typeof entry.name === 'string' && entry.name.trim() ? entry.name.trim() : 'Anonymous',
			top8: asList(entry.collaborators),
			artisticPractice: asList(entry.artisticPractice),
			ageRange: typeof entry.ageRange === 'string' ? entry.ageRange : ''
		}));
}

function setAtPath(root, path, value) {
	const parts = path.split('/').filter(Boolean);
	if (!parts.length) return value;
	let parent = root;
	for (const part of parts.slice(0, -1)) {
		if (!parent[part] || typeof parent[part] !== 'object') parent[part] = {};
		parent = parent[part];
	}
	const key = parts.at(-1);
	if (value === null) delete parent[key];
	else parent[key] = value;
	return root;
}

/** Subscribe to the submissions path and return an unsubscribe function. */
export function watchPeopleSubmissions(onData, onError = () => {}) {
	if (!databaseUrl || !authToken) {
		onError('Firebase people data is not configured.');
		return () => {};
	}

	const url = new URL(`${databaseUrl}/submissions.json`);
	url.searchParams.set('auth', authToken);
	url.searchParams.set('print', 'silent');
	const events = new EventSource(url);
	let data = {};
	let receivedInitialValue = false;

	const handleUpdate = (event) => {
		try {
			const update = JSON.parse(event.data);
			if (event.type === 'put') {
				data = setAtPath(data, update.path ?? '/', update.data);
			} else if (event.type === 'patch') {
				for (const [path, value] of Object.entries(update.data ?? {})) {
					data = setAtPath(data, `${update.path ?? ''}/${path}`, value);
				}
			}
			receivedInitialValue = true;
			onData(toPeople(data));
		} catch {
			onError('Firebase sent an unreadable people update.');
		}
	};

	events.addEventListener('put', handleUpdate);
	events.addEventListener('patch', handleUpdate);
	events.onerror = () => {
		if (!receivedInitialValue)
			onError(
				'Could not connect to Firebase submissions. Check the database URL, token, and read rules.'
			);
	};

	return () => events.close();
}
