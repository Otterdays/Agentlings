import type { AgentStatus } from './types';

export const STATUS_META: Record<AgentStatus, { label: string; colour: string; ink: string }> = {
  idle: { label: 'Idle', colour: '#b4bfdd', ink: '#59678f' },
  working: { label: 'Working', colour: '#7fd196', ink: '#3f8f5a' },
  walking: { label: 'Walking', colour: '#7fc0ee', ink: '#3b7fb5' },
  needs_input: { label: 'Needs you', colour: '#ffc94d', ink: '#8a5a00' },
  error: { label: 'Error', colour: '#ff8278', ink: '#c5332c' },
};
