// mobile/src/redux/slices/portfolioSlice.ts
import {createSlice, createAsyncThunk, PayloadAction} from '@reduxjs/toolkit';
import {unifiedApi} from '../../services/unified-api';

export interface PortfolioCompanyInfo {
  name: string;
  description: string | null;
  yearsOfExperience: number;
  completedProjects: number;
  location: string | null;
  rating: number;
  reviewsCount: number;
}

export interface PortfolioPhoto {
  id: number;
  uri: string;
  url: string;
  file_path: string;
  file_size: number | null;
  display_order: number;
  is_cover: boolean;
}

export interface PortfolioProject {
  id: number;
  user_id: number;
  title: string;
  description: string | null;
  category_id: number;
  category?: {
    id: number;
    name: string;
  };
  location: string | null;
  completed_date: string | null;
  budget: number | null;
  currency: string;
  show_budget: boolean;
  status: 'draft' | 'published' | 'pending' | 'rejected';
  rejection_reason: string | null;
  cover_image_id: number | null;
  cover_image_url: string | null;
  display_order: number;
  views_count: number;
  likes_count: number;
  photos: PortfolioPhoto[];
  created_at: string;
  updated_at: string;
}

export interface PortfolioStats {
  totalViews: number;
  totalLikes: number;
  totalResponses?: number; // Только для owner
}

export interface WorkerInfo {
  id: number;
  name: string;
  avatar: string | null;
  rating: number;
  reviewsCount: number;
  contactsAvailable: boolean;
}

export interface PortfolioState {
  companyInfo: PortfolioCompanyInfo | null;
  projects: PortfolioProject[];
  currentProject: PortfolioProject | null;
  stats: PortfolioStats | null;
  workerInfo: WorkerInfo | null;
  loading: boolean;
  error: string | null;
  filters: {
    status: string;
    sortBy: string;
  };
  isOwner: boolean;
  viewerRole: 'worker' | 'customer' | 'mediator' | 'anonymous';
}

const initialState: PortfolioState = {
  companyInfo: null,
  projects: [],
  currentProject: null,
  stats: null,
  workerInfo: null,
  loading: false,
  error: null,
  filters: {
    status: 'all',
    sortBy: 'display_order',
  },
  isOwner: false,
  viewerRole: 'anonymous',
};

/**
 * Fetch portfolio with role detection
 */
export const fetchPortfolio = createAsyncThunk(
  'portfolio/fetch',
  async (
    {workerId}: {workerId?: number},
    {getState, rejectWithValue},
  ) => {
    try {
      const state: any = getState();
      const currentUserId = state.auth.userData?.id;
      const currentUserType = state.auth.userData?.type;

      // Определяем роль viewer
      const viewerRole = !currentUserId
        ? 'anonymous'
        : currentUserType === 0
        ? 'worker'
        : currentUserType === 1
        ? 'customer'
        : 'mediator';

      // Определяем является ли owner
      const isOwner = currentUserId && (!workerId || workerId === currentUserId);

      // Используем единый endpoint /portfolio который автоматически возвращает портфолио текущего пользователя
      const response = await unifiedApi.portfolio.getMyPortfolio();

      return {
        ...response.data,
        isOwner,
        viewerRole,
      };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to load portfolio');
    }
  },
);

/**
 * Create project
 */
export const createProject = createAsyncThunk(
  'portfolio/createProject',
  async (
    projectData: {
      name: string;
      description?: string;
      type: string;
      external_url?: string;
      files?: number[];
    },
    {rejectWithValue},
  ) => {
    try {
      const response = await unifiedApi.portfolio.createProject(projectData);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create project');
    }
  },
);

/**
 * Update project
 */
export const updateProject = createAsyncThunk(
  'portfolio/updateProject',
  async (
    {id, data}: {id: number; data: any},
    {rejectWithValue},
  ) => {
    try {
      const response = await unifiedApi.portfolio.updateProject(id, data);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update project');
    }
  },
);

/**
 * Delete project
 */
export const deleteProject = createAsyncThunk(
  'portfolio/deleteProject',
  async (id: number, {rejectWithValue}) => {
    try {
      await unifiedApi.portfolio.deleteProject(id);
      return id;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to delete project');
    }
  },
);

const portfolioSlice = createSlice({
  name: 'portfolio',
  initialState,
  reducers: {
    setCurrentProject: (state, action: PayloadAction<PortfolioProject | null>) => {
      state.currentProject = action.payload;
    },
    setFilters: (
      state,
      action: PayloadAction<Partial<PortfolioState['filters']>>,
    ) => {
      state.filters = {...state.filters, ...action.payload};
    },
    clearError: state => {
      state.error = null;
    },
    resetPortfolio: state => {
      return initialState;
    },
  },
  extraReducers: builder => {
    // Fetch Portfolio
    builder
      .addCase(fetchPortfolio.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPortfolio.fulfilled, (state, action) => {
        state.loading = false;
        state.companyInfo = action.payload.companyInfo;
        state.projects = action.payload.projects || [];
        state.stats = action.payload.stats;
        state.workerInfo = action.payload.workerInfo || null;
        state.isOwner = action.payload.isOwner;
        state.viewerRole = action.payload.viewerRole;
      })
      .addCase(fetchPortfolio.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Create Project
    builder
      .addCase(createProject.pending, state => {
        state.loading = true;
      })
      .addCase(createProject.fulfilled, (state, action) => {
        state.loading = false;
        state.projects.push(action.payload);
      })
      .addCase(createProject.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Update Project
    builder
      .addCase(updateProject.pending, state => {
        state.loading = true;
      })
      .addCase(updateProject.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.projects.findIndex(p => p.id === action.payload.id);
        if (index !== -1) {
          state.projects[index] = action.payload;
        }
        if (state.currentProject?.id === action.payload.id) {
          state.currentProject = action.payload;
        }
      })
      .addCase(updateProject.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Delete Project
    builder
      .addCase(deleteProject.pending, state => {
        state.loading = true;
      })
      .addCase(deleteProject.fulfilled, (state, action) => {
        state.loading = false;
        state.projects = state.projects.filter(p => p.id !== action.payload);
        if (state.currentProject?.id === action.payload) {
          state.currentProject = null;
        }
      })
      .addCase(deleteProject.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const {setCurrentProject, setFilters, clearError, resetPortfolio} =
  portfolioSlice.actions;

export default portfolioSlice.reducer;

