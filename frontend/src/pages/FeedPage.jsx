import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, MessageSquarePlus, RefreshCw } from 'lucide-react';
import { fetchPostsRequest } from '../api/postApi';
import { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/ui/Avatar';
import Button from '../components/ui/Button';
import FeedSkeleton from '../components/ui/FeedSkeleton';
import AuthPromptModal from '../components/auth/AuthPromptModal';
import SearchBar from '../components/post/SearchBar';
import FeedFilters from '../components/post/FeedFilters';
import CreatePostCard from '../components/post/CreatePostCard';
import DailyRewardsCard from '../components/post/DailyRewardsCard';
import PostCard from '../components/post/PostCard';
import styles from './FeedPage.module.css';

const PAGE_SIZE = 10;

export default function FeedPage({ authorMode = null }) {
  const { user, isAuthenticated } = useAuth();
  const isMainFeed = !authorMode;

  const [posts, setPosts] = useState([]);
  const [activeFilter, setActiveFilter] = useState('latest');
  const [feedMode, setFeedMode] = useState('all'); // 'all' | 'promotion'
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [nextCursor, setNextCursor] = useState(null);
  const [nextPage, setNextPage] = useState(null);
  const [hasMore, setHasMore] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const [authPrompt, setAuthPrompt] = useState({ open: false, label: '' });
  const [rewardsRefresh, setRewardsRefresh] = useState(0);

  // Refs for smooth focus/scroll from Daily Rewards tasks
  const composerRef = useRef(null);
  const feedListRef = useRef(null);
  // Tracks active fetch to ignore stale out-of-order responses
  const fetchCounterRef = useRef(0);

  // Debounce search input so typing feels snappy without spamming the API
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadFeed = useCallback(
    async ({ append = false, cursor = null, page = 1 } = {}) => {
      const requestId = ++fetchCounterRef.current;

      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
        setError('');
      }

      try {
        const data = await fetchPostsRequest({
          sort: activeFilter,
          search: debouncedSearch,
          cursor,
          page,
          limit: PAGE_SIZE,
          author: authorMode,
          postType: feedMode === 'promotion' ? 'promotion' : null,
        });

        if (requestId !== fetchCounterRef.current) return;

        setPosts((prev) => {
          if (!append) return data.posts;
          const seen = new Set(prev.map((item) => item._id));
          return [...prev, ...data.posts.filter((item) => !seen.has(item._id))];
        });
        setNextCursor(data.nextCursor);
        setNextPage(data.nextPage);
        setHasMore(Boolean(data.hasMore));
      } catch (err) {
        if (requestId !== fetchCounterRef.current) return;
        setError(getApiErrorMessage(err, 'Could not load posts.'));
      } finally {
        if (requestId === fetchCounterRef.current) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [activeFilter, debouncedSearch, authorMode, feedMode]
  );

  // Reload feed when filter, search, auth user, or page mode changes
  useEffect(() => {
    loadFeed({ append: false, cursor: null, page: 1 });
  }, [loadFeed, user?._id]);

  const handleLoadMore = () => {
    if (!hasMore || isLoadingMore) return;
    if (activeFilter === 'latest') {
      loadFeed({ append: true, cursor: nextCursor });
    } else {
      loadFeed({ append: true, page: nextPage || 2 });
    }
  };

  const handlePostCreated = (newPost) => {
    setRewardsRefresh((prev) => prev + 1);
    if (activeFilter === 'latest' && !debouncedSearch) {
      setPosts((prev) => [newPost, ...prev]);
    } else {
      setActiveFilter('latest');
      setSearchInput('');
      setDebouncedSearch('');
    }
  };

  const handlePostUpdated = (updatedPost) => {
    setRewardsRefresh((prev) => prev + 1);
    setPosts((prev) =>
      prev.map((item) => (item._id === updatedPost._id ? updatedPost : item))
    );
  };

  const handlePostDeleted = (deletedId) => {
    setPosts((prev) => prev.filter((item) => item._id !== deletedId));
  };

  const handleRequireAuth = (actionLabel) => {
    setAuthPrompt({ open: true, label: actionLabel });
  };

  const handleFocusComposer = () => {
    if (!composerRef.current) return;
    composerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => composerRef.current?.focus(), 250);
  };

  const handleScrollToPosts = () => {
    feedListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const feedColumn = (
    <div className={styles.stack}>
      {authorMode === 'me' && isAuthenticated && user && (
        <section className={styles.profileBanner}>
          <Avatar
            username={user.username}
            color={user.avatarColor}
            imageUrl={user.avatarUrl}
            size="lg"
          />
          <div className={styles.profileMeta}>
            <h1 className={styles.profileTitle}>@{user.username}</h1>
            <p className={styles.profileSub}>{user.email} · Your published posts</p>
          </div>
        </section>
      )}

      <div className={styles.controlsBar}>
        <SearchBar
          value={searchInput}
          onChange={setSearchInput}
          onClear={() => setSearchInput('')}
          placeholder={
            authorMode === 'me' ? 'Search your posts...' : 'Search users, posts...'
          }
        />

        {isMainFeed && (
          <div className={styles.rewardsMobile}>
            <DailyRewardsCard
              refreshSignal={rewardsRefresh}
              onFocusComposer={handleFocusComposer}
              onScrollToPosts={handleScrollToPosts}
            />
          </div>
        )}

        <FeedFilters activeFilter={activeFilter} onChange={setActiveFilter} />

        {debouncedSearch && (
          <div className={styles.searchNotice}>
            <span>
              Showing results for <strong>“{debouncedSearch}”</strong>
            </span>
            <button
              type="button"
              className={styles.resetBtn}
              onClick={() => setSearchInput('')}
            >
              Clear search
            </button>
          </div>
        )}
      </div>

      <CreatePostCard
        textareaRef={composerRef}
        feedMode={feedMode}
        onFeedModeChange={setFeedMode}
        onPostCreated={handlePostCreated}
        onRequireAuth={handleRequireAuth}
      />

      {isLoading ? (
        <FeedSkeleton count={3} />
      ) : error ? (
        <section className={styles.stateCard}>
          <div className={`${styles.stateIcon} ${styles.errorIcon}`}>
            <AlertCircle size={24} />
          </div>
          <h2 className={styles.stateTitle}>Unable to load feed</h2>
          <p className={styles.stateText}>{error}</p>
          <Button variant="soft" size="sm" onClick={() => loadFeed({ append: false })}>
            <RefreshCw size={15} />
            Try again
          </Button>
        </section>
      ) : posts.length === 0 ? (
        <section className={styles.stateCard}>
          <div className={styles.stateIcon}>
            <MessageSquarePlus size={24} />
          </div>
          <h2 className={styles.stateTitle}>
            {debouncedSearch
              ? 'No matching posts found'
              : feedMode === 'promotion'
                ? 'No promotions yet'
                : 'No posts yet'}
          </h2>
          <p className={styles.stateText}>
            {debouncedSearch
              ? 'Try searching for a different keyword or username.'
              : feedMode === 'promotion'
                ? 'Create the first promotion above to feature your app, link, or offer.'
                : authorMode === 'me'
                  ? 'You have not shared anything yet. Write your first post above!'
                  : 'Be the first to share a thought or photo with PerkPost.'}
          </p>
        </section>
      ) : (
        <>
          <div className={styles.feedList} ref={feedListRef}>
            {posts.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                onPostUpdated={handlePostUpdated}
                onPostDeleted={handlePostDeleted}
                onRequireAuth={handleRequireAuth}
              />
            ))}
          </div>

          {hasMore && (
            <div className={styles.loadMoreWrap}>
              <Button
                variant="secondary"
                size="md"
                loading={isLoadingMore}
                onClick={handleLoadMore}
              >
                Load more posts
              </Button>
            </div>
          )}
        </>
      )}

      <AuthPromptModal
        isOpen={authPrompt.open}
        actionLabel={authPrompt.label}
        onClose={() => setAuthPrompt({ open: false, label: '' })}
      />
    </div>
  );

  if (!isMainFeed) {
    return <div className={styles.layoutSingle}>{feedColumn}</div>;
  }

  return (
    <div className={styles.layout}>
      {feedColumn}
      <aside className={styles.sidebarDesktop} aria-label="Daily rewards sidebar">
        <DailyRewardsCard
          refreshSignal={rewardsRefresh}
          onFocusComposer={handleFocusComposer}
          onScrollToPosts={handleScrollToPosts}
        />
      </aside>
    </div>
  );
}
