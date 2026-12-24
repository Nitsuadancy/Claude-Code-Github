import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, gutter, radius, spacing } from '@/theme';

import { Body, Heading, IconCircleButton } from './ui';

/** The one bottom sheet: a large title, a round close button, scrolling content and an optional pinned footer. */
export function Sheet({
  visible,
  title,
  intro,
  onClose,
  children,
  footer,
  right,
  contentStyle,
}: {
  visible: boolean;
  title: string;
  intro?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** Beside the close button, e.g. "Clear". */
  right?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, spacing.md) + 4;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.sheet, { maxHeight: height * 0.9 }]} accessibilityViewIsModal>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={{ flex: 1, gap: 5 }}>
              <Heading size={26}>{title}</Heading>
              {intro ? <Body muted>{intro}</Body> : null}
            </View>
            {right}
            <IconCircleButton icon="close" label="Close" onPress={onClose} size={38} />
          </View>
          <ScrollView
            style={{ flexGrow: 0, flexShrink: 1 }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[styles.content, { paddingBottom: footer ? spacing.md : bottom }, contentStyle]}>
            {children}
          </ScrollView>
          {footer ? <View style={[styles.footer, { paddingBottom: bottom }]}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, overflow: 'hidden' },
  handle: { alignSelf: 'center', width: 38, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong, marginTop: 10 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 14 },
  content: { paddingHorizontal: gutter, gap: spacing.md },
  footer: { paddingHorizontal: gutter, paddingTop: 12 },
});
