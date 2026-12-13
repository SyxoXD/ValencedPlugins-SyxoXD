# Security

Please report security concerns privately to the repository owner through GitHub's security reporting feature where available.

Profile Vault is designed to read profile information available to the logged-in Discord client, use Discord's in-app profile lookup endpoint, store the user's own backup in Valenced's local plugin JSON storage, and copy selected values through Valenced's clipboard API.

It does not intentionally read Discord tokens, export authorization headers, send profile data to third-party services, or apply another user's identity to the current account. Avatar and banner fields are public CDN URLs. Review plugin source before installing.
