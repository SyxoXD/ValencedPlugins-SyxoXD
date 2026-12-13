# Profile Vault

Adds **Copy Profile** to other users' Discord profiles and **My Profile Backup** to your own profile.

## Copy a profile
1. Open a user's profile.
2. Tap **Copy Profile**.
3. Select the fields you want and choose **Copy text** or **Copy JSON**.

Available fields include display name, username, user ID, profile link, About Me, pronouns, avatar URL, banner URL, accent colour, profile theme colours, badges and avatar decoration URL (when Discord exposes them).

## Save and restore your own profile
1. Open your own profile and tap **My Profile Backup**.
2. Choose **Save my original profile** before changing anything.
3. Later, choose **Restore original profile** to copy the saved values to your clipboard.
4. Paste text values into Discord's profile editor. Save avatar/banner images from the copied URLs and select them manually.

The backup is stored locally on this device. It does not sync to other devices. Valenced does not expose a supported profile-edit API, so restoration is manual rather than an automatic account change.

## Privacy
- No Discord token or authorization header is read or exported.
- No profile data is sent to a plugin-author server, webhook or analytics service.
- The profile lookup uses Discord's in-app HTTP module.
- Some fields may be unavailable for private, restricted or incomplete profiles.

## Install
Build the project, then install `build/dist/com.syxo.profile-vault@1.0.1.zip` in Valenced through **Settings → Valenced → Plugins → settings gear → Advanced → Install from file**. Enable the plugin after installation.
