import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  type RefreshControlProps
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

export interface ScreenWrapperProps {
  children: React.ReactNode;
  edges?: Edge[];
  scrollable?: boolean;
  keyboardAvoiding?: boolean;
  header?: React.ReactNode;
  bottomBar?: React.ReactNode;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  noPadding?: boolean;
  contentClassName?: string;
  className?: string;
}

export function ScreenWrapper({
  children,
  edges = ['top', 'bottom'],
  scrollable = false,
  keyboardAvoiding = false,
  header,
  bottomBar,
  refreshControl,
  noPadding = false,
  contentClassName = '',
  className = ''
}: ScreenWrapperProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const hasTopEdge = edges.includes('top');
  const safeAreaEdges = header && hasTopEdge ? edges.filter((edge) => edge !== 'top') : edges;
  const paddingClass = noPadding ? '' : 'px-4 py-4';
  const body = scrollable ? (
    <ScrollView
      className="flex-1"
      contentContainerClassName={`flex-grow ${paddingClass} ${contentClassName}`}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View className={`flex-1 ${contentClassName}`}>{children}</View>
  );

  const wrappedBody = keyboardAvoiding ? (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {body}
    </KeyboardAvoidingView>
  ) : (
    body
  );

  return (
    <SafeAreaView edges={safeAreaEdges} className={`flex-1 bg-canvas ${className}`}>
      {header ? (
        <View style={{ paddingTop: hasTopEdge ? insets.top : 0, backgroundColor: '#FFFFFF' }}>
          {header}
        </View>
      ) : null}
      {wrappedBody}
      {bottomBar}
    </SafeAreaView>
  );
}
