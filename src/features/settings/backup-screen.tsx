import { useState } from 'react';
import { View } from 'react-native';

import { pickBackup, restoreBackup, saveBackup, sendBackup } from '@/shared/backup/backup';
import { getLastBackup, setLastBackup } from '@/shared/backup/last';
import { useDb } from '@/shared/db/provider';
import { useQuery } from '@/shared/db/use-query';
import { dayKey, formatDay } from '@/shared/lib/dates';
import { colors, rooms } from '@/shared/theme/colors';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/form';
import { Doorway, IconButton } from '@/shared/ui/icon-button';
import { goBack } from '@/shared/ui/screen-header';
import { TaskScreen } from '@/shared/ui/task-screen';
import { Text } from '@/shared/ui/text';
import { Lines, LinkRow, Tile } from '@/shared/ui/tile';
import { authenticate, hasPhoneLock } from '@/shared/vault/device';

const SHORTEST = 10;
const problems = {
  wrong: 'That password doesn’t open this file.',
  newer: 'This file is from a newer Nilayam. Update the app, then try again.',
  restart: 'It’s ready. Close Nilayam and open it again to finish.',
  failed: 'That didn’t work. Nothing on this phone has changed.',
};

type BackupFile = { name: string; uri: string };

export function BackupScreen({ chosen }: { chosen?: BackupFile }) {
  const [file, setFile] = useState<BackupFile | null>(chosen ?? null);
  return file ? <Restore file={file} onStop={() => (chosen ? goBack() : setFile(null))} /> : <Save onRestore={setFile} />;
}

/** A file made without this would let anyone holding the phone read the passwords. */
const isOwner = async (message: string) => !(await hasPhoneLock()) || authenticate(message);

function Save({ onRestore }: { onRestore: (file: BackupFile) => void }) {
  const db = useDb();
  const { at } = useQuery(getLastBackup);
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [hidden, setHidden] = useState(true);
  const [state, setState] = useState<'idle' | 'busy' | 'saved' | 'sent' | 'failed'>('idle');

  const missing =
    password.length < SHORTEST
      ? `Choose a backup password with at least ${SHORTEST} characters.`
      : password !== again
        ? 'Type the same password twice.'
        : null;

  const save = async () => {
    try {
      if (!(await isOwner('Save a backup'))) return;
      setState('busy');
      if (!(await saveBackup(db, password))) return setState('idle');
      setLastBackup(db, Date.now());
      setPassword('');
      setAgain('');
      setState('saved');
    } catch {
      setState('failed');
    }
  };
  const sendIt = async () => {
    try {
      if (!(await isOwner('Send a backup'))) return;
      setState('busy');
      await sendBackup(db, password);
      setState('sent');
    } catch {
      setState('failed');
    }
  };
  const arrived = () => {
    setLastBackup(db, Date.now());
    setPassword('');
    setAgain('');
    setState('saved');
  };
  const restore = async () => {
    const file = await pickBackup().catch(() => null);
    if (file) onRestore(file);
  };

  return (
    <TaskScreen
      room="hall"
      title="Backup"
      footer={
        <>
          <Text accessibilityLiveRegion="polite" className="text-center text-sub text-muted">
            {state === 'busy'
              ? 'Getting it ready…'
              : state === 'saved'
                ? 'Saved. Keep the password somewhere too.'
                : state === 'sent'
                  ? 'Look there now. Did the file arrive?'
                  : state === 'failed'
                    ? 'That didn’t work. Try another place.'
                    : (missing ?? 'Next, choose where it goes.')}
          </Text>
          {state === 'sent' ? (
            <View className="flex-row gap-2">
              <Button label="Yes, it’s there" main onPress={arrived} className="flex-1" />
              <Button label="No" onPress={() => setState('idle')} className="flex-1" />
            </View>
          ) : (
            <View className="flex-row gap-2">
              <Button
                label="Send it"
                accessibilityLabel="Send the backup to Drive, WhatsApp or another app"
                main
                disabled={missing !== null || state === 'busy'}
                onPress={sendIt}
                className="flex-1"
              />
              <Button
                label="Save to a folder"
                disabled={missing !== null || state === 'busy'}
                onPress={save}
                className="flex-1"
              />
            </View>
          )}
        </>
      }
    >
      <View className="items-center pb-1 pt-2">
        <Doorway icon="save" color={rooms.hall.accent} />
        <Text
          accessibilityRole="header"
          className="mt-4 text-center font-display text-heading text-foreground"
        >
          Keep a copy somewhere safe
        </Text>
        <Text className="mt-1 text-center text-body text-muted">
          Everything in Nilayam is only on this phone. If you lose the phone, it’s gone.
        </Text>
      </View>
      <Field
        label="Backup password"
        value={password}
        onChange={(text) => {
          setPassword(text);
          setState('idle');
        }}
        placeholder="A few words are easy to remember"
        maxLength={200}
        exact
        hidden={hidden}
        right={
          <IconButton
            icon={hidden ? 'eye' : 'eye-off'}
            label={hidden ? 'Show the backup password' : 'Hide the backup password'}
            onPress={() => setHidden(!hidden)}
          />
        }
      />
      <Field
        label="Type it again"
        value={again}
        onChange={setAgain}
        placeholder="The same password"
        maxLength={200}
        exact
        hidden={hidden}
      />
      <Text className="px-0.5 text-sub text-muted">
        You’ll need this to open the file. Nobody can reset it, so write it down on paper.
      </Text>
      <Tile>
        <Lines
          title="Last backup"
          lines={[
            at ? formatDay(dayKey(new Date(at))) : 'Never',
            'Drive or email keeps it safe even if the phone is lost.',
          ]}
        />
      </Tile>
      <LinkRow label="Restore from a file" detail="On a new phone" onPress={restore} />
    </TaskScreen>
  );
}

function Restore({ file, onStop }: { file: BackupFile; onStop: () => void }) {
  const db = useDb();
  const [password, setPassword] = useState('');
  const [hidden, setHidden] = useState(true);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<keyof typeof problems | null>(null);

  const restore = async () => {
    try {
      if (!(await isOwner('Replace everything in Nilayam'))) return;
      setBusy(true);
      setProblem(await restoreBackup(db, file.uri, password));
    } catch {
      setProblem('failed');
    }
    setBusy(false);
  };

  return (
    <TaskScreen
      room="hall"
      title="Restore"
      footer={
        <>
          {(busy || problem) && (
            <Text
              accessibilityLiveRegion="assertive"
              className={`text-center text-sub ${busy ? 'text-muted' : 'font-semibold text-alert'}`}
            >
              {busy ? 'Restoring… Keep Nilayam open.' : problem && problems[problem]}
            </Text>
          )}
          <Button label="Replace everything" main disabled={busy || !password} onPress={restore} />
          <Button label="Keep what I have" disabled={busy} onPress={onStop} />
        </>
      }
    >
      <Tile>
        <Lines above="Backup file" title={file.name} />
      </Tile>
      <Field
        label="Its backup password"
        value={password}
        onChange={(text) => {
          setPassword(text);
          setProblem(null);
        }}
        placeholder="The one you chose for this file"
        maxLength={200}
        exact
        hidden={hidden}
        right={
          <IconButton
            icon={hidden ? 'eye' : 'eye-off'}
            label={hidden ? 'Show the backup password' : 'Hide the backup password'}
            onPress={() => setHidden(!hidden)}
          />
        }
      />
      <Tile color={colors.caution} className="rounded-2xl px-3.5 py-3">
        <Text className="text-sub text-foreground">
          This replaces everything in Nilayam on this phone with what is in the file. Anything added
          since that backup will be gone. Nilayam then starts again.
        </Text>
      </Tile>
    </TaskScreen>
  );
}
