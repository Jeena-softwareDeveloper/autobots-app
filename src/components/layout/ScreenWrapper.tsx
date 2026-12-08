import React from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';
import { useAppTheme } from '../../theme/useAppTheme';

export interface ScreenWrapperProps {
  children: React.ReactNode;
  edges?: Edge[];
  scrollable?: boolean;
  keyboardAvoiding?: boolean;
  header?: React.ReactNode;
  bottomBar?: React.ReactNode;
  noPadding?: boolean;
  contentClassName?: string;
  contentContainerStyle?: StyleProp<ViewStyle>;
  className?: string;
}

export function ScreenWrapper({
  children,
  edges = ['top', 'bottom', 'left', 'right'],
  scrollable = false,
  keyboardAvoiding = false,
  header,
  bottomBar,
  noPadding = false,
  contentClassName = '',
  contentContainerStyle,
  className = ''
}: ScreenWrapperProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();

  const hasTopEdge = edges.includes('top');
  const hasBottomEdge = edges.includes('bottom');

  let safeAreaEdges = edges;
  if (header && hasTopEdge) {
    safeAreaEdges = safeAreaEdges.filter((edge) => edge !== 'top');
  }
  if (bottomBar && hasBottomEdge) {
    safeAreaEdges = safeAreaEdges.filter((edge) => edge !== 'bottom');
  }

  const body = scrollable ? (
    <ScrollView
      style={styles.flexOne}
      contentContainerStyle={[
        styles.scrollBase,
        !noPadding ? styles.paddedContent : undefined,
        contentContainerStyle
      ]}
      contentContainerClassName={contentClassName}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      overScrollMode="never"
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flexOne, !noPadding ? styles.paddedContent : undefined]} className={contentClassName}>
      {children}
    </View>
  );

  const content = keyboardAvoiding ? (
    <KeyboardAvoidingView style={styles.flexOne} behavior="padding">
      {body}
      {bottomBar}
    </KeyboardAvoidingView>
  ) : (
    <>
      {body}
      {bottomBar}
    </>
  );

  return (
    <SafeAreaView
      edges={safeAreaEdges}
      style={[styles.safeRoot, { backgroundColor: colors.canvas }]}
      className={className}
    >
      {header ? (
        <View
          style={{
            paddingTop: hasTopEdge ? insets.top : 0,
            backgroundColor: colors.surface
          }}
        >
          {header}
        </View>
      ) : null}
      {content}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeRoot: {
    flex: 1
  },
  flexOne: {
    flex: 1
  },
  scrollBase: {
    flexGrow: 1
  },
  paddedContent: {
    paddingHorizontal: 16,
    paddingVertical: 16
  }
});
