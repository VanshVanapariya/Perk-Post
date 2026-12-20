import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import BottomNav from './BottomNav';
import styles from './AppLayout.module.css';

export default function AppLayout({ children }) {
  const { pathname } = useLocation();
  const isWidePage = pathname === '/' || pathname === '/feed';

  return (
    <div className={styles.shell}>
      <Navbar />
      <main className={`${styles.main} ${isWidePage ? styles.mainWide : ''}`}>
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
