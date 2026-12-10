# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv@1.1.1 create --template minimal --types ts --add prettier eslint playwright="demo:yes" tailwindcss="plugins:typography,forms" --install npm liberating-spaces
```

## Adding features

Add features to your project with `sv add`:

```sh
npx sv add
```

For example, to add Tailwind CSS:

```sh
npx sv add tailwindcss
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

## Mapbox setup

Copy `.env.example` to `.env` and set `MAPBOX_API_KEY` for address lookups.

## Google Form responses on the map

All new map data comes through the project's Google Form and its linked Google Sheet (code: `src/lib/googleSheet.js`).

1. In the Google Form, open **Responses → Link to Sheets** to create the responses sheet.
2. Make the sheet readable by the site, using one of these:
   - **Share → General access → Anyone with the link (Viewer)**, then use the sheet's normal link. New submissions appear within about 30 seconds.
   - **File → Share → Publish to web**, choose the "Form Responses 1" sheet and **CSV**, then use that link. Google only refreshes published copies every few minutes.
3. In `.env`, set `GOOGLE_SHEET_URL` to that link and `GOOGLE_FORM_URL` to the form's public link (it powers the "Add a place to the map" buttons). Restart the dev server.

The site re-reads the sheet every 30 seconds, and again whenever the browser tab is reopened. Form questions are matched to map fields by their wording (case-insensitive):

| Map field            | Question wording that matches                                                                                                                                                                                                             |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name                 | "Name", "Title", "Name of the place"                                                                                                                                                                                                      |
| Type                 | contains "type" or "category". Use the map's existing values as choices: Mural, Installation, Performance, Event, Art Organization, Gallery, Cultural Organization, Community Center, Exhibition, Sculpture, Entertainment, Market, Store |
| Address              | contains "address", "location", or "where"                                                                                                                                                                                                |
| Year                 | contains "year" or "when" (the first four-digit year in the answer is used)                                                                                                                                                               |
| Description          | contains "describe", "about", or "tell us"                                                                                                                                                                                                |
| Artist               | contains "artist" or "creator"                                                                                                                                                                                                            |
| Latitude / Longitude | optional. When blank, the address is looked up with Mapbox geocoding.                                                                                                                                                                     |

A row is skipped (with a console warning) if it has no coordinates and Mapbox can't find its address. With the shared-link option, Google drops answers whose type doesn't match the rest of the column (for example "around 2019" in a column of years), so use number validation on the Year question.

**Privacy:** anyone can read a shared or published sheet. Don't collect email addresses or other personal information in this form. Columns such as Timestamp, Email, and "Your name" are never shown on the map, but they can still be read from the sheet itself.

## Live people network

The People graph reads the Firebase Realtime Database `submissions` path. Set `FIREBASE_DB_URL` to the database URL and `DATABASE_SECRET` to the token accepted by the database rules in `.env`, then restart the dev server. The stream updates in real time when a form response is added or edited. Each submission's `name` is a person node and each value in `collaborators` creates a link. Collaborator names that also have submissions connect to those person nodes.

These `VITE_` values are included in the browser bundle. Use a read-only token and database rules that permit reads only for the intended public data. Do not put an administrative credential or database secret in these settings.

Timeline entries are in `src/components/timeline-data.js`. Add entries using the same `date`, `label`, and `description` fields.

## Convert the map CSV to GeoJSON

The source spreadsheet export is `src/lib/assets/updated lakestalignment.csv`. After adding or editing rows, regenerate GeoJSON with:

```sh
npm run csv-to-geojson -- "src/lib/assets/lsa.csv" "src/lib/assets/Lake Street Art Map.geojson"
```

The converter reads the `properties.*` fields and `geometry.longitude` / `geometry.latitude` columns, writing coordinates in GeoJSON order (`[longitude, latitude]`). Rows without valid coordinates are skipped and reported. You can provide any CSV and output path; when the output path is omitted, it writes a `.geojson` file next to the CSV. The conversion helper is also exported as `csvToGeoJson` from `scripts/csv-to-geojson.js` for reuse in Node code.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.
