import type { Topic } from '@/types';

export const frontendTopic: Topic = {
    id: 'frontend',
    title: 'Frontend Patterns',
    shortTitle: 'Frontend',
    description:
        'Modern frontend architecture patterns for building maintainable, scalable React applications with clean state management and component design.',
    icon: 'Layout',
    color: 'cyan',
    principles: [
        {
            id: 'component-composition',
            title: 'Component Composition',
            shortTitle: 'Composition',
            description:
                'Build complex UIs from simple, reusable components using composition over configuration. Avoid prop drilling and overly configurable components.',
            keyPoints: [
                'Small components with single responsibilities',
                'Use children and render props for flexibility',
                'Compound components for related functionality',
                'Avoid boolean props that toggle behavior',
            ],
            examples: [
                {
                    title: 'Over-configured monolithic component',
                    language: 'tsx',
                    isGood: false,
                    description: 'Too many props, impossible to maintain or extend',
                    code: `// Monolithic component with dozens of props
<DataTable
  data={users}
  columns={columns}
  sortable={true}
  filterable={true}
  paginated={true}
  pageSize={20}
  pageSizeOptions={[10, 20, 50]}
  selectable={true}
  multiSelect={true}
  onSelectionChange={handleSelection}
  expandable={true}
  expandedRowRender={renderExpandedRow}
  loading={isLoading}
  loadingComponent={<Spinner />}
  emptyState={<EmptyState />}
  errorState={error && <ErrorDisplay error={error} />}
  headerSticky={true}
  headerActions={<Button>Export</Button>}
  rowActions={(row) => <RowActions row={row} />}
  onRowClick={handleRowClick}
  onRowDoubleClick={handleDoubleClick}
  rowClassName={(row) => row.status === 'active' ? 'active' : ''}
  virtualized={true}
  virtualizedThreshold={1000}
  // 30 more props...
/>

// Problems:
// - Impossible to remember all props
// - Many props are mutually exclusive
// - Hard to customize behavior not covered by props
// - Component source is thousands of lines`,
                },
                {
                    title: 'Composable compound components',
                    language: 'tsx',
                    isGood: true,
                    description: 'Flexible composition with clear, focused components',
                    code: `// Compound component pattern - compose what you need
<DataTable data={users}>
  <DataTable.Toolbar>
    <DataTable.Search placeholder="Search users..." />
    <DataTable.Filters>
      <SelectFilter field="role" options={roleOptions} />
      <DateRangeFilter field="createdAt" />
    </DataTable.Filters>
    <Button onClick={handleExport}>Export</Button>
  </DataTable.Toolbar>

  <DataTable.Header sticky>
    <DataTable.SelectAll />
    <DataTable.Column field="name" sortable>Name</DataTable.Column>
    <DataTable.Column field="email" sortable>Email</DataTable.Column>
    <DataTable.Column field="role">Role</DataTable.Column>
    <DataTable.Column>Actions</DataTable.Column>
  </DataTable.Header>

  <DataTable.Body>
    {(row) => (
      <DataTable.Row key={row.id} onClick={() => handleRowClick(row)}>
        <DataTable.SelectRow />
        <DataTable.Cell>{row.name}</DataTable.Cell>
        <DataTable.Cell>{row.email}</DataTable.Cell>
        <DataTable.Cell><RoleBadge role={row.role} /></DataTable.Cell>
        <DataTable.Cell>
          <RowActions user={row} onEdit={handleEdit} onDelete={handleDelete} />
        </DataTable.Cell>
      </DataTable.Row>
    )}
  </DataTable.Body>

  <DataTable.Pagination pageSize={20} />

  <DataTable.EmptyState>
    <EmptyUsersIllustration />
    <p>No users found</p>
  </DataTable.EmptyState>
</DataTable>

// Implementation using React Context
const DataTableContext = createContext<DataTableContextValue | null>(null);

function DataTable({ data, children }: DataTableProps) {
  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(0);

  const sortedData = useMemo(() => {
    if (!sortConfig) return data;
    return [...data].sort((a, b) => {
      const aVal = a[sortConfig.field];
      const bVal = b[sortConfig.field];
      return sortConfig.direction === 'asc' ? compare(aVal, bVal) : compare(bVal, aVal);
    });
  }, [data, sortConfig]);

  return (
    <DataTableContext.Provider value={{ 
      data: sortedData, 
      sortConfig, 
      setSortConfig,
      selectedIds,
      setSelectedIds,
      page,
      setPage,
    }}>
      <div className="data-table">{children}</div>
    </DataTableContext.Provider>
  );
}

// Sub-components access context
DataTable.Column = function Column({ field, sortable, children }: ColumnProps) {
  const { sortConfig, setSortConfig } = useDataTableContext();
  
  const handleSort = () => {
    if (!sortable || !field) return;
    setSortConfig(current => ({
      field,
      direction: current?.field === field && current.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  return (
    <th onClick={sortable ? handleSort : undefined}>
      {children}
      {sortable && sortConfig?.field === field && (
        <SortIcon direction={sortConfig.direction} />
      )}
    </th>
  );
};`,
                },
            ],
        },
        {
            id: 'state-colocation',
            title: 'State Colocation',
            shortTitle: 'State Colocation',
            description:
                'Keep state as close as possible to where it\'s used. Avoid lifting state unnecessarily or putting everything in global state.',
            keyPoints: [
                'Start with local state, lift only when needed',
                'Colocate state with the UI that uses it',
                'Global state for truly global data only',
                'Derived state should be computed, not stored',
            ],
            examples: [
                {
                    title: 'Everything in global state',
                    language: 'tsx',
                    isGood: false,
                    description: 'Form state and UI state in Redux - overkill and complex',
                    code: `// store/formSlice.ts - Why is form state global?
const formSlice = createSlice({
  name: 'form',
  initialState: {
    searchQuery: '',
    isDropdownOpen: false,
    selectedTab: 'details',
    formValues: { name: '', email: '', phone: '' },
    formErrors: {},
    isSubmitting: false,
    tooltipVisible: false,
    modalOpen: false,
  },
  reducers: {
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    toggleDropdown: (state) => {
      state.isDropdownOpen = !state.isDropdownOpen;
    },
    setSelectedTab: (state, action) => {
      state.selectedTab = action.payload;
    },
    updateFormField: (state, action) => {
      state.formValues[action.payload.field] = action.payload.value;
    },
    // ... 20 more reducers for UI state
  },
});

// Component needs to dispatch for every keystroke
function SearchInput() {
  const dispatch = useDispatch();
  const searchQuery = useSelector((state) => state.form.searchQuery);

  return (
    <input
      value={searchQuery}
      onChange={(e) => dispatch(setSearchQuery(e.target.value))}
    />
  );
}

// Problems:
// - Every keystroke goes through Redux
// - State persists when it shouldn't (navigate away and back)
// - Components tightly coupled to global store
// - Can't reuse components without Redux`,
                },
                {
                    title: 'Colocated state management',
                    language: 'tsx',
                    isGood: true,
                    description: 'State lives where it\'s used, global only when necessary',
                    code: `// Local UI state stays local
function SearchInput({ onSearch }: { onSearch: (query: string) => void }) {
  // Local state - no reason to be global
  const [query, setQuery] = useState('');
  
  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query) onSearch(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, onSearch]);

  return (
    <input
      value={query}
      onChange={(e) => setQuery(e.target.value)}
      placeholder="Search..."
    />
  );
}

// Form state managed by form library or local state
function UserForm({ onSubmit }: { onSubmit: (data: UserData) => void }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validate(formData);
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }
    setIsSubmitting(true);
    await onSubmit(formData);
    setIsSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Form fields with local state */}
    </form>
  );
}

// Shared/global state only for truly shared data
// Using React Query for server state (cached, shared automatically)
function UserProfile({ userId }: { userId: string }) {
  const { data: user, isLoading } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => fetchUser(userId),
  });

  if (isLoading) return <Skeleton />;
  return <div>{user?.name}</div>;
}

// Global state for app-wide concerns only
const AuthContext = createContext<AuthState | null>(null);

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Auth state is truly global - affects routing, API calls, etc.
  return (
    <AuthContext.Provider value={{ user, isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// State colocation summary:
// 1. UI state (open/closed, hover, focus) -> useState in component
// 2. Form state -> useState or form library (react-hook-form)
// 3. Server state -> React Query / SWR (handles caching, sharing)
// 4. URL state -> useSearchParams, router
// 5. Truly global (auth, theme, feature flags) -> Context or lightweight store`,
                },
            ],
        },
        {
            id: 'custom-hooks',
            title: 'Custom Hooks',
            shortTitle: 'Custom Hooks',
            description:
                'Extract and reuse stateful logic with custom hooks. Separate concerns, improve testability, and share behavior across components.',
            keyPoints: [
                'Extract repeated stateful patterns into hooks',
                'Hooks should do one thing well',
                'Return stable references to prevent re-renders',
                'Compose hooks for complex behavior',
            ],
            examples: [
                {
                    title: 'Logic mixed into components',
                    language: 'tsx',
                    isGood: false,
                    description: 'Complex logic intertwined with rendering, hard to test or reuse',
                    code: `function ProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [filters, setFilters] = useState({ category: '', minPrice: 0 });
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Fetch logic mixed in
  useEffect(() => {
    setLoading(true);
    fetch(\`/api/products?page=\${page}&category=\${filters.category}\`)
      .then((res) => res.json())
      .then((data) => {
        setProducts((prev) => page === 1 ? data.items : [...prev, ...data.items]);
        setHasMore(data.hasMore);
        setLoading(false);
      })
      .catch((err) => {
        setError(err);
        setLoading(false);
      });
  }, [page, filters]);

  // Infinite scroll logic mixed in
  useEffect(() => {
    if (loading) return;
    
    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && hasMore) {
        setPage((p) => p + 1);
      }
    });

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => observerRef.current?.disconnect();
  }, [loading, hasMore]);

  // Reset on filter change
  useEffect(() => {
    setPage(1);
    setProducts([]);
  }, [filters]);

  // Can't test the infinite scroll logic without rendering
  // Can't reuse pagination logic elsewhere
  // Component is bloated with infrastructure concerns

  return (
    <div>
      {/* Rendering */}
    </div>
  );
}`,
                },
                {
                    title: 'Extracted custom hooks',
                    language: 'tsx',
                    isGood: true,
                    description: 'Logic extracted into focused, reusable, testable hooks',
                    code: `// hooks/usePaginatedFetch.ts - Reusable paginated fetching
function usePaginatedFetch<T>(
  fetchFn: (page: number) => Promise<PaginatedResponse<T>>,
  deps: DependencyList = []
) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const reset = useCallback(() => {
    setItems([]);
    setPage(1);
    setHasMore(true);
  }, []);

  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      setPage((p) => p + 1);
    }
  }, [loading, hasMore]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchFn(page)
      .then((data) => {
        if (cancelled) return;
        setItems((prev) => page === 1 ? data.items : [...prev, ...data.items]);
        setHasMore(data.hasMore);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [page, fetchFn, ...deps]);

  return { items, loading, error, hasMore, loadMore, reset };
}

// hooks/useIntersectionObserver.ts - Reusable intersection logic
function useIntersectionObserver(
  callback: () => void,
  options?: IntersectionObserverInit
) {
  const targetRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const target = targetRef.current;
    if (!target) return;

    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        callback();
      }
    }, options);

    observer.observe(target);
    return () => observer.disconnect();
  }, [callback, options]);

  return targetRef;
}

// hooks/useInfiniteScroll.ts - Compose hooks for specific behavior
function useInfiniteScroll<T>(
  fetchFn: (page: number) => Promise<PaginatedResponse<T>>,
  deps: DependencyList = []
) {
  const { items, loading, error, hasMore, loadMore, reset } = 
    usePaginatedFetch(fetchFn, deps);

  const loadMoreRef = useIntersectionObserver(
    useCallback(() => {
      if (!loading && hasMore) loadMore();
    }, [loading, hasMore, loadMore])
  );

  return { items, loading, error, hasMore, loadMoreRef, reset };
}

// Component is now clean and focused on rendering
function ProductList() {
  const [filters, setFilters] = useState({ category: '', minPrice: 0 });
  
  const fetchProducts = useCallback(
    (page: number) => 
      api.getProducts({ page, ...filters }),
    [filters]
  );

  const { items, loading, error, loadMoreRef, reset } = 
    useInfiniteScroll(fetchProducts, [filters]);

  // Reset pagination when filters change
  useEffect(() => {
    reset();
  }, [filters, reset]);

  if (error) return <ErrorMessage error={error} />;

  return (
    <div>
      <ProductFilters value={filters} onChange={setFilters} />
      <ProductGrid products={items} />
      {loading && <LoadingSpinner />}
      <div ref={loadMoreRef} />
    </div>
  );
}

// Hooks are easily testable
describe('usePaginatedFetch', () => {
  it('fetches first page on mount', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      items: [{ id: 1 }],
      hasMore: true,
    });

    const { result } = renderHook(() => usePaginatedFetch(mockFetch));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.items).toEqual([{ id: 1 }]);
    expect(mockFetch).toHaveBeenCalledWith(1);
  });
});`,
                },
            ],
        },
        {
            id: 'error-boundaries',
            title: 'Error Boundaries',
            shortTitle: 'Error Boundaries',
            description:
                'Gracefully handle runtime errors in React components. Prevent entire app crashes and provide meaningful recovery options.',
            keyPoints: [
                'Wrap feature boundaries, not individual components',
                'Provide recovery actions (retry, reset)',
                'Log errors for debugging',
                'Show user-friendly error states',
            ],
            examples: [
                {
                    title: 'No error handling - app crashes',
                    language: 'tsx',
                    isGood: false,
                    description: 'Uncaught errors crash the entire application',
                    code: `// Any error anywhere crashes the whole app
function App() {
  return (
    <div>
      <Header />
      <Sidebar />
      <main>
        <Dashboard />        {/* Error here... */}
        <RecentActivity />   {/* ...crashes everything */}
        <Notifications />
      </main>
      <Footer />
    </div>
  );
}

// Dashboard has a bug
function Dashboard() {
  const { data } = useQuery('stats', fetchStats);
  
  // Oops - data might be undefined, or might not have expected shape
  return (
    <div>
      <h1>Welcome, {data.user.name}</h1>  {/* TypeError: Cannot read 'name' of undefined */}
      <Stats data={data.stats} />
    </div>
  );
}

// Result: White screen of death
// User sees nothing, has to refresh
// No error information captured`,
                },
                {
                    title: 'Strategic error boundaries',
                    language: 'tsx',
                    isGood: true,
                    description: 'Isolated errors with recovery options',
                    code: `// Reusable error boundary component
class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log to error tracking service
    errorReporter.capture(error, {
      componentStack: errorInfo.componentStack,
      boundary: this.props.name,
    });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return this.props.fallback ? (
        this.props.fallback({ error: this.state.error, reset: this.handleReset })
      ) : (
        <DefaultErrorFallback error={this.state.error} reset={this.handleReset} />
      );
    }
    return this.props.children;
  }
}

// Configurable fallback component
function DefaultErrorFallback({ error, reset }: ErrorFallbackProps) {
  return (
    <div className="error-container" role="alert">
      <h2>Something went wrong</h2>
      <p>We're sorry, but this section encountered an error.</p>
      {process.env.NODE_ENV === 'development' && (
        <pre className="error-details">{error?.message}</pre>
      )}
      <button onClick={reset}>Try again</button>
    </div>
  );
}

// Strategic placement - isolate features, not everything
function App() {
  return (
    <ErrorBoundary name="app" fallback={AppCrashFallback}>
      <Header />
      
      <main>
        {/* Each major section has its own boundary */}
        <ErrorBoundary 
          name="dashboard"
          fallback={({ reset }) => (
            <DashboardError onRetry={reset} />
          )}
        >
          <Dashboard />
        </ErrorBoundary>

        <ErrorBoundary name="activity">
          <RecentActivity />
        </ErrorBoundary>

        <ErrorBoundary name="notifications">
          <Notifications />
        </ErrorBoundary>
      </main>
    </ErrorBoundary>
  );
}

// Dashboard error doesn't crash sidebar or header
function Dashboard() {
  const { data, isLoading, error } = useQuery('stats', fetchStats);

  // Handle expected errors (API failures)
  if (error) {
    return <DashboardError message="Failed to load dashboard" />;
  }

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  // Error boundary catches unexpected errors (bugs)
  return (
    <div>
      <h1>Welcome, {data.user.name}</h1>
      <Stats data={data.stats} />
    </div>
  );
}

// With React Query's error boundary integration
function DashboardWithSuspense() {
  return (
    <ErrorBoundary 
      name="dashboard"
      onReset={() => queryClient.resetQueries('stats')}
    >
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </ErrorBoundary>
  );
}

function DashboardContent() {
  // This will suspend while loading, throw on error
  const { data } = useSuspenseQuery('stats', fetchStats);
  return <Dashboard data={data} />;
}`,
                },
            ],
        },
        {
            id: 'optimistic-updates',
            title: 'Optimistic Updates',
            shortTitle: 'Optimistic UI',
            description:
                'Update the UI immediately before server confirmation for a snappy user experience. Handle failures gracefully with rollback.',
            keyPoints: [
                'Update UI immediately on user action',
                'Send request to server in background',
                'Rollback on failure with user notification',
                'Handle race conditions carefully',
            ],
            examples: [
                {
                    title: 'Wait for server response',
                    language: 'tsx',
                    isGood: false,
                    description: 'UI feels sluggish, waiting for every operation',
                    code: `function TodoList() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isToggling, setIsToggling] = useState<string | null>(null);

  const toggleTodo = async (id: string) => {
    setIsToggling(id);  // Show loading state
    
    try {
      // Wait for server response before updating UI
      const updated = await api.toggleTodo(id);
      setTodos(todos.map(t => t.id === id ? updated : t));
    } catch (error) {
      toast.error('Failed to update todo');
    } finally {
      setIsToggling(null);
    }
  };

  return (
    <ul>
      {todos.map(todo => (
        <li key={todo.id}>
          <button 
            onClick={() => toggleTodo(todo.id)}
            disabled={isToggling === todo.id}
          >
            {isToggling === todo.id ? (
              <Spinner size="small" />  // Loading spinner for every action
            ) : (
              <Checkbox checked={todo.completed} />
            )}
          </button>
          <span>{todo.title}</span>
        </li>
      ))}
    </ul>
  );

  // Problems:
  // - 200-500ms delay on every click
  // - UI feels unresponsive
  // - Users might click multiple times thinking it didn't work
}`,
                },
                {
                    title: 'Optimistic update with rollback',
                    language: 'tsx',
                    isGood: true,
                    description: 'Instant UI feedback with graceful error recovery',
                    code: `// Using React Query's optimistic update support
function TodoList() {
  const queryClient = useQueryClient();
  const { data: todos } = useQuery({ queryKey: ['todos'], queryFn: fetchTodos });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => api.toggleTodo(id),
    
    // Optimistically update before server response
    onMutate: async (id) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['todos'] });

      // Snapshot previous value for rollback
      const previousTodos = queryClient.getQueryData<Todo[]>(['todos']);

      // Optimistically update
      queryClient.setQueryData<Todo[]>(['todos'], (old) =>
        old?.map((todo) =>
          todo.id === id ? { ...todo, completed: !todo.completed } : todo
        )
      );

      // Return context for rollback
      return { previousTodos };
    },

    // Rollback on error
    onError: (error, id, context) => {
      queryClient.setQueryData(['todos'], context?.previousTodos);
      toast.error('Failed to update. Please try again.');
    },

    // Refetch after success or error to ensure consistency
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['todos'] });
    },
  });

  return (
    <ul>
      {todos?.map((todo) => (
        <li key={todo.id}>
          <button
            onClick={() => toggleMutation.mutate(todo.id)}
            // No disabled state - instant response
          >
            <Checkbox checked={todo.completed} />
          </button>
          <span>{todo.title}</span>
        </li>
      ))}
    </ul>
  );
}

// Custom hook for reusable optimistic updates
function useOptimisticMutation<TData, TVariables>({
  mutationFn,
  queryKey,
  optimisticUpdate,
  onError,
}: OptimisticMutationOptions<TData, TVariables>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      
      queryClient.setQueryData(queryKey, (old: TData) => 
        optimisticUpdate(old, variables)
      );
      
      return { previous };
    },
    onError: (error, variables, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      onError?.(error, variables);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });
}

// Usage with custom hook
function LikeButton({ postId }: { postId: string }) {
  const likeMutation = useOptimisticMutation({
    mutationFn: () => api.likePost(postId),
    queryKey: ['post', postId],
    optimisticUpdate: (post: Post) => ({
      ...post,
      isLiked: !post.isLiked,
      likeCount: post.isLiked ? post.likeCount - 1 : post.likeCount + 1,
    }),
    onError: () => toast.error('Could not like post'),
  });

  const post = useQuery({ queryKey: ['post', postId], queryFn: () => fetchPost(postId) });

  return (
    <button onClick={() => likeMutation.mutate()}>
      <Heart filled={post.data?.isLiked} />
      <span>{post.data?.likeCount}</span>
    </button>
  );
}`,
                },
            ],
        },
    ],
};
