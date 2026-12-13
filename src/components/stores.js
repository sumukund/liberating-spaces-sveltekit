import { writable } from 'svelte/store';

// Shared map/list state. List owns the collection and current chapter; Map observes it.
export const activePlaces = writable([]);
export const mapDataError = writable('');
export const selectedPlace = writable(null);
export const focusPlace = writable(null);
export const activeChapter = writable(0);
// The current year is selected by default so new form submissions are visible;
// map features without a known year always remain visible.
export const currentYear = new Date().getFullYear();
export const activeYear = writable(currentYear);
