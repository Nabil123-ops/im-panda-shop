# Cloudflare storage for Im Panda Shop

The production Worker uses STORE_BACKEND=d1 with DB bound to im-panda-shop-db and IMAGES bound to the private im-panda-shop-images R2 bucket. Both migrations were applied through the D1 console. Do not apply them twice. The optional d1-catalog mode supports catalog reads and draft editing without a bucket, with uploads disabled. The development server without bindings keeps the original provider. No cloud resources are created by building or testing this repository. No provider credentials belong in Git or in a VITE_ variable.

## Prepare an offline copy

1. Export the original categories, products and user_roles tables as JSON arrays, with all columns, including IDs and timestamps. Include drafts. Name the files categories.json, products.json and user_roles.json. Copy the private product-images bucket into a product-images folder beside the JSON files. Keep this directory outside the repository and the public web root.
2. Run the following from the project root with dependencies installed and Node 24. Choose a new private output directory.

   ```sh
   node cloudflare/prepare-import.mjs /private/export /private/staged
   ```

3. Check the reported counts against the original. The script stages only referenced images and generates insert-only SQL. It rejects incomplete references, duplicate IDs, invalid products and an empty administrator list. Preserve a full backup, including any unused images. If the source is empty, skip the import and provision the owner separately.

## Full migration or recovery on a fresh database

- Use the existing Nitro cloudflare-module build, with nodejs_compat. The generated Worker uses ASSETS for the frontend. Add a D1 binding named DB and a private R2 bucket binding named IMAGES to that Worker. Keep public bucket access disabled.
- Apply cloudflare/migrations/0001_catalog.sql to an empty D1 database. Import the staged catalog.sql once. Copy the contents of staged/images to the bucket root with filenames unchanged. Check all counts and keys before switching. If an import fails, use a fresh staging database.
- Apply cloudflare/migrations/0002_studio.sql once. The D1 deployment uses its own single-owner sign-in at /admin. The legacy provider is only used outside D1. Associate the verified shop owner with a studio_accounts row and a matching admin user_roles row by UUID. Roles alone do not create login credentials.
- For initial setup, generate a 16-byte random salt as 32 lowercase hexadecimal characters. Derive 32 bytes with PBKDF2-HMAC-SHA256 using 600000 iterations and UTF-8 for both the password and salt string. Encode the derived bytes as lowercase hex. Hash this string with SHA-256 and store the lowercase hex digest as verifier. Never store or log the password or derived intermediate value. Use Change password in the dashboard to invalidate all sessions. Do not copy authentication tables or secrets into source control.
- Set the server variable STORE_BACKEND to d1 only after both bindings are available. The server fails closed on partial D1 setup. Test owner sign-in, draft uploads, publication, search, editing, unpublishing, category removal and WhatsApp order links on staging. Confirm anonymous requests to /api/images/<draft-key> return 404. TanStack server functions handle validated writes and uploads. Artwork and fonts ship with the frontend.
- Freeze catalog writes for the final snapshot and verify counts again before enabling writes. There is no dual write. Revert STORE_BACKEND to supabase with the original credentials to roll back, reconciling any newer writes first. Deleting products leaves their private images intact for recovery and shared references.

## Store operations

Set the public WhatsApp order number including its country code on the admin overview. The first owner save creates the single-row shop_checkout table in D1. An empty number pauses orders. Preserve this table in database backups. Only the customer can send the order in WhatsApp. The old product checkout_url column is retained for data compatibility.

New product uploads store the original under originals/ and a browser-generated watermarked preview at the bucket root. Keep the bucket private. Uploaded previews are static, including for animated images. Re-upload older product photos in the product editor to add a watermark. Back up both versions. Fetch metadata discourages external embedding and direct navigation but cannot prevent someone saving visible pixels or taking a screenshot.
