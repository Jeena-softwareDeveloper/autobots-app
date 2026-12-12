import React from 'react';
import { useAssistantName } from '../../store/assistantNameStore';
import { Badge, type BadgeTone } from './Badge';

export interface StatusPillProps {
  status: string;
  className?: string;
}

const STATUS_MAP: Record<string, { label: string; tone: BadgeTone }> = {
  NEW: { label: 'New', tone: 'info' },
  AI_CHATTING: { label: '{assistant} Chatting', tone: 'primary' },
  HOT: { label: 'Hot Lead', tone: 'warning' },
  QUALIFIED: { label: 'Qualified', tone: 'warning' },
  FOLLOW_UP: { label: 'Follow-Up', tone: 'primary' },
  CONVERTED: { label: 'Won', tone: 'success' },
  WON: { label: 'Won', tone: 'success' },
  LOST: { label: 'Lost', tone: 'neutral' },
  DRAFT: { label: 'Draft', tone: 'neutral' },
  SENT: { label: 'Sent', tone: 'info' },
  PARTIALLY_PAID: { label: 'Partial', tone: 'warning' },
  PAID: { label: 'Paid', tone: 'success' },
  OVERDUE: { label: 'Overdue', tone: 'danger' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  CONNECTED: { label: 'Connected', tone: 'success' },
  EXPIRED: { label: 'Expired', tone: 'warning' },
  DISCONNECTED: { label: 'Disconnected', tone: 'neutral' },
  PROCESSING: { label: 'Processing', tone: 'warning' },
  READY: { label: 'Ready', tone: 'success' },
  FAILED: { label: 'Failed', tone: 'danger' },
  TRIAL: { label: 'Trial', tone: 'warning' },
  ACTIVE: { label: 'Active', tone: 'success' },
  SUSPENDED: { label: 'Suspended', tone: 'danger' }
};

export function StatusPill({
  status,
  className = ''
}: StatusPillProps): React.JSX.Element {
  const assistantName = useAssistantName();
  const resolved = STATUS_MAP[status] ?? {
    label: status.replace(/_/g, ' '),
    tone: 'neutral' as BadgeTone
  };

  return <Badge label={resolved.label.replace('{assistant}', assistantName)} tone={resolved.tone} className={className} />;
}
