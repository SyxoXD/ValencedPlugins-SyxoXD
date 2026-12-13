# SyxoXD's Valenced Plugins

A curated collection of plugins for [Valenced](https://github.com/Valenced/valenced), maintained by **SyxoXD**.

## Profile Vault

Profile Vault adds **Copy Profile** to other users' profiles and **My Profile Backup** to your own profile.

- Select individual fields before copying.
- Copy as readable text or structured JSON.
- Save a local snapshot of your original profile.
- Restore the saved values to your clipboard for manual reapplication.
- No token collection, webhook forwarding or third-party analytics.

### Install from the repository

1. Open Valenced → **Settings → Valenced → Plugins**.
2. Tap the settings gear next to Plugins and choose **Add repository**.
3. Add this index URL:

   `https://syxoxd.github.io/ValencedPlugins-SyxoXD/index.json`

4. Refresh or browse repositories.
5. Install **Profile Vault**, then enable it in the plugin list.

The repository URL becomes available after the first successful GitHub Actions publish and after GitHub Pages is enabled for the `gh-pages` branch.

### Install from a built ZIP

The source project ZIP is not the installable plugin ZIP. GitHub Actions builds the plugin and publishes a workflow artifact named **valenced-plugin-zips**. Download the artifact ZIP from the latest successful Actions run, extract it, then transfer:

`com.syxo.profile-vault@1.0.1.zip`

to your Android device.

In Valenced, open **Settings → Valenced → Plugins → settings gear → Advanced → Install from file**, select the plugin ZIP, confirm, and enable Profile Vault.

### What the plugin copies

Display name, username, user ID, profile link, About Me, pronouns, avatar URL, banner URL, accent colour, profile theme colours, badges and avatar decoration URL, when available.

Image fields copy public CDN URLs, not raw image files. Open the URL to save the image, then select it manually in your profile editor.

### Original profile backup

Open your own profile → **My Profile Backup** → **Save my original profile**. Later, choose **Restore original profile** to copy the saved values to your clipboard.

**Restoration is manual.** Valenced exposes local plugin storage and clipboard APIs, but no supported API for editing your Discord profile. Text values can be pasted into Discord's profile editor; avatar and banner images must be saved and selected manually. The backup stays on the device where it was created.

## Development

Requirements: Bun, Node.js 22+, Git and the Valenced plugin toolchain.

```sh
bun install
bun run lint:types
bun run build
node scripts/package-js-plugins.mjs
```

The installable ZIP is generated under `build/dist/`. GitHub Actions performs the same build on every push to `main`, uploads the ZIP as an artifact, and publishes the repository index to GitHub Pages.

## Credits

- **SyxoXD** — project owner and maintainer.
- **OpenAI ChatGPT** — implementation and documentation assistance.
- **Valenced** — plugin API, SDK and official plugin template.
- API patterns were cross-checked against public Valenced community examples, including Selectable Bios and Link Alert Copy. Those projects retain their original authorship and licences; Profile Vault is an independent implementation.

## License

Original code in this repository is licensed under the MIT License. See [LICENSE](LICENSE).
