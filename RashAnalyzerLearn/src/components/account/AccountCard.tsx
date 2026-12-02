import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, TextInput, View } from 'react-native';
import { LogIn, LogOut, UserPlus } from 'lucide-react-native';

import {
  clearAccountToken,
  fetchAccount,
  getAccountToken,
  getRememberedUsername,
  loginAccount,
  logoutAccount,
  registerAccount,
  storeAccountToken,
  storeRememberedUsername,
  type RemoteProfile,
} from '@/api/backendClient';
import { TactileButton } from '@/components/ui/TactileButton';
import { AppText } from '@/components/ui/AppText';
import { syncWithBackend } from '@/db/syncClient';
import { useAppState } from '@/state/AppStateContext';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

export function AccountCard() {
  const { colors } = useAppTheme();
  const { refreshState } = useAppState();
  const [profile, setProfile] = useState<RemoteProfile | null>(null);
  const [registerMode, setRegisterMode] = useState(true);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [rememberUsername, setRememberUsername] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [token, rememberedUsername] = await Promise.all([
          getAccountToken(),
          getRememberedUsername(),
        ]);
        if (active && rememberedUsername) setUsername(rememberedUsername);
        if (token) {
          const account = await fetchAccount();
          if (active) setProfile(account);
        }
      } catch (error) {
        if (active) {
          setMessage(error instanceof Error ? error.message : 'Unable to load account.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async () => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      const result = registerMode
        ? await registerAccount({ username, displayName, password })
        : await loginAccount({ username, password });
      await storeAccountToken(result.token);
      let usernameStorageMessage = '';
      try {
        await storeRememberedUsername(rememberUsername ? result.user.username : null);
      } catch (error) {
        usernameStorageMessage = ` Username not saved: ${
          error instanceof Error ? error.message : 'device storage is unavailable.'
        }`;
      }
      setProfile(result.user);
      setPassword('');
      setMessage('Account ready. Syncing saved progress…');
      try {
        const syncResult = await syncWithBackend();
        await refreshState();
        if (syncResult.ok) {
          setProfile(await fetchAccount());
        }
        setMessage(
          syncResult.ok
            ? `Account ready. Synced ${syncResult.pushed} saved event(s); ${syncResult.pendingRemaining} still waiting.${usernameStorageMessage}`
            : `Account ready. Saved events remain queued: ${syncResult.error ?? 'sync unavailable'}.${usernameStorageMessage}`
        );
      } catch (error) {
        setMessage(
          `Account ready. Local progress is safe, but sync could not start: ${
            error instanceof Error ? error.message : 'Unknown error.'
          }.${usernameStorageMessage}`
        );
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to create or open the account.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    if (busy) return;
    setBusy(true);
    let logoutMessage = 'Signed out. Local progress remains on this device.';
    try {
      await logoutAccount();
    } catch (error) {
      logoutMessage = `Signed out locally; server session cleanup failed: ${
        error instanceof Error ? error.message : 'Unknown error.'
      }`;
    }
    try {
      await clearAccountToken();
      setProfile(null);
      setMessage(logoutMessage);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to clear the saved session.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.bgElevated, borderColor: colors.borderSubtle },
      ]}
    >
      <AppText variant="subtitle" weight="bold">
        Profile &amp; account
      </AppText>
      {loading ? (
        <AppText variant="caption" muted>Checking account…</AppText>
      ) : profile ? (
        <>
          <AppText variant="body" weight="bold">{profile.displayName}</AppText>
          <AppText variant="caption" muted>
            @{profile.username} • {profile.xpTotal} lifetime XP
          </AppText>
          <TactileButton
            tone="neutral"
            label={busy ? 'Signing out…' : 'Sign out'}
            leftIcon={<LogOut size={18} color={colors.textPrimary} />}
            onPress={() => void handleLogout()}
            disabled={busy}
          />
        </>
      ) : (
        <>
          <AppText variant="caption" muted>
            Create an account to back up progress and join live weekly leagues. Learning still works
            locally if you skip this.
          </AppText>
          <TextInput
            accessibilityLabel="Username"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={24}
            placeholder="Username"
            placeholderTextColor={colors.textMuted}
            value={username}
            onChangeText={setUsername}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.borderSubtle }]}
          />
          <View style={styles.rememberRow}>
            <AppText variant="caption" style={styles.rememberText}>
              Remember username on this device (password is never saved)
            </AppText>
            <Switch
              accessibilityLabel="Remember username on this device"
              value={rememberUsername}
              onValueChange={(value) => {
                setRememberUsername(value);
                if (!value) {
                  void storeRememberedUsername(null).catch((error: unknown) =>
                    setMessage(
                      error instanceof Error
                        ? error.message
                        : 'Unable to clear the saved username.'
                    )
                  );
                }
              }}
              trackColor={{ true: colors.brandPrimary }}
            />
          </View>
          {registerMode ? (
            <TextInput
              accessibilityLabel="Display name"
              maxLength={50}
              placeholder="Display name"
              placeholderTextColor={colors.textMuted}
              value={displayName}
              onChangeText={setDisplayName}
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.borderSubtle }]}
            />
          ) : null}
          <TextInput
            accessibilityLabel="Password"
            autoCapitalize="none"
            autoComplete={registerMode ? 'new-password' : 'current-password'}
            maxLength={128}
            placeholder="Password (10+ characters)"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.borderSubtle }]}
          />
          <TactileButton
            tone="primary"
            label={busy ? 'Please wait…' : registerMode ? 'Create account' : 'Sign in'}
            leftIcon={
              registerMode
                ? <UserPlus size={18} color="#FFFFFF" />
                : <LogIn size={18} color="#FFFFFF" />
            }
            onPress={() => void handleSubmit()}
            disabled={busy}
          />
          <TactileButton
            tone="neutral"
            label={registerMode ? 'I already have an account' : 'Create a new account'}
            onPress={() => {
              setRegisterMode(!registerMode);
              setMessage('');
            }}
            disabled={busy}
          />
        </>
      )}
      {message ? <AppText variant="caption" muted>{message}</AppText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
  },
  rememberRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  rememberText: { flex: 1 },
});
