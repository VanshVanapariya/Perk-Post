import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Crown, Loader2, Medal, Trophy } from 'lucide-react';
import { fetchLeaderboardRequest } from '../api/authApi';
import { getApiErrorMessage } from '../api/axios';
import Avatar from '../components/ui/Avatar';
import Button from '../components/ui/Button';
import styles from './LeaderboardPage.module.css';

export default function LeaderboardPage() {
  const [entries, setEntries] = useState([]);
  const [myRank, setMyRank] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLeaderboard = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchLeaderboardRequest();
      setEntries(data.leaderboard || []);
      setMyRank(data.myRank || null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load leaderboard.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const topThree = entries.slice(0, 3);

  return (
    <div className={styles.page}>
      <Link to="/feed" className={styles.backLink}>
        <ArrowLeft size={16} />
        Back to Feed
      </Link>

      <section className={styles.hero}>
        <div className={styles.heroLeft}>
          <span className={styles.heroIcon} aria-hidden="true">
            <Trophy size={26} />
          </span>
          <div>
            <h1 className={styles.title}>Live Leaderboard</h1>
            <p className={styles.subtitle}>Top creators ranked by total points earned</p>
          </div>
        </div>

        {myRank && <span className={styles.myRankPill}>Your Rank: #{myRank}</span>}
      </section>

      {isLoading ? (
        <div className={styles.stateBox}>
          <Loader2 size={24} className="spin" />
          <span>Loading rankings...</span>
        </div>
      ) : error ? (
        <div className={styles.stateBox}>
          <p>{error}</p>
          <Button variant="soft" size="sm" onClick={loadLeaderboard}>
            Try again
          </Button>
        </div>
      ) : entries.length === 0 ? (
        <div className={styles.stateBox}>
          <p>No creators on the leaderboard yet. Be the first to earn points!</p>
        </div>
      ) : (
        <>
          {topThree.length >= 2 && (
            <section className={styles.podium} aria-label="Top 3 creators">
              {[topThree[1], topThree[0], topThree[2]]
                .filter(Boolean)
                .map((person) => (
                  <article
                    key={person._id}
                    className={`${styles.podiumCard} ${styles[`rank${person.rank}`] || ''}`}
                  >
                    <span className={`${styles.medalBadge} ${styles[`medal${person.rank}`]}`}>
                      {person.rank === 1 ? <Crown size={12} /> : <Medal size={12} />}#{person.rank}
                    </span>
                    <Avatar
                      username={person.username}
                      color={person.avatarColor}
                      imageUrl={person.avatarUrl}
                      size="lg"
                    />
                    <span className={styles.podiumName}>@{person.username}</span>
                    <span className={styles.podiumPts}>
                      {person.totalPointsEarned.toLocaleString('en-IN')} pts
                    </span>
                    <span className={styles.podiumMeta}>
                      {person.postsCount} posts · {person.followersCount} followers
                    </span>
                  </article>
                ))}
            </section>
          )}

          <section className={styles.listCard} aria-label="Full leaderboard">
            {entries.map((person) => (
              <div
                key={person._id}
                className={`${styles.row} ${person.isMe ? styles.rowMe : ''}`}
              >
                <div className={styles.rowLeft}>
                  <span className={styles.rankNum}>#{person.rank}</span>
                  <Avatar
                    username={person.username}
                    color={person.avatarColor}
                    imageUrl={person.avatarUrl}
                    size="sm"
                  />
                  <div className={styles.userInfo}>
                    <span className={styles.usernameRow}>
                      <span className={styles.username}>@{person.username}</span>
                      {person.isMe && <span className={styles.youBadge}>You</span>}
                    </span>
                    <span className={styles.subMeta}>
                      {person.postsCount} posts · {person.followersCount} followers
                    </span>
                  </div>
                </div>

                <div className={styles.pointsCol}>
                  <span className={styles.pointsValue}>
                    {person.totalPointsEarned.toLocaleString('en-IN')}
                  </span>
                  <span className={styles.pointsLabel}>points earned</span>
                </div>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
