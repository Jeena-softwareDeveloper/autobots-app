import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import React, { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';
import wingedBotModel from '../../assets/models/winged_bot.glb';
import { buildDancingBotHtml, type BotAnimationMode } from './dancingBotHtml';

let modelBase64Promise: Promise<string> | null = null;

function loadModelBase64(): Promise<string> {
  if (!modelBase64Promise) {
    modelBase64Promise = (async () => {
      const asset = Asset.fromModule(wingedBotModel);
      await asset.downloadAsync();
      if (!asset.localUri) throw new Error('Bot model asset has no local URI');
      return new File(asset.localUri).base64();
    })().catch((err: unknown) => {
      modelBase64Promise = null;
      throw err;
    });
  }
  return modelBase64Promise;
}

export interface DancingBotProps {
  height: number;
  width?: number;
  style?: StyleProp<ViewStyle>;
  mode?: BotAnimationMode;
  /** Stops the animation loop while kept mounted off-screen, so it can reappear instantly. */
  paused?: boolean;
}

/** The animated 3D Jeenu bot in a transparent WebView; renders a blank box until the model is loaded. */
export function DancingBot({
  height,
  width,
  style,
  mode = 'dance',
  paused = false
}: DancingBotProps): React.JSX.Element | null {
  const [modelBase64, setModelBase64] = useState<string | null>(null);
  const webviewRef = useRef<ComponentRef<typeof WebView>>(null);

  const syncPaused = useCallback(() => {
    webviewRef.current?.injectJavaScript(`window.setBotPaused && window.setBotPaused(${paused}); true;`);
  }, [paused]);

  useEffect(syncPaused, [syncPaused]);

  useEffect(() => {
    let cancelled = false;
    loadModelBase64()
      .then((base64) => {
        if (!cancelled) setModelBase64(base64);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const html = useMemo(
    () => (modelBase64 ? buildDancingBotHtml(modelBase64, mode) : null),
    [modelBase64, mode]
  );
  if (!html) return <View style={[{ height, width }, style]} />;

  return (
    <View style={[styles.wrap, { height, width }, style]} pointerEvents="none">
      <WebView
        ref={webviewRef}
        onLoadEnd={syncPaused}
        source={{ html, baseUrl: 'https://localhost/' }}
        originWhitelist={['*']}
        style={styles.webview}
        containerStyle={styles.webview}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        androidLayerType="hardware"
        javaScriptEnabled
        setSupportMultipleWindows={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden'
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent'
  }
});
