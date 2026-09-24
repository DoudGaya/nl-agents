import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, ApiError } from '../../src/lib/api';
import { Colors, Spacing, Radius, FontSize, FontWeight, Shadow } from '../../src/theme';

interface AgentTask {
  id: string;
  title: string;
  description: string | null;
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  dueAt: string | null;
  createdAt: string;
}

export default function TasksScreen() {
  const router = useRouter();
  const [tasks, setTasks] = useState<AgentTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get<{ data: { data: AgentTask[] } }>('/api/agent/tasks?limit=100');
      setTasks(response.data.data);
    } catch (error) {
      Alert.alert('Unable to load tasks', error instanceof ApiError ? error.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function updateTask(task: AgentTask, status: 'IN_PROGRESS' | 'COMPLETED') {
    setActing(task.id);
    try {
      await api.patch(`/api/agent/tasks/${task.id}`, {
        status,
        ...(status === 'COMPLETED' ? {
          completionEvidence: {
            channel: 'NILLAR_AGENT_MOBILE',
            recordedAt: new Date().toISOString(),
          },
        } : {}),
      });
      await load();
    } catch (error) {
      Alert.alert('Task update failed', error instanceof ApiError ? error.message : 'Please try again.');
    } finally {
      setActing(null);
    }
  }

  function completeTask(task: AgentTask) {
    Alert.alert('Complete task', 'Confirm that this field task has been completed?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Complete', onPress: () => updateTask(task, 'COMPLETED') },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Ionicons name="arrow-back" size={24} color={Colors.text} /></TouchableOpacity>
        <Text style={styles.title}>Field Tasks</Text>
        <TouchableOpacity onPress={load}><Ionicons name="refresh" size={22} color={Colors.primary} /></TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={Colors.primary} />}>
        {tasks.length === 0 && !loading ? (
          <View style={styles.empty}><Ionicons name="checkmark-done-outline" size={42} color={Colors.textMuted} /><Text style={styles.emptyTitle}>No assigned tasks</Text><Text style={styles.emptyCopy}>New field assignments from Agent Operations will appear here.</Text></View>
        ) : tasks.map(task => (
          <View key={task.id} style={[styles.card, Shadow.sm]}>
            <View style={styles.cardHeader}>
              <View style={{ flex: 1 }}><Text style={styles.taskTitle}>{task.title}</Text><Text style={styles.description}>{task.description || 'No additional instructions.'}</Text></View>
              <View style={[styles.priority, task.priority === 'URGENT' && styles.urgent]}><Text style={[styles.priorityText, task.priority === 'URGENT' && styles.urgentText]}>{task.priority}</Text></View>
            </View>
            <View style={styles.metaRow}><Text style={styles.status}>{task.status.replace(/_/g, ' ')}</Text><Text style={styles.meta}>{task.dueAt ? `Due ${new Date(task.dueAt).toLocaleString()}` : 'No deadline'}</Text></View>
            {task.status === 'OPEN' && <TouchableOpacity style={styles.primaryButton} disabled={acting === task.id} onPress={() => updateTask(task, 'IN_PROGRESS')}>{acting === task.id ? <ActivityIndicator color={Colors.primaryFg} /> : <Text style={styles.primaryText}>Start Task</Text>}</TouchableOpacity>}
            {task.status === 'IN_PROGRESS' && <TouchableOpacity style={styles.primaryButton} disabled={acting === task.id} onPress={() => completeTask(task)}>{acting === task.id ? <ActivityIndicator color={Colors.primaryFg} /> : <Text style={styles.primaryText}>Mark Completed</Text>}</TouchableOpacity>}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.lg, borderBottomWidth: 1, borderColor: Colors.border },
  title: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  content: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border, padding: Spacing.lg, gap: Spacing.md },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  taskTitle: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.text },
  description: { fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 19, marginTop: 4 },
  priority: { borderRadius: Radius.full, backgroundColor: Colors.accentLight, paddingHorizontal: Spacing.sm, paddingVertical: 4 },
  priorityText: { fontSize: 10, color: Colors.primary, fontWeight: FontWeight.bold },
  urgent: { backgroundColor: Colors.errorLight },
  urgentText: { color: Colors.error },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm },
  status: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.success },
  meta: { flex: 1, textAlign: 'right', fontSize: FontSize.xs, color: Colors.textMuted },
  primaryButton: { backgroundColor: Colors.primary, borderRadius: Radius.xl, minHeight: 46, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: Colors.primaryFg, fontSize: FontSize.sm, fontWeight: FontWeight.bold },
  empty: { alignItems: 'center', paddingVertical: Spacing.xxxl, gap: Spacing.sm },
  emptyTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  emptyCopy: { fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'center' },
});
