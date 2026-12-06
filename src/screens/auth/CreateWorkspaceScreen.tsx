import React from 'react';
import { OnboardingScreen, type OnboardingScreenProps } from './OnboardingScreen';

export function CreateWorkspaceScreen(
  props: OnboardingScreenProps
): React.JSX.Element {
  return <OnboardingScreen {...props} />;
}
