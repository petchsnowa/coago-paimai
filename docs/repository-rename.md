# Coago repository rename: Paimai

- GitHub repository ID stays `1207093421`; owner stays `petchsnowa`. Keep existing environment, secrets, repository visibility, DNS, LINE callback, database and Worker bindings unchanged.
- Merge and verify this workflow-only compatibility change before renaming `coago-ride` to `coago-paimai`. Existing workflow conditions still require their original branch, event and environment. Do not dispatch a production write just to check the new repository name.
- Preserve the deployed Worker owner markers `petchsnowa/coago-ride:production` and `petchsnowa/coago-ride:line-login-test`; they are configuration identities, not navigational links. Do not change them as part of the rename.
- After renaming verify the stable ID, CI, environment settings, integrations that refer to the full path, and live read-only homepage/health. Update clone URLs and don't recreate the old repository name.
- RideKoDai work belongs in `coago-ridekodai`; the current Coago homepage and demonstration remain intact until a separately verified service can replace the demo link. Munwap uses its private existing project and is not published by this change.
