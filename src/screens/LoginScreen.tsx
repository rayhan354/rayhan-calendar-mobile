import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../api';
import { site, useThemeColors } from '../theme';
import { Button, Field } from '../ui';

export function LoginScreen({ configured, onLoggedIn }: { configured: boolean; onLoggedIn: () => void }) {
  const colors = useThemeColors();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const submit = async () => {
    if (!password) return;
    setLoading(true);
    try {
      await api.login(password);
      setPassword('');
      onLoggedIn();
    } catch (error) {
      Alert.alert('Login failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top', 'right', 'bottom', 'left']}>
      <StatusBar style={colors.statusBar} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
          <View style={[styles.hero, { backgroundColor: site.sidebar }]}>
            <Text style={styles.brand}>MR / Muhammad Rayhan</Text>
            <Text style={styles.kicker}>YOUR TIME, INTENTIONALLY</Text>
            <Text style={styles.heroTitle}>One calendar.{'\n'}Room for everything.</Text>
            <Text style={styles.heroCopy}>Your activities, learning, interviews, and plans in one private workspace. Free time becomes bookable, automatically.</Text>
          </View>
          <View style={[styles.card, { backgroundColor: colors.panel, borderColor: colors.line }]}>
            <Image source={require('../../assets/icon.png')} style={[styles.logo, { borderColor: colors.accent }]} />
            <Text style={[styles.title, { color: colors.text }]}>My calendar</Text>
            <Text style={[styles.copy, { color: colors.muted }]}>Sign in with your existing scheduler admin password.</Text>
            {!configured ? (
              <Text style={[styles.warn, { color: colors.danger }]}>The server-side calendar password is not configured yet.</Text>
            ) : (
              <>
                <Field label="Admin password" value={password} onChangeText={setPassword} placeholder="Enter password" secureTextEntry />
                <View style={{ height: 14 }} />
                <Button label={loading ? 'Signing in…' : 'Open my calendar'} onPress={submit} disabled={loading} />
              </>
            )}
            <Text style={[styles.note, { color: colors.muted }]}>
              Full details and editing require authentication. Personal and work/learning titles are public; meeting titles and company details are classified. The password is sent only to the existing calendar backend and is not saved by the app.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  wrap: { flexGrow: 1, padding: 20, justifyContent: 'center', gap: 16 },
  hero: { borderRadius: 22, padding: 22 },
  brand: { color: '#fff', fontSize: 13, fontWeight: '700' },
  kicker: { color: '#fca5a5', fontSize: 11, fontWeight: '700', letterSpacing: 2, marginTop: 22 },
  heroTitle: { color: '#fff', fontSize: 32, fontWeight: '700', lineHeight: 38, marginTop: 12 },
  heroCopy: { color: '#94a3b8', fontSize: 14, lineHeight: 22, marginTop: 12 },
  card: { borderRadius: 22, borderWidth: 1, padding: 18 },
  logo: { width: 64, height: 64, borderRadius: 16, borderWidth: 2, marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  copy: { fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 18 },
  warn: { fontSize: 13, lineHeight: 20 },
  note: { fontSize: 12, lineHeight: 18, marginTop: 14 },
});
