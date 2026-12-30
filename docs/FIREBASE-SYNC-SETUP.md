# AndCode v1.27.2 · Connect your PC and iPhone

This guide uses the Firebase console, your existing GitHub repository and the installed AndCode app. You can keep studying locally if you leave sync off. No local development tools are needed.

Already linked in v1.20.0 or a later release? Keep your existing Firebase project, account and rules. Export backups, then follow step 4 only. The update keeps the same sync metadata and signed-in account.

## 1. Save a separate backup from each device

1. Open AndCode on each device where you have progress. Finish timed tests and pause lessons, practice and review.
2. Go to **Settings → Local data → Export full backup**. Confirm that each JSON file downloaded. Keep both in a private folder with distinct names such as PC and iPhone.
3. Keep using your existing browser profile and installed iPhone app. Leave their site data intact. If there are several copies of the app, back up the one you actually study in.

## 2. Create one personal sign-in

1. Open the [AndCode Firebase project](https://console.firebase.google.com/project/andcode-39537/overview). Verify the project ID is **andcode-39537**. Leave your Japanese study app and its Firebase project alone.
2. In **Project settings → General → Your apps**, check for a Web app. If needed, register one in this project using the Web icon. Keep the existing Hosting site. Skip the SDK installation instructions because the package includes the client.
3. Open **Build → Authentication**. Start Authentication if needed. Under **Sign-in method**, enable **Email/Password** and save. Use password sign-in, leaving email-link sign-in optional and unused.
4. Under **Users**, use **Add user** to create your private AndCode login, or use your existing personal email/password user in this project. Choose a unique password. This is a study-app login. Never enter your Google administrator password in AndCode.
5. Copy the **User UID** for that account. It is different from your email, project ID, Web app ID and API key. Use the same account on both devices.

## 3. Protect your Firestore database

1. Open **Build → Firestore Database**. If the default database already exists, use it. Otherwise create a **Standard edition** database with the ID **(default)**, choose a suitable location carefully, and use **Production mode**. The app uses this one database. It does not need Cloud Functions, Storage or a second database. If a billing upgrade is offered, you can stop and continue using AndCode locally. Check [Firebase usage and quotas](https://firebase.google.com/docs/firestore/quotas) in your own project.
2. Open the **Rules** tab. Save a copy of any existing rules before editing. The supplied file assumes a dedicated personal AndCode database. If you already use the database for other apps, preserve their restrictions and integrate only the AndCode functions and collection match into the existing document scope. **Do not leave broad test-mode access in place.** An overlapping allow rule can grant access even when the owner rule rejects it.
3. In the extracted AndCode folder open **firestore.rules** as text. For a dedicated database, copy its entire contents into the Rules editor. Replace **REPLACE_WITH_YOUR_FIREBASE_AUTH_UID** in the console with the exact UID from step 2. Keep the single quotes. Leave the template in the source ZIP and GitHub unchanged.
4. Select **Publish**. The rules allow only this UID to access the matching personal sync documents. They reject unapproved accounts, collection listing and malformed document fields. No manual collection creation is needed.

**Keep credentials private.** Never upload your password, tokens, service account JSON or private keys to GitHub. AndCode reads the public Web app configuration from Firebase Hosting. The hosted app has no account-creation button.

## 4. Update your existing site

1. Upload the **contents** of the extracted AndCode folder to the root of your existing GitHub repository. Include the new src/sync files, updated pages, other source, scripts, tests and both package files. Preserve directories and check that the upload includes every file. If GitHub limits the upload, use smaller groups and keep the source paths intact. The included dist folder is a reference build, and your workflow rebuilds it.
2. Keep the existing deployment workflow in .github/workflows and its secrets. Commit the update as usual and check **Actions** until the build and Hosting deployment succeed. Hosting deployment does not publish the Firestore rules.
3. Open [AndCode](https://andcode-39537.web.app) on both devices and accept the update banner. Confirm **Settings → About AndCode** shows **1.27.2**. Close old tabs if the database upgrade is waiting.

## 5. Connect one device at a time

1. Start with the device holding your most complete history. Open **Settings → Cloud account → Manage cloud account** or the Cloud account icon. If prompted, pause active study. Choose **Sign in and preview** with the personal login you created.
2. Compare the **Device** and **Cloud** counts. An empty cloud is expected on the first setup. Choose **Enable sync and merge** and wait for **Synced**.
3. Open the second device and sign in with the same login. Review both columns. Independent records are combined and matching attempts are counted once. For conflicts, save the device and cloud copies before choosing a preferred version. This choice applies to all listed conflicts. Confirm and wait for **Synced**.
4. Return to the first device; it automatically checks for contributions from the second device. Verify a goal, bookmark, saved lesson or result you recognize.

## When you change devices

Once linked, study lessons, practice and review normally. AndCode saves local changes and uploads a resumable paused checkpoint while you study. Switching away automatically pauses untimed sessions and attempts to upload remaining progress. Open or return to the other device; it checks for updates automatically. An already-visible device also checks the cloud head roughly every five seconds. While a foreground refresh is pending, study controls stay locked and show Checking cloud… until the newest cloud request finishes. Resume the latest synced session. **Pause and exit** and **Sync now** are optional fallbacks. For a confirmed transfer, wait for the cloud icon with a green check (**Checkpoint synced** or **Synced**) before switching. Use one device at a time. When disconnected, keep working on the same device until it reconnects and finishes syncing. iOS can suspend a PWA before the final network transfer, so the other device can only retrieve the last successfully uploaded checkpoint.

Running timed tests stay on their original device. Submit there, or reopen the original app after the deadline so it can finalize the result. Unrecorded Lab work and appearance preferences stay local. Full backups remain useful because the cloud holds the current merged copy. The optional learning-evaluation journal is device-local; export its separate JSON report from Progress → Learning evaluation on each device. A full restore replaces local data and turns off automatic sync. Reconnecting will offer a new merge with the existing cloud copy.

For physical device validation after updating, follow [the PC/iPhone checklist](DEVICE-VALIDATION-CHECKLIST.md).

## If a check fails

| What you see | What to do |
| --- | --- |
| Sign-in fails | Check the user, password and Email/Password provider in the AndCode project. If needed use the console to reset the study account password. |
| Hosting or Web app message | Check the [public Hosting configuration](https://andcode-39537.web.app/__/firebase/init.json) for projectId, appId and apiKey. Use the existing HTTPS site. Local preview and GitHub Pages do not supply this endpoint. |
| Access denied | Verify the database is (default), the rules were published and the quoted UID exactly matches the signed-in user. Keep the owner restriction in place. |
| Waiting for exam | Finish the timed test on its original device. |
| Checkpoint pending | Untimed study is saved locally; wait for the cloud icon with a green check or use Pause and exit if necessary. |
| Data changed during sync | Stop editing on the other device, select Sync now and review the latest copies. |
| Missing or invalid cloud copy | Export a full backup on each device first. Check the project, rules and app version. Avoid deleting any cloud or browser data. |
| Offline or changes pending | Keep the app open in the foreground, restore connectivity; sync retries automatically while open. Use Sync now if needed. Check the last successful sync time. |

**Turn off and sign out** stops that device and retains its local records and last merge checkpoint. It leaves the cloud copy for your other device. This personal app is suitable for your own trusted browser profiles. Keep regular private backups.

[Hosting configuration](https://firebase.google.com/docs/hosting/reserved-urls) · [Email and password accounts](https://firebase.google.com/docs/auth/web/password-auth) · [Rules and authentication](https://firebase.google.com/docs/firestore/security/rules-conditions)

Feedback journal notes are not synced and are not part of a full study backup. Export a separate feedback backup from each device under Progress → Learning evaluation; v1.27.0 can merge notes from that file or a prior evaluation report without changing study or Firebase records.
