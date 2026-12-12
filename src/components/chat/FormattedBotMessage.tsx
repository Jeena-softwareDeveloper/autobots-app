import {
  BarChart2,
  ChevronRight,
  Receipt,
  Rocket,
  Sparkles,
  Users,
  Wallet
} from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { lightTap } from '../../native/haptics';
import { useResponsiveScale } from '../../theme/responsive';
import { FONT_FAMILY } from '../../theme/typography';
import { useAppTheme } from '../../theme/useAppTheme';

export interface TaskMenuItem {
  key: string;
  title: string;
  subtitle: string;
  prompt: string;
  icon?: 'receipt' | 'wallet' | 'users' | 'chart' | 'rocket' | 'sparkles';
}

const LIST_ITEM_RE = /^\s*(?:[-•*]|\d+[.)])\s+/;

function collapseBlankLines(text: string): string {
  return text.replace(/\n{3,}/g, '\n\n').trim();
}

function renderTaskIcon(
  icon: TaskMenuItem['icon'],
  key: string,
  color: string
): React.JSX.Element {
  const hint = `${icon ?? ''} ${key}`.toLowerCase();
  if (hint.includes('receipt') || hint.includes('bill') || hint.includes('invoice')) {
    return <Receipt size={17} strokeWidth={2} color={color} />;
  }
  if (hint.includes('wallet') || hint.includes('due') || hint.includes('pay')) {
    return <Wallet size={17} strokeWidth={2} color={color} />;
  }
  if (hint.includes('user') || hint.includes('lead')) {
    return <Users size={17} strokeWidth={2} color={color} />;
  }
  if (hint.includes('chart') || hint.includes('brief') || hint.includes('dash')) {
    return <BarChart2 size={17} strokeWidth={2} color={color} />;
  }
  if (hint.includes('rocket') || hint.includes('growth') || hint.includes('idea')) {
    return <Rocket size={17} strokeWidth={2} color={color} />;
  }
  return <Sparkles size={17} strokeWidth={2} color={color} />;
}

/**
 * Renders inline bold (`**text**`), markdown headings, key-value lead-in headers
 * (e.g. `Here is today's snapshot:` or `Today's leads: 0`), and code pills (`` `text` ``)
 * with clear typographic hierarchy.
 */
export function RichInlineText({
  text,
  fontSize,
  lineHeight,
  onPressCodeToken
}: {
  text: string;
  fontSize: number;
  lineHeight: number;
  onPressCodeToken?: (token: string) => void;
}): React.JSX.Element {
  const { colors, isDark } = useAppTheme();

  const lines = useMemo(() => text.split(/\r?\n/), [text]);

  const renderInlineTokens = (line: string, forceBold = false): React.ReactNode => {
    const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
    const parts: Array<{ kind: 'text' | 'bold' | 'code'; value: string }> = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ kind: 'text', value: line.slice(lastIndex, match.index) });
      }
      const raw = match[0];
      if (raw.startsWith('**') && raw.endsWith('**')) {
        parts.push({ kind: 'bold', value: raw.slice(2, -2) });
      } else if (raw.startsWith('`') && raw.endsWith('`')) {
        parts.push({ kind: 'code', value: raw.slice(1, -1) });
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < line.length) {
      parts.push({ kind: 'text', value: line.slice(lastIndex) });
    }

    return parts.map((tok, index) => {
      if (tok.kind === 'bold' || forceBold) {
        return (
          <Text
            key={index}
            style={{ fontFamily: FONT_FAMILY.bold, fontWeight: '700' }}
          >
            {tok.value}
          </Text>
        );
      }
      if (tok.kind === 'code') {
        return (
          <Text
            key={index}
            onPress={
              onPressCodeToken
                ? () => {
                    lightTap();
                    onPressCodeToken(tok.value);
                  }
                : undefined
            }
            style={{
              fontFamily: FONT_FAMILY.semibold,
              color: isDark ? '#5EEAD4' : '#0F766E',
              backgroundColor: isDark ? '#134E4A' : '#E6F7F1'
            }}
          >
            {` ${tok.value} `}
          </Text>
        );
      }
      return <React.Fragment key={index}>{tok.value.replace(/\*\*/g, '')}</React.Fragment>;
    });
  };

  return (
    <Text
      style={{
        fontFamily: FONT_FAMILY.regular,
        fontSize,
        lineHeight,
        color: colors.textPrimary
      }}
    >
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        const headingMatch = /^#{1,6}\s+(.+)$/.exec(trimmed);
        const isSectionHeader =
          Boolean(headingMatch) ||
          (trimmed.endsWith(':') && trimmed.length <= 75 && !/^\d+\./.test(trimmed));
        const keyValueMatch =
          !isSectionHeader && !/^\d+\./.test(trimmed)
            ? /^([^:]{2,32}:)\s+(.+)$/.exec(rawLine)
            : null;

        let content: React.ReactNode;
        if (headingMatch?.[1]) {
          content = renderInlineTokens(headingMatch[1], true);
        } else if (isSectionHeader) {
          content = renderInlineTokens(rawLine, true);
        } else if (keyValueMatch?.[1] && keyValueMatch[2] !== undefined) {
          content = (
            <>
              <Text style={{ fontFamily: FONT_FAMILY.semibold, fontWeight: '600' }}>
                {keyValueMatch[1]}{' '}
              </Text>
              {renderInlineTokens(keyValueMatch[2])}
            </>
          );
        } else {
          content = renderInlineTokens(rawLine);
        }

        return (
          <React.Fragment key={idx}>
            {idx > 0 ? '\n' : null}
            {content}
          </React.Fragment>
        );
      })}
    </Text>
  );
}

type MessageBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'listItem'; text: string };

function parseMessageBlocks(rawText: string): MessageBlock[] {
  const normalized = collapseBlankLines(rawText);
  if (!normalized) {
    return [];
  }

  const paragraphs = normalized.split(/\n{2,}/);
  const blocks: MessageBlock[] = [];

  for (const paragraph of paragraphs) {
    const lines = paragraph.split(/\r?\n/);
    const listLines = lines.filter((line) => LIST_ITEM_RE.test(line));
    const allList =
      listLines.length === lines.length &&
      lines.every((line) => LIST_ITEM_RE.test(line) || !line.trim());

    if (allList || (listLines.length >= 2 && listLines.length === lines.filter((l) => l.trim()).length)) {
      for (const line of lines) {
        if (!line.trim()) continue;
        blocks.push({
          kind: 'listItem',
          text: line.replace(LIST_ITEM_RE, '').trim()
        });
      }
      continue;
    }

    // Mixed paragraph: peel list lines into their own blocks, keep prose together.
    let proseBuf: string[] = [];
    const flushProse = () => {
      if (proseBuf.length === 0) return;
      blocks.push({ kind: 'paragraph', text: proseBuf.join('\n') });
      proseBuf = [];
    };

    for (const line of lines) {
      if (LIST_ITEM_RE.test(line)) {
        flushProse();
        blocks.push({
          kind: 'listItem',
          text: line.replace(LIST_ITEM_RE, '').trim()
        });
      } else if (line.trim()) {
        proseBuf.push(line);
      }
    }
    flushProse();
  }

  return blocks;
}

function DenseBotBody({
  text,
  onRunPrompt
}: {
  text: string;
  onRunPrompt?: (prompt: string) => void;
}): React.JSX.Element {
  const { colors } = useAppTheme();
  const { rf } = useResponsiveScale();
  const fontSize = rf(14.5);
  const lineHeight = rf(21);
  const blocks = useMemo(() => parseMessageBlocks(text), [text]);

  return (
    <View style={styles.bodyStack}>
      {blocks.map((block, index) => {
        const isLast = index === blocks.length - 1;
        if (block.kind === 'listItem') {
          return (
            <View
              key={`li-${index}`}
              style={[styles.listItemRow, !isLast ? styles.listItemSpacing : null]}
            >
              <Text style={[styles.listBullet, { fontSize, lineHeight, color: colors.textMuted }]}>
                {'•'}
              </Text>
              <View style={styles.listItemBody}>
                <RichInlineText
                  text={block.text}
                  fontSize={fontSize}
                  lineHeight={lineHeight}
                  onPressCodeToken={onRunPrompt}
                />
              </View>
            </View>
          );
        }

        return (
          <View key={`p-${index}`} style={!isLast ? styles.paragraphSpacing : null}>
            <RichInlineText
              text={block.text}
              fontSize={fontSize}
              lineHeight={lineHeight}
              onPressCodeToken={onRunPrompt}
            />
          </View>
        );
      })}
    </View>
  );
}

export function TaskMenuCard({
  tasks,
  footerHint,
  onSelectTask
}: {
  tasks: TaskMenuItem[];
  footerHint?: string;
  onSelectTask?: (prompt: string) => void;
}): React.JSX.Element {
  const { colors, isDark } = useAppTheme();
  const { rf } = useResponsiveScale();

  const outerBg = isDark ? '#18181B' : '#FFFFFF';
  const outerBorder = isDark ? '#27272A' : '#E5E7EB';
  const rowBg = isDark ? '#202024' : '#F8FAFC';
  const rowBorder = isDark ? '#2E2E35' : '#EEF2F6';
  const iconBoxBg = isDark ? '#12352C' : '#E6F7F1';
  const iconColor = isDark ? '#34D399' : '#0D9488';

  return (
    <View style={styles.taskCardContainer}>
      <View
        style={[
          styles.taskCardShell,
          {
            backgroundColor: outerBg,
            borderColor: outerBorder
          }
        ]}
      >
        {tasks.map((task) => (
          <TouchableOpacity
            key={task.key}
            activeOpacity={0.78}
            onPress={() => {
              lightTap();
              onSelectTask?.(task.prompt);
            }}
            style={[
              styles.taskRow,
              {
                backgroundColor: rowBg,
                borderColor: rowBorder
              }
            ]}
            accessibilityRole="button"
            accessibilityLabel={task.title}
          >
            <View style={[styles.taskIconBox, { backgroundColor: iconBoxBg }]}>
              {renderTaskIcon(task.icon, task.key, iconColor)}
            </View>
            <View style={styles.taskTextCol}>
              <Text
                numberOfLines={1}
                style={[
                  styles.taskTitle,
                  { fontSize: rf(14), color: colors.textPrimary }
                ]}
              >
                {task.title}
              </Text>
              <Text
                numberOfLines={2}
                style={[
                  styles.taskSubtitle,
                  { fontSize: rf(12), color: colors.textSecondary }
                ]}
              >
                {task.subtitle}
              </Text>
            </View>
            <ChevronRight size={16} strokeWidth={2} color={colors.textMuted} />
          </TouchableOpacity>
        ))}
      </View>

      {footerHint ? (
        <View style={styles.footerHintWrap}>
          <RichInlineText
            text={collapseBlankLines(footerHint)}
            fontSize={rf(13)}
            lineHeight={rf(19)}
            onPressCodeToken={onSelectTask}
          />
        </View>
      ) : null}
    </View>
  );
}

interface ParsedBulletReply {
  intro: string;
  items: TaskMenuItem[];
  outro: string;
}

function parseBulletTasks(rawText: string): ParsedBulletReply | null {
  const lines = collapseBlankLines(rawText).split(/\r?\n/);
  const bulletRegex = /^\s*[-•*]\s*(?:[^\w*]+\s*)?(?:\*\*([^*]+)\*\*|([^—:-]{2,36}))\s*(?:—|-|:)\s*(.+)$/;
  const introLines: string[] = [];
  const outroLines: string[] = [];
  const items: TaskMenuItem[] = [];
  let seenBullets = false;

  for (const line of lines) {
    const match = bulletRegex.exec(line);
    if (match) {
      seenBullets = true;
      const title = (match[1] ?? match[2] ?? '').replace(/\*\*/g, '').trim();
      const subtitle = (match[3] ?? '').replace(/\*\*/g, '').trim();
      if (title) {
        items.push({
          key: `parsed-${items.length}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          title,
          subtitle,
          prompt: title
        });
      }
    } else if (!seenBullets) {
      if (line.trim()) {
        introLines.push(line.trim());
      }
    } else if (line.trim()) {
      outroLines.push(line.trim());
    }
  }

  if (items.length < 2) {
    return null;
  }

  return {
    intro: introLines.join('\n'),
    items,
    outro: outroLines.join('\n')
  };
}

export function FormattedBotMessage({
  text,
  hasWidget,
  onRunPrompt
}: {
  text: string;
  hasWidget?: boolean;
  onRunPrompt?: (prompt: string) => void;
}): React.JSX.Element {
  const normalized = useMemo(() => collapseBlankLines(text), [text]);

  const parsed = useMemo(
    () => (hasWidget ? null : parseBulletTasks(normalized)),
    [hasWidget, normalized]
  );

  if (parsed) {
    return (
      <View style={styles.formattedStack}>
        {parsed.intro ? (
          <DenseBotBody text={parsed.intro} onRunPrompt={onRunPrompt} />
        ) : null}
        <TaskMenuCard
          tasks={parsed.items}
          footerHint={parsed.outro || undefined}
          onSelectTask={onRunPrompt}
        />
      </View>
    );
  }

  return <DenseBotBody text={normalized} onRunPrompt={onRunPrompt} />;
}

const styles = StyleSheet.create({
  formattedStack: {
    gap: 10
  },
  bodyStack: {
    width: '100%'
  },
  paragraphSpacing: {
    marginBottom: 8
  },
  listItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingLeft: 14
  },
  listItemSpacing: {
    marginBottom: 6
  },
  listBullet: {
    width: 14,
    marginLeft: -14,
    fontFamily: FONT_FAMILY.regular
  },
  listItemBody: {
    flex: 1
  },
  taskCardContainer: {
    marginTop: 10,
    gap: 10
  },
  taskCardShell: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 8,
    gap: 7
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 10
  },
  taskIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  taskTextCol: {
    flex: 1,
    gap: 2
  },
  taskTitle: {
    fontFamily: FONT_FAMILY.semibold
  },
  taskSubtitle: {
    fontFamily: FONT_FAMILY.regular
  },
  footerHintWrap: {
    paddingLeft: 2
  }
});
