import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Zap } from 'lucide-react-native';
import React, { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { appLabel, workflowStatusMeta } from '../../components/automations/WorkflowFlowCard';
import { AppHeader } from '../../components/layout/AppHeader';
import { ScreenWrapper } from '../../components/layout/ScreenWrapper';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Loader } from '../../components/ui/Loader';
import { ToggleSwitch } from '../../components/ui/ToggleSwitch';
import { errorPulse, lightTap, successPulse } from '../../native/haptics';
import type { AppStackParamList } from '../../navigation/navigationTypes';
import { workflowService } from '../../services/workflowService';
import { useAssistantName } from '../../store/assistantNameStore';
import { useTenantStore } from '../../store/tenantStore';
import { useToastStore } from '../../store/toastStore';
import type { WorkflowNodeDetail, WorkflowRunItem } from '../../types/workflow.types';
import { formatTimeAgoOrClock } from '../../utils/date';

type Props = NativeStackScreenProps<AppStackParamList, 'WorkflowDetail'>;

const RUN_STATUS_LABEL: Record<WorkflowRunItem['status'], string> = {
  RUNNING: 'Running',
  WAITING: 'Waiting',
  WAITING_APPROVAL: 'Needs your OK',
  COMPLETED: 'Done',
  CANCELLED: 'Stopped',
  FAILED: 'Failed'
};

const RUN_STATUS_COLOR: Record<WorkflowRunItem['status'], string> = {
  RUNNING: '#2563EB',
  WAITING: '#64748B',
  WAITING_APPROVAL: '#D97706',
  COMPLETED: '#16A34A',
  CANCELLED: '#94A3B8',
  FAILED: '#DC2626'
};

function formatNextStepTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit'
  });
}

function FlowStep({
  node,
  isLast,
  onSave,
  saving
}: {
  node: WorkflowNodeDetail;
  isLast: boolean;
  onSave: (text: string) => void;
  saving: boolean;
}): React.JSX.Element {
  const assistantName = useAssistantName();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(node.editableText ?? '');

  return (
    <View className="flex-row">
      <View className="w-8 items-center">
        <View className="mt-1 h-3 w-3 rounded-full bg-primary" />
        {!isLast ? <View className="w-0.5 flex-1 bg-slate-200" /> : null}
      </View>
      <View className="flex-1 pb-4">
        <View className="flex-row items-center justify-between">
          <Text className="flex-1 font-heading text-sm text-ink">{node.label}</Text>
          {node.editableText !== null && !editing ? (
            <TouchableOpacity
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => {
                lightTap();
                setDraft(node.editableText ?? '');
                setEditing(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Edit message for ${node.label}`}
            >
              <Pencil size={15} color="#2563EB" />
            </TouchableOpacity>
          ) : null}
        </View>
        {node.detail ? (
          <Text className="mt-0.5 font-sans text-xs text-secondary">{node.detail}</Text>
        ) : null}
        {editing ? (
          <View className="mt-2 gap-2">
            <TextInput
              value={draft}
              onChangeText={setDraft}
              multiline
              className="min-h-[88px] rounded-xl border border-slate-200 bg-white p-3 font-sans text-sm text-ink"
              textAlignVertical="top"
            />
            <Text className="font-sans text-[11px] text-secondary">
              Keep placeholders like {'{{lead.name}}'} so {assistantName} can fill in details.
            </Text>
            <View className="flex-row gap-2">
              <Button
                label="Save"
                loading={saving}
                disabled={!draft.trim()}
                onPress={() => {
                  onSave(draft.trim());
                  setEditing(false);
                }}
              />
              <Button label="Cancel" variant="ghost" onPress={() => setEditing(false)} />
            </View>
          </View>
        ) : node.editableText ? (
          <View className="mt-2 rounded-xl bg-slate-50 p-3">
            <Text className="font-sans text-[13px] leading-5 text-ink">{node.editableText}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function WorkflowDetailScreen({ navigation, route }: Props): React.JSX.Element {
  const { workflowId, name } = route.params;
  const queryClient = useQueryClient();
  const assistantName = useAssistantName();
  const activeTenantId = useTenantStore((s) => s.activeTenantId);
  const showToast = useToastStore((s) => s.showToast);

  const detailQuery = useQuery({
    queryKey: ['workflow-detail', activeTenantId, workflowId],
    queryFn: () => workflowService.getWorkflow(workflowId),
    enabled: Boolean(activeTenantId && workflowId)
  });

  const runsQuery = useQuery({
    queryKey: ['workflow-runs', activeTenantId, workflowId],
    queryFn: () => workflowService.listRuns(workflowId, 20),
    enabled: Boolean(activeTenantId && workflowId),
    refetchInterval: 30000
  });

  const updateMutation = useMutation({
    mutationFn: (payload: { enabled?: boolean; messages?: Record<string, string> }) =>
      workflowService.updateWorkflow(workflowId, payload),
    onSuccess: (updated) => {
      successPulse();
      queryClient.setQueryData(['workflow-detail', activeTenantId, workflowId], updated);
      void queryClient.invalidateQueries({ queryKey: ['workflows', activeTenantId] });
      void queryClient.invalidateQueries({ queryKey: ['blueprint', activeTenantId] });
    },
    onError: () => {
      errorPulse();
      showToast({ type: 'error', message: 'Could not update this automation. Try again.' });
    }
  });

  const workflow = detailQuery.data;
  const meta = workflow ? workflowStatusMeta(workflow.status, workflow.missingApps) : null;

  return (
    <ScreenWrapper
      edges={['top', 'bottom']}
      scrollable
      header={
        <AppHeader
          variant="contextual"
          title={workflow?.name ?? name ?? 'Automation'}
          subtitle={meta?.label}
          onBack={() => navigation.goBack()}
        />
      }
      contentClassName="gap-4"
    >
      {detailQuery.isLoading || !workflow || !meta ? (
        <Loader label="Loading automation..." />
      ) : (
        <>
          <Card className="gap-2">
            <Text className="font-sans text-sm leading-5 text-secondary">{workflow.description}</Text>
            <ToggleSwitch
              label="Automation on"
              description={
                workflow.status === 'WAITING_FOR_APP'
                  ? `Switches on once ${workflow.missingApps.map(appLabel).join(' + ')} is connected`
                  : `${assistantName} runs these steps by itself`
              }
              value={workflow.status !== 'OFF'}
              disabled={updateMutation.isPending}
              onValueChange={(next) => updateMutation.mutate({ enabled: next })}
            />
            {workflow.missingApps.length > 0 && workflow.status !== 'OFF' ? (
              <Button
                label={`Connect ${workflow.missingApps.map(appLabel).join(' + ')}`}
                variant="outline"
                onPress={() => {
                  const appKey = workflow.missingApps[0];
                  if (appKey === 'upi') {
                    navigation.navigate('BusinessProfile');
                  } else {
                    navigation.navigate('Apps', { focusAppKey: appKey, autoConnect: true });
                  }
                }}
              />
            ) : null}
          </Card>

          <Card>
            <Text className="mb-3 font-heading text-sm text-ink">How it works</Text>
            <View className="mb-3 flex-row items-center gap-2 self-start rounded-xl bg-blue-50 px-3 py-2">
              <Zap size={14} color="#2563EB" />
              <Text className="font-heading text-[13px] text-blue-700">{workflow.triggerLabel}</Text>
            </View>
            {workflow.nodes.map((node, index) => (
              <FlowStep
                key={node.id}
                node={node}
                isLast={index === workflow.nodes.length - 1}
                saving={updateMutation.isPending}
                onSave={(text) => updateMutation.mutate({ messages: { [node.id]: text } })}
              />
            ))}
          </Card>

          <Card className="gap-2.5">
            <Text className="font-heading text-sm text-ink">Recent runs</Text>
            {runsQuery.isLoading ? (
              <Loader label="Loading runs..." />
            ) : (runsQuery.data ?? []).length === 0 ? (
              <Text className="font-sans text-sm text-secondary">
                No runs yet. This starts automatically when its trigger happens.
              </Text>
            ) : (
              (runsQuery.data ?? []).map((run) => (
                <TouchableOpacity
                  key={run.id}
                  activeOpacity={run.lead ? 0.75 : 1}
                  disabled={!run.lead}
                  onPress={() => {
                    if (run.lead) navigation.navigate('LeadDetail', { leadId: run.lead.id });
                  }}
                  className="rounded-xl border border-slate-100 p-3"
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="flex-1 font-heading text-[13px] text-ink" numberOfLines={1}>
                      {run.lead?.name ?? (run.subjectType === 'tenant' ? 'Your business' : 'Invoice')}
                    </Text>
                    <Text
                      className="font-heading text-xs"
                      style={{ color: RUN_STATUS_COLOR[run.status] }}
                    >
                      {RUN_STATUS_LABEL[run.status]}
                    </Text>
                  </View>
                  <Text className="mt-0.5 font-sans text-xs text-secondary">
                    {formatTimeAgoOrClock(run.startedAt)}
                    {run.currentStep && !run.finishedAt ? ` · at "${run.currentStep}"` : ''}
                    {run.waitUntil && run.status === 'WAITING'
                      ? ` · next step ${formatNextStepTime(run.waitUntil)}`
                      : ''}
                  </Text>
                  {run.error ? (
                    <Text className="mt-0.5 font-sans text-xs text-secondary">{run.error}</Text>
                  ) : null}
                </TouchableOpacity>
              ))
            )}
          </Card>
        </>
      )}
    </ScreenWrapper>
  );
}
