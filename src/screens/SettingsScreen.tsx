import * as Linking from 'expo-linking';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { localZone } from '../calendar-utils';
import { useThemeColors } from '../theme';
import { Button } from '../ui';

export function SettingsScreen({ onLogout }: { onLogout: () => void }) {
  const colors = useThemeColors();
  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <View style={[styles.card, { backgroundColor: colors.panel, borderColor: colors.line }]}>
        <Text style={[styles.title, { color: colors.text }]}>Public visibility</Text>
        <Text style={[styles.copy, { color: colors.muted }]}>
          This app uses the same privacy rules as the website. Personal and Work & learning titles can be public. Interview and company-linked events are reduced to Private appointment. Guest names, emails, notes, locations, and links never enter the public calendar.
        </Text>
      </View>
      <View style={[styles.card, { backgroundColor: colors.panel, borderColor: colors.line }]}>
        <Text style={[styles.title, { color: colors.text }]}>Sync</Text>
        <Text style={[styles.copy, { color: colors.muted }]}>
          The owner calendar refreshes every 30 seconds, matching the website. Times display in {localZone}. Another device sees changes after the next refresh.
        </Text>
      </View>
      <Pressable onPress={() => Linking.openURL('https://www.rayhan354.dev/calendar')}>
        <Text style={[styles.link, { color: colors.accent }]}>Open website calendar</Text>
      </Pressable>
      <Pressable onPress={() => Linking.openURL('https://www.rayhan354.dev/schedule')}>
        <Text style={[styles.link, { color: colors.accent }]}>Open public booking page</Text>
      </Pressable>
      <Button label="Sign out" secondary onPress={onLogout} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 130, gap: 12 },
  card: { borderWidth: 1, borderRadius: 16, padding: 15, gap: 8 },
  title: { fontSize: 16, fontWeight: '800' },
  copy: { fontSize: 13, lineHeight: 20 },
  link: { fontWeight: '800', paddingVertical: 6 },
});
