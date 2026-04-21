import { create } from 'zustand';
import type { GenerationTask, TaskStatus } from '@/lib/types';
import * as generationApi from '@/lib/api/generation';

interface GenerationState {
  tasks: GenerationTask[];
  currentTask: GenerationTask | null;
  isLoading: boolean;
  isCreating: boolean;
  setIsCreating: (value: boolean) => void;
  createTask: (type: 'character' | 'motion_transfer', data: unknown) => Promise<GenerationTask>;
  fetchTasks: (params?: { type?: string; status?: string; page?: number }) => Promise<void>;
  fetchTask: (id: string) => Promise<void>;
  pollTaskStatus: (taskId: string) => void;
  clearCurrentTask: () => void;
  setCurrentTask: (task: GenerationTask) => void;
  addTask: (task: GenerationTask) => void;
}

export const useGenerationStore = create<GenerationState>((set, get) => ({
  tasks: [],
  currentTask: null,
  isLoading: false,
  isCreating: false,

  setIsCreating: (value) => set({ isCreating: value }),

  setCurrentTask: (task) => set({ currentTask: task }),

  addTask: (task) => set((state) => ({ tasks: [task, ...state.tasks] })),

  createTask: async (type, data) => {
    set({ isCreating: true });
    try {
      let task: GenerationTask;
      if (type === 'character') {
        task = await generationApi.createCharacterGen(
          data as Parameters<typeof generationApi.createCharacterGen>[0]
        );
      } else {
        task = await generationApi.createMotionTransfer(
          data as Parameters<typeof generationApi.createMotionTransfer>[0]
        );
      }
      set((state) => ({
        currentTask: task,
        tasks: [task, ...state.tasks],
        isCreating: false,
      }));
      // 开始轮询
      get().pollTaskStatus(task.id);
      return task;
    } catch (error) {
      set({ isCreating: false });
      throw error;
    }
  },

  fetchTasks: async (params) => {
    set({ isLoading: true });
    try {
      const response = await generationApi.getTasks(params);
      set({ tasks: response.items, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  fetchTask: async (id) => {
    try {
      const task = await generationApi.getTask(id);
      set({ currentTask: task });
    } catch (error) {
      console.error('获取任务详情失败:', error);
    }
  },

  pollTaskStatus: (taskId) => {
    const poll = async () => {
      try {
        const task = await generationApi.getTask(taskId);
        set({ currentTask: task });

        // 更新任务列表中的对应任务
        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === taskId ? task : t)),
        }));

        // 如果任务还在进行中，继续轮询
        if (task.status === 'pending' || task.status === 'processing' || task.status === 'queued') {
          setTimeout(poll, 3000);
        }
      } catch {
        // 轮询失败，停止
      }
    };

    poll();
  },

  clearCurrentTask: () => {
    set({ currentTask: null });
  },
}));
