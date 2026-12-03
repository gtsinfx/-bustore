# Firebase Hosting + Cloud Run

The static React build is served from the Firebase Hosting site
`gen-lang-client-0533913003`. Hosting forwards `/api/**` requests to the
`bu-store-api` Cloud Run service in `asia-southeast1`, so the Gemini, USB Sync,
SSE, and installer endpoints continue to use the Express backend.

## One-time Google Cloud setup

1. Enable Cloud Run, Cloud Build, Artifact Registry, Secret Manager, and Firebase
   Hosting APIs for project `gen-lang-client-0533913003`. Cloud Run source deploys
   require an active billing account.
2. Create a Secret Manager secret named `GEMINI_API_KEY` and add the Gemini API
   key as a secret version. Do not put the key in this repository or in GitHub
   Actions variables.
3. Create a Cloud Run runtime service account and grant it
   `roles/secretmanager.secretAccessor` on the `GEMINI_API_KEY` secret.
4. Configure GitHub Actions Workload Identity Federation for
   `gtsinfx/bu-store`. The deploy service account needs permission to deploy
   Cloud Run, build source, impersonate the runtime service account, and deploy
   Firebase Hosting. Restrict the identity provider condition to this repository.
5. Add these repository **variables** in GitHub Settings → Secrets and variables
   → Actions → Variables:
   - `GCP_WORKLOAD_IDENTITY_PROVIDER`: full provider resource name
     (`projects/.../locations/global/workloadIdentityPools/.../providers/...`)
   - `GCP_DEPLOY_SERVICE_ACCOUNT`: deploy service account email
   - `GCP_RUN_SERVICE_ACCOUNT`: Cloud Run runtime service account email

## Deploy

After the one-time setup, start the workflow with **Actions → Deploy Firebase
Hosting and Cloud Run → Run workflow**. It builds the frontend and backend,
deploys the API service first, then publishes `dist/` to Firebase Hosting. The
workflow is manual to avoid deploying publicly before its credentials and API
secret are configured.

The Cloud Run service is limited to one instance because USB Sync sessions are
held in memory. The API is publicly reachable through the Hosting rewrite; set
appropriate Gemini API quotas and billing alerts before enabling deployment.

To deploy manually, use an authenticated Firebase CLI and Google Cloud SDK:

```bash
npm ci
npm run lint
npm run build
gcloud run deploy bu-store-api \
  --project gen-lang-client-0533913003 \
  --region asia-southeast1 \
  --source . \
  --allow-unauthenticated \
  --max 1 \
  --service-account "$GCP_RUN_SERVICE_ACCOUNT" \
  --set-env-vars NODE_ENV=production \
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest \
  --timeout 3600
npx --yes firebase-tools@15.38.0 deploy \
  --only hosting \
  --project gen-lang-client-0533913003 \
  --non-interactive
```
