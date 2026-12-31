import { Button } from '@/shared/ui/button';
import { Empty } from '@/shared/ui/empty';
import { Text } from '@/shared/ui/text';
import { Lines, Tile } from '@/shared/ui/tile';
import { openAccessSettings, openAppInfo, openCoverSettings } from '@/shared/usage/device';

/** Asks for usage access, which the phone only gives through its own settings. */
export const AccessNeeded = () => (
  <>
    <Empty
      title="See where your time goes"
      text="Turn on usage access for Nilayam in your phone’s settings. It shows which apps are open and for how long, never what you do in them. Nothing leaves your phone."
      action={{ label: 'Open phone settings', onPress: openAccessSettings }}
    />
    <Tile className="gap-2 px-3.5 py-3">
      <Text className="font-semibold text-body text-foreground">Is the switch greyed out?</Text>
      <Text className="text-sub text-muted">
        Open Nilayam’s app info, tap the three dots at the top, then “Allow restricted settings”.
        Then try again.
      </Text>
      <Button label="Open app info" size="small" onPress={openAppInfo} />
    </Tile>
  </>
);

export const AccessNotice = () => (
  <Tile>
    <Lines title="Usage access is off" lines={['Limits can’t work without it.']} />
    <Button label="Allow" accessibilityLabel="Allow usage access" size="small" main onPress={openAccessSettings} />
  </Tile>
);

/** Without this the person still gets the notification. */
export const CoverNotice = () => (
  <Tile>
    <Lines
      title="Covering is off"
      lines={['Allow Nilayam to show over other apps. Until then you’ll get a notification.']}
    />
    <Button
      label="Allow"
      accessibilityLabel="Allow showing over other apps"
      size="small"
      main
      onPress={openCoverSettings}
    />
  </Tile>
);

export const Unsupported = () => (
  <Empty title="Only on Android" text="This phone doesn’t let apps see screen time." />
);
