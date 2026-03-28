import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme";
import { Screen } from "@/components/layout/Screen";
import { Button, Card, EmptyState, SectionHeader, TextInput, Toggle } from "@/components/ui";
import { useCreateWorkflow, useToggleWorkflow, useUpdateWorkflow, useWorkflows } from "@/hooks";
import type { Workflow, WorkflowStep } from "@/types";

const STEP_TYPES: WorkflowStep["type"][] = ["sms", "email", "push", "wait", "condition"];

function createEmptyStep(order: number): WorkflowStep {
  return {
    id: `temp-${order}`,
    type: "sms",
    config: {},
    order,
  };
}

export function WorkflowsScreen() {
  const { theme } = useTheme();
  const { data: workflows, isLoading, refetch } = useWorkflows();
  const createWorkflow = useCreateWorkflow();
  const toggleWorkflow = useToggleWorkflow();
  const updateWorkflow = useUpdateWorkflow();
  const [showComposer, setShowComposer] = useState(false);
  const [editingWorkflow, setEditingWorkflow] = useState<Workflow | null>(null);
  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState("");
  const [isEnabled, setIsEnabled] = useState(true);
  const [steps, setSteps] = useState<Array<WorkflowStep & { configText: string }>>([]);
  const [error, setError] = useState("");

  const openComposer = (workflow?: Workflow) => {
    setEditingWorkflow(workflow ?? null);
    setName(workflow?.name ?? "");
    setTrigger(workflow?.trigger ?? "");
    setIsEnabled(workflow?.isEnabled ?? true);
    setSteps(
      workflow?.steps?.map((step) => ({
        ...step,
        configText: JSON.stringify(step.config ?? {}, null, 2),
      })) ?? [{ ...createEmptyStep(1), configText: "{}" }]
    );
    setError("");
    setShowComposer(true);
  };

  const handleSave = async () => {
    if (!name.trim() || !trigger.trim()) {
      setError("Workflow name and trigger are required.");
      return;
    }

    try {
      const payload = {
        name: name.trim(),
        trigger: trigger.trim(),
        isEnabled,
        steps: steps.map((step, index) => ({
          type: step.type,
          order: index + 1,
          config: step.configText.trim() ? JSON.parse(step.configText) : {},
        })),
      };

      if (editingWorkflow) {
        await updateWorkflow.mutateAsync({ id: editingWorkflow.id, data: payload });
      } else {
        await createWorkflow.mutateAsync(payload);
      }

      setShowComposer(false);
    } catch {
      setError("Each step config must be valid JSON.");
    }
  };

  return (
    <Screen onRefresh={refetch} refreshing={isLoading}>
      <SectionHeader title="Workflows" action="+ New" onAction={() => openComposer()} />

      {!workflows?.length && !isLoading ? (
        <EmptyState
          title="No workflows configured"
          description="Automations will appear here once they are added to your business."
          actionLabel="Create Workflow"
          onAction={() => openComposer()}
        />
      ) : null}

      {(workflows || []).map((workflow) => (
        <Card key={workflow.id} style={{ marginBottom: 10 }}>
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: theme.colors.text }]}>{workflow.name}</Text>
              <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
                Trigger: {workflow.trigger}
              </Text>
            </View>
            <Toggle
              value={workflow.isEnabled}
              onValueChange={(enabled) => toggleWorkflow.mutate({ id: workflow.id, enabled })}
            />
          </View>
          <Text style={[styles.stepsLabel, { color: theme.colors.textDim }]}>
            {workflow.steps.length} steps configured
          </Text>
          {workflow.steps.map((step) => (
            <View key={step.id} style={[styles.stepRow, { borderTopColor: theme.colors.border }]}>
              <Text style={{ color: theme.colors.text }}>{step.order}. {step.type}</Text>
            </View>
          ))}
          <Button label="Edit Workflow" size="sm" variant="outline" onPress={() => openComposer(workflow)} style={{ marginTop: 12 }} />
        </Card>
      ))}

      <Modal visible={showComposer} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.background }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[theme.typography.h3, { color: theme.colors.text, marginBottom: 12 }]}>
                {editingWorkflow ? "Edit Workflow" : "Create Workflow"}
              </Text>
              <TextInput label="Workflow Name" value={name} onChangeText={setName} />
              <TextInput label="Trigger" value={trigger} onChangeText={setTrigger} />
              <View style={styles.toggleRow}>
                <Text style={{ color: theme.colors.text }}>Enabled</Text>
                <Toggle value={isEnabled} onValueChange={setIsEnabled} />
              </View>

              <Text style={[styles.stepsLabel, { color: theme.colors.textDim }]}>STEPS</Text>
              {steps.map((step, index) => (
                <Card key={step.id} style={{ marginBottom: 10 }}>
                  <Text style={{ color: theme.colors.text, marginBottom: 8 }}>Step {index + 1}</Text>
                  <View style={styles.stepTypeRow}>
                    {STEP_TYPES.map((type) => (
                      <Pressable
                        key={type}
                        onPress={() =>
                          setSteps((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, type } : item
                            )
                          )
                        }
                        style={[
                          styles.stepTypeChip,
                          {
                            borderColor: step.type === type ? theme.colors.primary : theme.colors.border,
                            backgroundColor: step.type === type ? `${theme.colors.primary}16` : "transparent",
                          },
                        ]}
                      >
                        <Text style={{ color: step.type === type ? theme.colors.primary : theme.colors.textMuted }}>
                          {type}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <TextInput
                    label="Config JSON"
                    value={step.configText}
                    onChangeText={(value) =>
                      setSteps((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, configText: value } : item
                        )
                      )
                    }
                    multiline
                    numberOfLines={4}
                  />
                  {steps.length > 1 ? (
                    <Button
                      label="Remove Step"
                      variant="ghost"
                      size="sm"
                      onPress={() =>
                        setSteps((current) =>
                          current
                            .filter((_, itemIndex) => itemIndex !== index)
                            .map((item, orderIndex) => ({ ...item, order: orderIndex + 1 }))
                        )
                      }
                    />
                  ) : null}
                </Card>
              ))}

              <Button
                label="+ Add Step"
                variant="outline"
                onPress={() =>
                  setSteps((current) => [
                    ...current,
                    { ...createEmptyStep(current.length + 1), configText: "{}" },
                  ])
                }
                fullWidth
              />

              {error ? <Text style={[styles.errorText, { color: theme.colors.danger }]}>{error}</Text> : null}

              <Button
                label={editingWorkflow ? "Save Workflow" : "Create Workflow"}
                onPress={handleSave}
                loading={createWorkflow.isPending || updateWorkflow.isPending}
                fullWidth
                style={{ marginTop: 12 }}
              />
              <Button
                label="Close"
                variant="ghost"
                onPress={() => setShowComposer(false)}
                fullWidth
                style={{ marginTop: 8 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
  },
  subtitle: {
    fontSize: 12,
    marginTop: 4,
  },
  stepsLabel: {
    fontSize: 11,
    marginTop: 12,
    marginBottom: 4,
  },
  stepRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  modalSheet: {
    padding: 20,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: "88%",
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  stepTypeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  stepTypeChip: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  errorText: {
    marginTop: 10,
    fontSize: 12,
    textAlign: "center",
  },
});
