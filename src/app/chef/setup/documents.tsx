import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { Body, GoldButton } from '@/components/ui';
import { rulesFor } from '@/data/regions';
import { notify } from '@/lib/alert';
import { DOCUMENT_TYPES, isDocumentsComplete } from '@/lib/setup';
import { useRestaurantDraft } from '@/state/use-restaurant-draft';
import { colors, fonts, radius, spacing } from '@/theme';
import type { DocumentKind } from '@/types';
import { Icon } from '@/components/icon';

/** PDFs and phone photos of certificates both fit comfortably. */
const MAX_DOC_BYTES = 10 * 1024 * 1024;

export default function RestaurantDocuments() {
  const { draft, update, save } = useRestaurantDraft();
  const [error, setError] = useState<string | null>(null);

  const upload = async (kind: DocumentKind) => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;
    const file = result.assets[0];
    if (!file) return;
    if (file.size && file.size > MAX_DOC_BYTES) {
      notify('File too large', 'Documents must be 10 MB or smaller.');
      return;
    }
    setError(null);
    update({
      documents: [
        ...draft.documents.filter((d) => d.kind !== kind),
        { kind, fileName: file.name, uri: file.uri },
      ],
    });
  };

  const next = () => {
    if (!isDocumentsComplete(draft)) {
      setError('Add your food handler certificate and your ID to continue.');
      return;
    }
    save();
    router.back();
  };

  return (
    <FormScreen
      title="Documents"
      intro="We check these so neighbors know who’s cooking. A food permit or license is optional: add one and your kitchen shows as Licensed."
      footer={
        <View style={{ gap: spacing.sm }}>
          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}
          <GoldButton title="Next" chevron onPress={next} />
        </View>
      }>
      {DOCUMENT_TYPES.map((t) => {
        const doc = draft.documents.find((d) => d.kind === t.kind);
        return (
          <View key={t.kind} style={styles.card}>
            <View style={{ gap: 4 }}>
              <Text style={styles.cardTitle}>
                {t.title}
                {t.required ? '' : ' (optional)'}
              </Text>
              <Body muted style={styles.cardBody}>
                {t.description}
              </Body>
            </View>
            {doc ? (
              <View style={styles.file}>
                <View style={styles.tick}>
                  <Icon name="check" size={18} color={colors.paper} />
                </View>
                <Text style={styles.fileName} numberOfLines={1}>
                  {doc.fileName}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${t.title}`}
                  hitSlop={12}
                  onPress={() => update({ documents: draft.documents.filter((d) => d.kind !== t.kind) })}>
                  <Icon name="close" size={20} color={colors.inkMuted} />
                </Pressable>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Upload ${t.title}, PDF or photo`}
                onPress={() => upload(t.kind)}
                style={({ pressed }) => [styles.upload, pressed && { opacity: 0.7 }]}>
                <Icon name="upload" size={21} color={colors.gold} />
                <Text style={styles.uploadText}>Upload PDF or photo</Text>
              </Pressable>
            )}
          </View>
        );
      })}
      <View style={{ gap: 10 }}>
        <Body muted style={styles.cardBody}>
          You’re responsible for following your state’s and county’s food laws, so check with your local health
          department if you aren’t sure.
        </Body>
        {rulesFor(draft.state) ? <Body style={styles.cardBody}>{rulesFor(draft.state)!.permitNote}</Body> : null}
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, backgroundColor: colors.veil, padding: 20, gap: 18 },
  cardTitle: { fontFamily: fonts.display, fontSize: 21, lineHeight: 26, letterSpacing: -0.6, color: colors.ivory },
  cardBody: { fontSize: 15, lineHeight: 21 },
  // A filed document is paper, like everything else that's been signed off.
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    minHeight: 58,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: colors.paper,
  },
  tick: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  fileName: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.2, color: colors.ink },
  upload: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    minHeight: 58,
    borderRadius: 18,
    backgroundColor: 'rgba(224,188,112,0.13)',
  },
  uploadText: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.2, color: colors.gold },
  error: { fontFamily: fonts.medium, color: colors.danger, fontSize: 15, textAlign: 'center' },
});
