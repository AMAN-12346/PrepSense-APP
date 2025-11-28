import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef();

export function resetTo(routeName) {
  console.log("🧭 Resetting navigation to:", routeName);
  if (navigationRef.isReady()) {
    navigationRef.reset({
      index: 0,
      routes: [{ name: routeName }],
    });
  } else {
    console.warn("Navigation is not ready yet.");
  }
}
