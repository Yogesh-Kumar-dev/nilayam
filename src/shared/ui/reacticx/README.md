Components copied from [Reacticx](https://github.com/rit3zh/reacticx) v1.24.1, MIT licensed (see `LICENSE`).

Changes made here:

- `tray`: moved from the `Gesture` builder to the Gesture Handler 3 hooks. Wraps the modal in `GestureHandlerRootView`, so dragging works on Android. Spells out the full-screen position, as React Native removed `absoluteFillObject`. Opts out of the React Compiler because it writes to shared values directly.
