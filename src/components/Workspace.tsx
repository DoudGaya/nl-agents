import React, { useCallback, useRef } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextProps,
  View,
  RefreshControl,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { Colors } from '../theme';

export function Copy({ style, ...props }: TextProps) {
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily: 'InstrumentSans',
          color: Colors.text,
          fontSize: 15,
          lineHeight: 22,
        },
        style,
      ]}
    />
  );
}
export function Screen({
  children,
  refreshing = false,
  onRefresh,
}: {
  children: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const scroll = useRef<ScrollView>(null);
  useFocusEffect(useCallback(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, []));
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={ui.safe}>
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={ui.content}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
export function Heading({
  title,
  eyebrow,
  subtitle,
  back,
  backTo,
  action,
}: {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  back?: boolean;
  backTo?: Href;
  action?: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <View style={{ gap: 8 }}>
      <View style={ui.between}>
        {back && (
          <IconButton
            label="Go back"
            icon="arrow-back"
            onPress={() =>
              backTo
                ? router.navigate(backTo)
                : router.canGoBack()
                  ? router.back()
                  : router.replace('/(agent)/users')
            }
          />
        )}
        {eyebrow && <Copy style={ui.eyebrow}>{eyebrow}</Copy>}
        {action}
      </View>
      <Copy accessibilityRole="header" style={ui.title}>
        {title}
      </Copy>
      {subtitle && <Copy style={ui.muted}>{subtitle}</Copy>}
    </View>
  );
}
export function Button({
  label,
  onPress,
  secondary,
  disabled,
  busy,
  icon,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  busy?: boolean;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        ui.button,
        secondary && ui.secondaryButton,
        (disabled || busy) && { opacity: 0.5 },
        pressed && { opacity: 0.75 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={secondary ? Colors.text : '#FFF'} />
      ) : (
        <>
          {icon && (
            <Ionicons
              name={icon}
              size={18}
              color={secondary ? Colors.text : '#FFF'}
            />
          )}
          <Copy style={[ui.buttonText, secondary && { color: Colors.text }]}>
            {label}
          </Copy>
        </>
      )}
    </Pressable>
  );
}
export function IconButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={ui.iconButton}
    >
      <Ionicons name={icon} size={21} color={Colors.text} />
    </Pressable>
  );
}
export function Panel({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[ui.panel, style]}>{children}</View>;
}
export function Message({
  title,
  detail,
  retry,
}: {
  title: string;
  detail?: string;
  retry?: () => void;
}) {
  return (
    <Panel>
      <Copy style={ui.sectionTitle} accessibilityRole="header">
        {title}
      </Copy>
      {detail && <Copy style={ui.muted}>{detail}</Copy>}
      {retry && <Button secondary label="Try again" onPress={retry} />}
    </Panel>
  );
}
export function Row({
  title,
  detail,
  icon,
  onPress,
}: {
  title: string;
  detail?: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={ui.row}>
      <View style={ui.iconButton}>
        <Ionicons name={icon} size={20} color={Colors.text} />
      </View>
      <View style={{ flex: 1 }}>
        <Copy style={ui.strong}>{title}</Copy>
        {detail && <Copy style={ui.caption}>{detail}</Copy>}
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.textSecondary} />
    </Pressable>
  );
}
export const ui = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: {
    padding: 20,
    gap: 24,
    paddingBottom: 36,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.8,
    fontWeight: '600',
  },
  eyebrow: {
    fontSize: 11,
    letterSpacing: 1.7,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  sectionTitle: {
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  strong: { fontWeight: '600' },
  muted: { color: Colors.textSecondary },
  caption: { fontSize: 13, lineHeight: 19, color: Colors.textSecondary },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  panel: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 22,
    padding: 20,
    gap: 14,
  },
  button: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  secondaryButton: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  buttonText: { color: '#FFF', fontWeight: '600', textAlign: 'center' },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68 },
  input: {
    minHeight: 54,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: '#FFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: Colors.text,
    fontSize: 16,
    fontFamily: 'InstrumentSans',
  },
  chip: {
    minHeight: 44,
    borderRadius: 24,
    paddingHorizontal: 17,
    paddingVertical: 11,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  selectedChip: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
});
