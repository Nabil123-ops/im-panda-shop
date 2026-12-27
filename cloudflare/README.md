# Optional D1 and R2 cutover

The default build continues to use the existing catalog. No cloud resources are created by building or testing this repository. No provider credentials belong in Git or in a VITE_ variable.

## Prepare an offline copy

1. Export the original categories, products and user_roles tables as JSON arrays, with all columns, including IDs and timestamps. Include drafts. Name the files categories.json, products.json and user_roles.json. Copy the private product-images bucket into a product-images folder beside the JSON files. Keep this directory outside the repository and the public web root.
2. Run the following from the project root with dependencies installed and Node 24. Choose a new private output directory.

   ```sh
   node cloudflare/prepare-import.mjs /private/export /private/staged
   ```

3. Check the reported counts against the original. The script stages only referenced images and generates insert-only SQL. It rejects incomplete references, duplicate IDs, invalid products and an empty administrator list. Preserve a full backup, including any unused images. If the source is entirely empty, create the schema separately and provision a verified owner's user_roles record using their existing authentication UUID.

## When deployment is authorized

- Use the existing Nitro cloudflare-module build, with nodejs_compat. The generated Worker uses ASSETS for the frontend. Add a D1 binding named DB and a private R2 bucket binding named IMAGES to that Worker. Keep public bucket access disabled.
- Apply cloudflare/migrations/0001_catalog.sql to an empty D1 database. Import the staged catalog.sql once. Copy the contents of staged/images to the bucket root with filenames unchanged. Check all counts and keys before switching. If an import fails, use a fresh staging database.
- Keep the existing Lovable Auth provider and callback routes. Configure LOVABLE_AUTH_TENANT_ID, LOVABLE_AUTH_CLIENT_ID, LOVABLE_AUTH_CLIENT_SECRET, LOVABLE_AUTH_SECRET and LOVABLE_AUTH_BASE_URL for the intended origin using server settings. Register the origin with the provider. Authenticated user IDs must match the imported admin roles. Credentials and sessions are never exported to D1.
- Set the server variable STORE_BACKEND to d1 only after both bindings are available. The server fails closed on partial D1 setup. Test owner sign-in, draft uploads, publication, search, editing, unpublishing, category removal and checkout redirects on staging. Confirm anonymous requests to /api/images/<draft-key> return 404. TanStack server functions handle validated writes and uploads. Artwork and fonts ship with the frontend.
- Freeze catalog writes for the final snapshot and verify counts again before enabling writes. There is no dual write. Revert STORE_BACKEND to supabase with the original credentials to roll back, reconciling any newer writes first. Deleting products leaves their private images intact for recovery and shared references.
