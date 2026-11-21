import { ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { colors, spacing } from '@/theme';

type Props = ScrollViewProps & { scroll?: boolean; edges?: Edge[]; padded?: boolean };

/** Ivory page wrapper with safe-area handling and a max width on large (web) screens. */
export function Screen({ scroll = true, edges = ['top'], padded = true, children, contentContainerStyle, ...rest }: Props) {
  const inner = [styles.inner, padded && styles.padded];
  return (
    <SafeAreaView edges={edges} style={styles.safe}>
      {scroll ? (
        <ScrollView
          {...rest}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[inner, { paddingBottom: 120 }, contentContainerStyle]}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[inner, { flex: 1 }]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ivory },
  inner: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  padded: { paddingHorizontal: spacing.lg },
});
