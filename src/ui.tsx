import React from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { useThemeColors, type ThemeColors } from './theme';

export function useStyles() {
  const colors = useThemeColors();
  return { colors, styles: makeStyles(colors) };
}

export function Button({
  label,
  onPress,
  secondary = false,
  danger = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  const { styles } = useStyles();
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondaryButton,
        danger && styles.dangerButton,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryButtonText, danger && styles.dangerButtonText]}>{label}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  secureTextEntry = false,
  multiline = false,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  secureTextEntry?: boolean;
  multiline?: boolean;
  maxLength?: number;
}) {
  const { colors, styles } = useStyles();
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        autoCapitalize={secureTextEntry ? 'none' : 'sentences'}
        autoCorrect={!secureTextEntry}
        multiline={multiline}
        maxLength={maxLength}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[styles.input, multiline && styles.textarea]}
      />
    </View>
  );
}

export function Toggle({ label, value, onValueChange, disabled = false }: { label: string; value: boolean; onValueChange: (value: boolean) => void; disabled?: boolean }) {
  const { colors, styles } = useStyles();
  return (
    <View style={styles.toggle}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: colors.line, true: colors.accent }}
        thumbColor={value ? '#fff' : colors.muted}
      />
    </View>
  );
}

export function Chip({ label, active, onPress, color }: { label: string; active: boolean; onPress: () => void; color?: string }) {
  const { colors, styles } = useStyles();
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && { borderColor: color ?? colors.accent, backgroundColor: colors.accentSoft }]}>
      {color ? <View style={[styles.dot, { backgroundColor: color }]} /> : null}
      <Text style={[styles.chipText, active && { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
}

function makeStyles(colors: ThemeColors) {
  return StyleSheet.create({
    button: {
      minHeight: 46,
      paddingHorizontal: 15,
      borderRadius: 12,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryButton: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line },
    dangerButton: { backgroundColor: colors.dangerSoft, borderWidth: 1, borderColor: colors.danger },
    disabled: { opacity: 0.55 },
    pressed: { opacity: 0.78, transform: [{ scale: 0.98 }] },
    buttonText: { color: colors.accentText, fontWeight: '800', fontSize: 14 },
    secondaryButtonText: { color: colors.text },
    dangerButtonText: { color: colors.danger },
    field: { gap: 6 },
    fieldLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
    input: {
      minHeight: 46,
      borderWidth: 1,
      borderColor: colors.line,
      backgroundColor: colors.input,
      borderRadius: 12,
      color: colors.text,
      paddingHorizontal: 13,
      fontSize: 15,
    },
    textarea: { minHeight: 110, paddingTop: 12, paddingBottom: 12 },
    toggle: {
      minHeight: 48,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: colors.panel,
      borderRadius: 12,
      paddingHorizontal: 13,
      borderWidth: 1,
      borderColor: colors.line,
    },
    toggleLabel: { color: colors.text, fontWeight: '700', flex: 1, paddingRight: 12 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minHeight: 36,
      paddingHorizontal: 10,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.line,
      backgroundColor: colors.panel,
    },
    chipText: { color: colors.muted, fontWeight: '700', fontSize: 12 },
    dot: { width: 8, height: 8, borderRadius: 4 },
  });
}
