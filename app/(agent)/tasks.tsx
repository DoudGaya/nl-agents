import React, { useCallback, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { api } from '../../src/lib/api';
import {
  Button,
  Copy,
  Heading,
  Message,
  Panel,
  Screen,
  ui,
} from '../../src/components/Workspace';
import { Colors } from '../../src/theme';
interface Task {
  id: string;
  title: string;
  description: string | null;
  priority: string;
  status: string;
  dueAt: string | null;
}
export default function TasksScreen() {
  const [status, setStatus] = useState('OPEN');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [acting, setActing] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const generation = useRef(0);
  const busy = useRef(false);
  const load = useCallback(
    async (next = 1) => {
      const version = next === 1 ? ++generation.current : generation.current;
      if (next > 1 && busy.current) return;
      busy.current = true;
      setLoading(true);
      setError('');
      try {
        const data = (
          await api.get<{
            data: { data: Task[]; pagination: { hasMore: boolean } };
          }>('/api/agent/tasks?limit=20&page=' + next + '&status=' + status)
        ).data;
        if (generation.current !== version) return;
        setTasks((old) =>
          next === 1
            ? data.data
            : [
                ...old,
                ...data.data.filter((t) => !old.some((o) => o.id === t.id)),
              ],
        );
        setPage(next);
        setMore(data.pagination.hasMore);
      } catch (e) {
        if (generation.current === version)
          setError(e instanceof Error ? e.message : 'Please try again.');
      } finally {
        if (generation.current === version) {
          setLoading(false);
          busy.current = false;
        }
      }
    },
    [status],
  );
  useFocusEffect(
    useCallback(() => {
      setTasks([]);
      setSelected(null);
      void load();
      return () => {
        generation.current++;
        busy.current = false;
      };
    }, [load]),
  );
  async function update(task: Task, next: 'IN_PROGRESS' | 'COMPLETED') {
    setActing(task.id);
    setError('');
    try {
      await api.patch('/api/agent/tasks/' + task.id, {
        status: next,
        ...(next === 'COMPLETED'
          ? {
              completionEvidence: {
                channel: 'NILLAR_AGENT_MOBILE',
                note: note.trim(),
                recordedAt: new Date().toISOString(),
              },
            }
          : {}),
      });
      setSelected(null);
      setNote('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setActing(null);
    }
  }
  return (
    <Screen refreshing={loading} onRefresh={() => load()}>
      <Heading
        eyebrow="ONE THING AT A TIME"
        title="Your tasks"
        subtitle="A clear plan for your next visit or follow-up."
      />
      <View style={{ flexDirection: 'row', gap: 7, flexWrap: 'wrap' }}>
        {[
          ['OPEN', 'To do'],
          ['IN_PROGRESS', 'In progress'],
          ['COMPLETED', 'Done'],
        ].map(([value, title]) => (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: status === value }}
            key={value}
            onPress={() => setStatus(value)}
            style={[ui.chip, status === value && ui.selectedChip]}
          >
            <Copy style={{ color: status === value ? '#FFF' : Colors.text }}>
              {title}
            </Copy>
          </Pressable>
        ))}
      </View>
      {error && (
        <Message
          title="Task update unavailable"
          detail={error}
          retry={() => load()}
        />
      )}
      {!loading && !tasks.length && !error && (
        <Message
          title={
            status === 'COMPLETED'
              ? 'Completed tasks will appear here'
              : 'You’re all caught up here'
          }
          detail="New assignments from Agent Operations will appear in To do."
        />
      )}
      {tasks.map((task) => (
        <Panel key={task.id}>
          <View style={ui.between}>
            <Copy
              style={[
                ui.eyebrow,
                ['HIGH', 'URGENT'].includes(task.priority) && {
                  color: Colors.warning,
                },
              ]}
            >
              {task.priority === 'NORMAL'
                ? 'ASSIGNMENT'
                : task.priority + ' PRIORITY'}
            </Copy>
            <Copy style={ui.caption}>
              {task.dueAt
                ? new Date(task.dueAt).toLocaleDateString()
                : 'No deadline'}
            </Copy>
          </View>
          <Copy style={ui.sectionTitle}>{task.title}</Copy>
          <Copy style={ui.muted}>
            {task.description || 'No extra instructions.'}
          </Copy>
          {task.status === 'OPEN' && (
            <Button
              secondary
              label="Start task"
              busy={acting === task.id}
              onPress={() => update(task, 'IN_PROGRESS')}
            />
          )}
          {task.status === 'IN_PROGRESS' &&
            (selected === task.id ? (
              <>
                <TextInput
                  accessibilityLabel="Task completion note"
                  value={note}
                  onChangeText={setNote}
                  style={[ui.input, { minHeight: 100 }]}
                  multiline
                  maxLength={500}
                  placeholder="What did you complete? (optional)"
                  placeholderTextColor={Colors.textMuted}
                />
                <Button
                  label="Confirm completed"
                  busy={acting === task.id}
                  onPress={() => update(task, 'COMPLETED')}
                />
                <Button
                  secondary
                  label="Keep working"
                  disabled={!!acting}
                  onPress={() => setSelected(null)}
                />
              </>
            ) : (
              <Button
                label="Finish task"
                onPress={() => {
                  setSelected(task.id);
                  setNote('');
                }}
              />
            ))}
        </Panel>
      ))}
      {more && (
        <Button
          secondary
          label="Load more tasks"
          busy={loading}
          onPress={() => load(page + 1)}
        />
      )}
    </Screen>
  );
}
