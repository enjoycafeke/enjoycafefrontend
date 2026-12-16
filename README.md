# Enjoy Café website source

Extract the ZIP to F:\ and open F:\EnjoyCafe\START.cmd on Windows with Node.js installed.
Alternatively run npm start here and visit http://127.0.0.1:8085/ in a browser.
No npm install or build is required. Opening index.html directly will not resolve the site-root paths.

## Edit the site

- dist/app.js controls filtering, favourites, bags, photo discovery and poster behaviour.
- dist/style.css controls typography and layout. Fonts and their licences are included.
- dist/karen/menu.js and dist/haile/menu.js contain each branch's menu. Keep item IDs stable. Each f path starts at dist. Empty price arrays disable ordering. The two-price option currently labels the variants Small and Double.
- home.html and branch.html are page templates. branches.json controls the branch list and featured item IDs.
- After changing templates, menus or branches, run python generate.py with Python 3.9+ in this folder. It rebuilds dist/index.html and each branch index.html. Direct edits to those generated pages will be overwritten.
- For another branch, create dist/<slug>/menu.js and its images, add the matching entry in branches.json, then run the generator. Use only trusted menu data and HTML-safe text.

## Operations

Use Node 24 or later. Start with START.cmd or npm start. Open http://127.0.0.1:8085/admin and enter your name. This temporary local mode does not authenticate staff. Anyone on this machine can enter any name. Use only on a trusted private computer. Staff keys are inactive and no new passwords are generated. Never expose the local server through a tunnel or proxy.

Run npm test for local checks in a separate temporary database. The tests never send money or contact a courier.

Orders and feedback are saved in private/cafe.sqlite. Stop the server before copying the private folder for a backup. Keep it outside any published directory. Do not distribute it with the source. Use the same browser and address to reopen My orders. Changing between localhost and 127.0.0.1 changes browser storage.

See OPERATIONS.md for staff access, preparation, payments and handoffs. Keep the dashboard in view for automatic updates. The café arranges the rider directly.

Receipts count staff-confirmed payments on the date confirmed and include delivery charges. Orders and units exclude cancelled orders. Nairobi dates are used. Most viewed counts dish details opened in the last seven days. Taste prompts are tracked separately. Activity expires after 90 days. Counts are interactions, not unique customers. The branch filter applies throughout. The daily chart shows up to the last 14 days. The activity list shows the latest 150 events.

## Optional settings

On first start the server creates private/settings.json. Stop the server, edit the values inside the quotes and restart. Keep the file valid JSON.

- Set mpesaInstructions to verified business payment instructions. Guests pay separately and enter a transaction reference. Staff must independently verify receipt and amount in the merchant account. This does not initiate an STK push or automatically settle funds. Leave blank for payment in person.
- Set googleClientId to the web application client ID from Google Cloud. Register the exact website origin including port as an authorized JavaScript origin. For local development use http://localhost:8085 and visit that address. No Google client secret belongs in browser code. The server needs outbound HTTPS to Google for public verification keys. Guest feedback is available without login. Verified Google ratings replace the previous rating for that account and branch. These are internal café ratings.
- Environment variables GOOGLE_CLIENT_ID and MPESA_INSTRUCTIONS override the corresponding settings.

## Hosting and privacy

Netlify serves the public menu only. Connect the GitHub repository and main branch with the base directory at repository root. netlify.toml runs npm run build and publishes netlify-public. Leave the Netlify settings at their repository defaults. Do not publish dist or the project root. The generated directory is intentionally ignored by Git. Netlify rebuilds it with each connected branch deployment. No server, database, passwords, or API variables are required for this build.

Enable form detection in Netlify Forms before deploying. Confirm cafe-orders appears under Forms and test a request before taking orders. Configure staff notifications and monitor submissions and spam. The public checkout collects order requests and contact details through Netlify Forms. Staff must verify prices against the branch menu and confirm availability and delivery charges with each customer. Form totals are customer-submitted and are not proof of payment. Do not enter card or account credentials. Payment is in person. The local admin database is separate and does not import these requests. Favourites and points stay in each browser. Local npm start still runs the full application, using separate local data. A future hosted API and authenticated admin service are required for online operations. A separate URL alone provides no access control. Keep the GitHub repository private if its source code should not be public.

Run npm run regenerate after editing templates. Then run npm run build and commit the updated dist menu sources. The deployment tests reject missing menu images and unexpected API calls.
