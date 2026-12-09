import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Input, Text } from '@/components';
import { colors, radius } from '@/theme';
import { block, report, REPORT_REASONS, type ReportReason } from './moderation';

type Props = {
  visible: boolean;
  onClose: () => void;
  target: { type: 'post' | 'user'; id: string; userId: string; username?: string | null };
  onBlocked?: () => void;
};

/** Report and block — required for user-generated content in the app stores. */
export function ModerationSheet({ visible, onClose, target, onBlocked }: Props) {
  const [mode, setMode] = useState<'menu' | 'report' | 'done'>('menu');
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [doneText, setDoneText] = useState('');

  const close = () => {
    setMode('menu');
    setReason(null);
    setDetails('');
    onClose();
  };

  const sendReport = async () => {
    if (!reason) return;
    setBusy(true);
    try {
      await report(target.type, target.id, reason, details.trim());
      setDoneText('Bedankt voor je melding. Ons team bekijkt dit zo snel mogelijk.');
    } catch {
      setDoneText('Melden is niet gelukt. Probeer het later opnieuw.');
    }
    setBusy(false);
    setMode('done');
  };

  const doBlock = async () => {
    setBusy(true);
    try {
      await block(target.userId);
      setDoneText(`Je hebt ${target.username ? '@' + target.username : 'deze gebruiker'} geblokkeerd. Jullie zien elkaars posts niet meer. Opheffen kan in je profiel.`);
      onBlocked?.();
    } catch {
      setDoneText('Blokkeren is niet gelukt. Probeer het later opnieuw.');
    }
    setBusy(false);
    setMode('done');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Sluiten" />
      <View style={styles.sheet}>
        <ScrollView contentContainerStyle={{ gap: 12 }}>
          {mode === 'menu' ? (
            <>
              <Text variant="h2">Opties</Text>
              <Button title={target.type === 'post' ? 'Post melden' : 'Gebruiker melden'} variant="ghost" onPress={() => setMode('report')} />
              <Button title={`Blokkeer ${target.username ? '@' + target.username : 'gebruiker'}`} variant="danger" onPress={doBlock} loading={busy} />
              <Button title="Annuleren" variant="secondary" onPress={close} />
            </>
          ) : mode === 'report' ? (
            <>
              <Text variant="h2">Waarom meld je dit?</Text>
              {REPORT_REASONS.map((r) => (
                <Pressable key={r.value} onPress={() => setReason(r.value)} style={[styles.reason, reason === r.value && styles.reasonSelected]} accessibilityRole="radio" accessibilityState={{ selected: reason === r.value }}>
                  <Text color={reason === r.value ? colors.ivory : colors.chocolate}>{r.label}</Text>
                </Pressable>
              ))}
              <Input placeholder="Toelichting (optioneel)" value={details} onChangeText={setDetails} multiline />
              <Button title="Melding versturen" onPress={sendReport} disabled={!reason} loading={busy} />
              <Button title="Terug" variant="ghost" onPress={() => setMode('menu')} />
            </>
          ) : (
            <>
              <Text variant="h2">Gelukt</Text>
              <Text>{doneText}</Text>
              <Button title="Sluiten" onPress={close} />
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: { backgroundColor: colors.ivory, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: 24, paddingBottom: 40, maxHeight: '85%', width: '100%', maxWidth: 720, alignSelf: 'center' },
  reason: { padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  reasonSelected: { backgroundColor: colors.chocolate, borderColor: colors.chocolate },
});
