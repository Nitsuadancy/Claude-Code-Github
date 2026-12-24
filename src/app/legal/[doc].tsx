import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Page } from '@/components/page';
import { PRIVACY_POLICY, TERMS_OF_SERVICE } from '@/data/legal';
import { colors, fonts } from '@/theme';

/** Both pages are built ahead of time for the web, so their links open directly. */
export function generateStaticParams(): { doc: string }[] {
  return [{ doc: 'privacy' }, { doc: 'terms' }];
}

/** The privacy policy (/legal/privacy) or the terms of service (/legal/terms). */
export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const legal = doc === 'terms' ? TERMS_OF_SERVICE : PRIVACY_POLICY;
  return (
    <Page title={legal.title} eyebrow={legal.status} contentStyle={{ gap: 30 }}>
      {legal.sections.map((section) => (
        <View key={section.heading} style={{ gap: 10 }}>
          <Text accessibilityRole="header" style={styles.heading}>
            {section.heading}
          </Text>
          {section.body.map((line) =>
            line.startsWith('- ') ? (
              <View key={line} style={styles.bullet}>
                <Text style={styles.dot}>•</Text>
                <Text style={styles.text}>{line.slice(2)}</Text>
              </View>
            ) : (
              <Text key={line} style={styles.text}>
                {line}
              </Text>
            ),
          )}
        </View>
      ))}
    </Page>
  );
}

const styles = StyleSheet.create({
  heading: { fontFamily: fonts.display, fontSize: 21, letterSpacing: -0.5, color: colors.ivory },
  text: { flexShrink: 1, fontFamily: fonts.body, fontSize: 17, lineHeight: 26, color: colors.text },
  bullet: { flexDirection: 'row', gap: 12 },
  dot: { fontFamily: fonts.body, fontSize: 17, lineHeight: 26, color: colors.gold },
});
