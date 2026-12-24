import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useServerRefresh } from '@/state/store';

import { Body, GoldButton, Heading } from './ui';

/** Kitchens didn't load, usually because the phone is offline. */
export function CouldNotLoad() {
  const refresh = useServerRefresh();
  const [trying, setTrying] = useState(false);
  const retry = async () => {
    setTrying(true);
    await refresh().catch(() => undefined);
    setTrying(false);
  };
  return (
    <View style={styles.wrap}>
      <View style={{ gap: 8 }}>
        <Heading size={34} style={{ textAlign: 'center' }}>
          Can’t reach the kitchens
        </Heading>
        <Body muted style={styles.body}>
          Check your connection, then try again.
        </Body>
      </View>
      <GoldButton title="Try again" loading={trying} onPress={() => void retry()} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 28, paddingTop: 120 },
  body: { textAlign: 'center', fontSize: 17, lineHeight: 25 },
});
