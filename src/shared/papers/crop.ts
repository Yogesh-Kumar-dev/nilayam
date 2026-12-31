type Size = { width: number; height: number };
/** Part of a photo, in its own pixels. */
export type Area = Size & { originX: number; originY: number };
/** How far the photo was moved from the middle of the frame, and how close it is. */
export type View = { x: number; y: number; scale: number };

export const CLOSEST = 10;

/** At a scale of 1 the photo just covers the frame. */
export const coverOf = (photo: Size, frame: Size) =>
  Math.max(frame.width / photo.width, frame.height / photo.height);

/** The nearest view with no gap between the photo and the frame. */
export function within(view: View, photo: Size, frame: Size): View {
  'worklet';
  const scale = Math.min(CLOSEST, Math.max(1, view.scale));
  const size = scale * Math.max(frame.width / photo.width, frame.height / photo.height);
  const farX = (photo.width * size - frame.width) / 2;
  const farY = (photo.height * size - frame.height) / 2;
  // What is in the middle stays there when the closeness changes.
  const by = scale / view.scale;
  return {
    x: Math.min(farX, Math.max(-farX, view.x * by)),
    y: Math.min(farY, Math.max(-farY, view.y * by)),
    scale,
  };
}

/** What shows in the frame. Always whole pixels inside the photo. */
export function areaOf(view: View, photo: Size, frame: Size): Area {
  const { x, y, scale } = within(view, photo, frame);
  const size = scale * coverOf(photo, frame);
  const width = Math.min(photo.width, Math.max(1, Math.round(frame.width / size)));
  const height = Math.min(photo.height, Math.max(1, Math.round(frame.height / size)));
  const start = (whole: number, part: number, moved: number) =>
    Math.min(whole - part, Math.max(0, Math.round((whole - part) / 2 - moved / size)));
  return {
    originX: start(photo.width, width, x),
    originY: start(photo.height, height, y),
    width,
    height,
  };
}
