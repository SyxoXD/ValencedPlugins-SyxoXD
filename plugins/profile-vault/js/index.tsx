import { ActionSheetActionCreators, ToastActionCreators } from '@valenced/discord/actions'
import { Design } from '@valenced/discord/design'
import { Stores } from '@valenced/discord/flux'
import { Clipboard } from '@valenced/externals/react-native-clipboard'
import type { JsonStorage } from '@valenced/json-storage'
import { getModules, lookupModule } from '@valenced/modules/finders'
import { withName, withProps } from '@valenced/modules/finders/filters'
import { instead } from '@valenced/patcher'
import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator } from 'react-native'

type RecordLike = Record<string, any>
type FieldKey =
  | 'displayName' | 'username' | 'userId' | 'profileLink' | 'bio'
  | 'pronouns' | 'avatarUrl' | 'bannerUrl' | 'accentColor'
  | 'themeColors' | 'badges' | 'avatarDecoration'

interface ProfileField {
  key: FieldKey
  label: string
  value: string
  description: string
}
interface Snapshot {
  name: string
  fields: ProfileField[]
  warning?: string
}
interface SavedSnapshot extends Snapshot {
  savedAt: number
}
interface VaultStorage {
  originalProfile?: SavedSnapshot
}
interface HttpModule {
  HTTP: { get(options: { url: string }): Promise<{ body?: unknown }> }
}
interface UserStore {
  getUser(id: string): RecordLike | undefined
  getCurrentUser(): RecordLike | undefined
}

let vaultStorage: JsonStorage<VaultStorage> | undefined

const {
  ActionSheet, BottomSheetTitleHeader, Button, Stack,
  TableRowGroup, TableSwitchRow, Text,
} = Design

const SHEET_KEY = 'SYXO_PROFILE_VAULT'
const SNOWFLAKE = /^\d{17,20}$/
const CDN = 'https://cdn.discordapp.com'

function record(value: unknown): RecordLike {
  return typeof value === 'object' && value !== null ? value as RecordLike : {}
}
function firstString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return ''
}
function color(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return '#' + Math.max(0, value).toString(16).padStart(6, '0').slice(-6).toUpperCase()
  }
  if (typeof value === 'string') {
    const v = value.trim()
    if (/^#[\da-f]{6}$/i.test(v)) return v.toUpperCase()
    if (/^\d+$/.test(v)) return '#' + Number(v).toString(16).padStart(6, '0').slice(-6).toUpperCase()
  }
  return ''
}
function imageUrl(kind: 'avatars' | 'banners', id: string, hash: string): string {
  if (/^https?:\/\//i.test(hash)) return hash
  if (!hash) return ''
  return CDN + '/' + kind + '/' + id + '/' + hash + '.' + (hash.startsWith('a_') ? 'gif' : 'png') + '?size=1024'
}
function getUser(id: string): RecordLike {
  try {
    return (Stores.UserStore as unknown as UserStore)?.getUser(id) ?? {}
  } catch {
    return {}
  }
}
function currentUserId(): string {
  try {
    const id = (Stores.UserStore as unknown as UserStore)?.getCurrentUser?.()?.id
    return typeof id === 'string' ? id : ''
  } catch {
    return ''
  }
}
function getHttp(): HttpModule | undefined {
  try {
    return lookupModule(withProps<HttpModule>('HTTP'))[0]
  } catch {
    return undefined
  }
}
function userIdFromProps(value: unknown): string {
  const props = record(value)
  const user = record(props.user)
  const profile = record(props.profile)
  const member = record(props.member)
  const candidates = [
    props.userId, props.user_id, user.id, user.userId,
    record(user.user).id, record(profile.user).id,
    profile.userId, member.userId, member.user_id,
  ]
  return candidates.find((v): v is string => typeof v === 'string' && SNOWFLAKE.test(v)) ?? ''
}

async function getSnapshot(id: string): Promise<Snapshot> {
  const cached = getUser(id)
  let payload: RecordLike = {}
  let warning = ''
  try {
    const http = getHttp()
    if (!http?.HTTP?.get) throw new Error('HTTP module unavailable')
    const response = await http.HTTP.get({ url: '/users/' + encodeURIComponent(id) + '/profile' })
    const body = response.body
    payload = typeof body === 'string' ? record(JSON.parse(body)) : record(body)
  } catch {
    warning = 'Some extended profile details could not be loaded. Showing details already cached by Discord.'
  }

  const apiUser = Object.keys(record(payload.user)).length ? record(payload.user) : cached
  const profile = Object.keys(record(payload.user_profile)).length
    ? record(payload.user_profile)
    : Object.keys(record(payload.profile)).length ? record(payload.profile) : payload

  const username = firstString(apiUser.username, cached.username)
  const displayName = firstString(apiUser.global_name, apiUser.globalName, cached.globalName, username)
  const avatarHash = firstString(apiUser.avatar, cached.avatar)
  const bannerHash = firstString(profile.banner, apiUser.banner, cached.banner)
  const avatar = imageUrl('avatars', id, avatarHash)
  const banner = imageUrl('banners', id, bannerHash)
  const rawColors = profile.theme_colors ?? profile.themeColors
  const themeColors = Array.isArray(rawColors) ? rawColors.map(color).filter(Boolean).join(' → ') : ''
  const rawBadges = profile.badges ?? apiUser.badges
  const badges = Array.isArray(rawBadges)
    ? rawBadges.map(b => firstString(record(b).description, record(b).label, record(b).name, record(b).id)).filter(Boolean).join(', ')
    : ''
  const decoration = record(profile.avatar_decoration_data ?? apiUser.avatar_decoration_data)
  const decorationUrl = decoration.asset
    ? CDN + '/avatar-decoration-presets/' + decoration.asset + '.png?size=1024'
    : ''

  const fields: ProfileField[] = [
    { key: 'displayName', label: 'Display name', value: displayName, description: 'Name displayed on the profile.' },
    { key: 'username', label: 'Username', value: username ? '@' + username : '', description: 'Discord username.' },
    { key: 'userId', label: 'User ID', value: id, description: 'Discord account identifier.' },
    { key: 'profileLink', label: 'Profile link', value: 'https://discord.com/users/' + id, description: 'Direct profile link.' },
    { key: 'bio', label: 'About me', value: firstString(profile.bio, apiUser.bio, cached.bio), description: 'Public profile biography.' },
    { key: 'pronouns', label: 'Pronouns', value: firstString(profile.pronouns, apiUser.pronouns), description: 'Pronouns, when available.' },
    { key: 'avatarUrl', label: 'Profile picture URL', value: avatar, description: 'Copies the public image URL.' },
    { key: 'bannerUrl', label: 'Banner URL', value: banner, description: 'Copies the public image URL.' },
    { key: 'accentColor', label: 'Accent colour', value: color(profile.accent_color ?? profile.accentColor ?? apiUser.accent_color), description: 'Profile accent colour.' },
    { key: 'themeColors', label: 'Profile theme colours', value: themeColors, description: 'Profile theme colour values.' },
    { key: 'badges', label: 'Badges', value: badges, description: 'Badge labels exposed by Discord.' },
    { key: 'avatarDecoration', label: 'Avatar decoration URL', value: decorationUrl, description: 'Public decoration image URL.' },
  ]
  return { name: displayName || username || 'Discord user', fields: fields.filter(f => f.value.trim()), warning: warning || undefined }
}

function toast(key: string, text: string, variant: 'success' | 'critical' = 'success') {
  ToastActionCreators.open(key, { text, variant })
}
function copySnapshot(fields: ProfileField[], selected: FieldKey[], json: boolean) {
  const chosen = fields.filter(f => selected.includes(f.key))
  if (!chosen.length) return
  const value = json
    ? JSON.stringify(Object.fromEntries(chosen.map(f => [f.key, f.value])), null, 2)
    : chosen.map(f => f.label + ':\n' + f.value).join('\n\n')
  Clipboard.setString(value)
  toast('SYXO_PROFILE_VAULT_COPIED', 'Copied ' + chosen.length + ' profile field(s).')
  ActionSheetActionCreators.hideActionSheet(SHEET_KEY)
}
function restore(snapshot: SavedSnapshot) {
  const value = snapshot.fields.map(f => f.label + ':\n' + f.value).join('\n\n')
  if (!value) return toast('SYXO_PROFILE_VAULT_EMPTY', 'The saved backup is empty.', 'critical')
  Clipboard.setString(value)
  toast('SYXO_PROFILE_VAULT_RESTORED', 'Saved details copied. Reapply them in Discord profile settings.')
  ActionSheetActionCreators.hideActionSheet(SHEET_KEY)
}

function ProfileSheet({ userId, isSelf }: { userId: string; isSelf: boolean }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [backup, setBackup] = useState<SavedSnapshot | null>(null)
  const [selected, setSelected] = useState<FieldKey[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      getSnapshot(userId).catch(() => null),
      isSelf ? vaultStorage?.get().catch(() => undefined) : Promise.resolve(undefined),
    ]).then(([result, stored]) => {
      if (!active) return
      if (result) {
        setSnapshot(result)
        setSelected(result.fields.map(f => f.key))
      } else setError('Could not read this profile. Close and reopen it, then try again.')
      const saved = record(stored?.originalProfile)
      if (Array.isArray(saved.fields) && typeof saved.savedAt === 'number') setBackup(saved as unknown as SavedSnapshot)
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [userId, isSelf])

  const fields = snapshot?.fields ?? []
  const selectedCount = useMemo(() => fields.filter(f => selected.includes(f.key)).length, [fields, selected])

  const saveBackup = async () => {
    if (!snapshot || !vaultStorage || busy) return
    setBusy(true)
    try {
      const saved = { ...snapshot, savedAt: Date.now() }
      await vaultStorage.set({ originalProfile: saved })
      setBackup(saved)
      toast('SYXO_PROFILE_VAULT_BACKUP_SAVED', 'Your original profile was saved on this device.')
    } catch {
      toast('SYXO_PROFILE_VAULT_BACKUP_ERROR', 'Could not save your profile backup.', 'critical')
    } finally { setBusy(false) }
  }
  const deleteBackup = async () => {
    if (!vaultStorage || busy) return
    setBusy(true)
    try {
      await vaultStorage.set({}, true)
      setBackup(null)
      toast('SYXO_PROFILE_VAULT_BACKUP_DELETED', 'Saved backup deleted.')
    } catch {
      toast('SYXO_PROFILE_VAULT_DELETE_ERROR', 'Could not delete the backup.', 'critical')
    } finally { setBusy(false) }
  }

  return (
    <ActionSheet
      scrollable
      header={<BottomSheetTitleHeader title={isSelf ? 'My Profile Backup' : 'Copy Profile'} subtitle={isSelf ? 'Save your original details for later.' : 'Choose the fields you want to copy.'} />}
      footer={snapshot ? (
        <Stack direction="horizontal" spacing={10} style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
          <Button text="Copy text" variant="secondary" grow disabled={!selectedCount} onPress={() => copySnapshot(fields, selected, false)} />
          <Button text="Copy JSON" variant="primary" grow disabled={!selectedCount} onPress={() => copySnapshot(fields, selected, true)} />
        </Stack>
      ) : undefined}
    >
      <Stack spacing={12} style={{ paddingHorizontal: 16, paddingBottom: 18 }}>
        {loading ? (
          <Stack align="center" spacing={12} style={{ paddingVertical: 28 }}>
            <ActivityIndicator />
            <Text color="text-muted" variant="text-sm/medium">Reading profile…</Text>
          </Stack>
        ) : (
          <>
            {error ? <Text color="text-feedback-critical" variant="text-sm/medium">{error}</Text> : null}
            {isSelf && snapshot ? (
              <TableRowGroup title="My original profile" hasIcons>
                {backup ? (
                  <>
                    <Text color="text-muted" variant="text-xs/normal">Saved {new Date(backup.savedAt).toLocaleString()} · stored on this device</Text>
                    <Button text="Restore original profile" variant="primary" disabled={busy} onPress={() => restore(backup)} />
                    <Button text="Delete saved backup" variant="tertiary" disabled={busy} onPress={deleteBackup} />
                  </>
                ) : (
                  <Button text="Save my original profile" variant="secondary" disabled={busy || !fields.length} onPress={saveBackup} />
                )}
                <Text color="text-muted" variant="text-xs/normal">Restore copies the saved details to your clipboard. It does not directly edit your Discord account. Reapply text in profile settings; save avatar/banner images from their URLs and select them manually.</Text>
              </TableRowGroup>
            ) : null}
            {snapshot ? (
              <>
                {snapshot.warning ? <Text color="text-muted" variant="text-xs/normal">{snapshot.warning}</Text> : null}
                <Stack direction="horizontal" spacing={10}>
                  <Button text="Select all" size="sm" variant="tertiary" onPress={() => setSelected(fields.map(f => f.key))} />
                  <Button text="Select none" size="sm" variant="tertiary" onPress={() => setSelected([])} />
                  <Text color="text-muted" variant="text-xs/medium">{selectedCount}/{fields.length} selected</Text>
                </Stack>
                <TableRowGroup title="Profile fields" hasIcons>
                  {fields.map(field => (
                    <TableSwitchRow key={field.key} label={field.label} subLabel={field.description} value={selected.includes(field.key)} onValueChange={enabled => setSelected(old => enabled ? [...old, field.key] : old.filter(k => k !== field.key))} />
                  ))}
                </TableRowGroup>
                <Text color="text-muted" variant="text-xs/normal">Image fields copy public URLs, not image files. Some profile fields may be unavailable.</Text>
              </>
            ) : null}
          </>
        )}
      </Stack>
    </ActionSheet>
  )
}

function openProfileSheet(userId: string, isSelf: boolean) {
  const SheetComponent = (props: { userId: string; isSelf: boolean }) => <ProfileSheet {...props} />
  ActionSheetActionCreators.openLazy(Promise.resolve({ default: SheetComponent }), SHEET_KEY, { userId, isSelf }, 'stack')
}

export default plugin<{ jsonStorage: VaultStorage }>({
  jsonStorage: { load: true, default: {} },
  start({ cleanup, jsonStorage, plugin }) {
    vaultStorage = jsonStorage
    if (plugin.startedLate) {
      plugin.requireReload()
      return
    }
    cleanup(getModules(withName('UserProfileContactButtons'), module => {
      if (!('default' in module) || typeof module.default !== 'function') return
      const target = module as { default: (...args: any[]) => any }
      cleanup(instead(target, 'default', (args, original) => {
        const rendered = Reflect.apply(original, target, args)
        const id = userIdFromProps(args[0])
        if (!id) return rendered
        const isSelf = id === currentUserId()
        return (
          <Stack spacing={10} style={{ marginTop: 10 }}>
            {rendered}
            <Button text={isSelf ? 'My Profile Backup' : 'Copy Profile'} variant="secondary" size="md" onPress={() => openProfileSheet(id, isSelf)} />
          </Stack>
        )
      }))
    }, { returnNamespace: true, max: 1 }))
  },
})
