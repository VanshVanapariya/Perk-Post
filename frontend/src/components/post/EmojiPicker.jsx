import { useMemo, useState } from 'react';
import {
  Car,
  Cat,
  Clock,
  Flag,
  Music,
  Search,
  Shirt,
  Smile,
  Trophy,
  Utensils,
  X,
} from 'lucide-react';
import styles from './EmojiPicker.module.css';

const RECENT_KEY = 'perkpost_recent_emojis';

const CATEGORIES = [
  { id: 'recent', label: 'Recently Used', icon: Clock },
  { id: 'smileys', label: 'Smileys & People', icon: Smile },
  { id: 'animals', label: 'Animals & Nature', icon: Cat },
  { id: 'food', label: 'Food & Drink', icon: Utensils },
  { id: 'travel', label: 'Travel & Places', icon: Car },
  { id: 'activities', label: 'Activities', icon: Trophy },
  { id: 'objects', label: 'Objects & Style', icon: Shirt },
  { id: 'music', label: 'Sound & Symbols', icon: Music },
  { id: 'flags', label: 'Highlights', icon: Flag },
];

const EMOJI_DATA = [
  // Smileys
  { ch: '😀', name: 'Grinning face', cat: 'smileys' },
  { ch: '😃', name: 'Happy smile', cat: 'smileys' },
  { ch: '😄', name: 'Big smile', cat: 'smileys' },
  { ch: '😁', name: 'Beaming smile', cat: 'smileys' },
  { ch: '😆', name: 'Laughing', cat: 'smileys' },
  { ch: '😅', name: 'Sweat smile', cat: 'smileys' },
  { ch: '🤣', name: 'Rolling laugh', cat: 'smileys' },
  { ch: '😂', name: 'Tears of joy', cat: 'smileys' },
  { ch: '🙂', name: 'Warm smile', cat: 'smileys' },
  { ch: '🙃', name: 'Upside down', cat: 'smileys' },
  { ch: '😉', name: 'Wink', cat: 'smileys' },
  { ch: '😊', name: 'Blushing smile', cat: 'smileys' },
  { ch: '😇', name: 'Halo angel', cat: 'smileys' },
  { ch: '🥰', name: 'Smiling with hearts', cat: 'smileys' },
  { ch: '😍', name: 'Heart eyes', cat: 'smileys' },
  { ch: '🤩', name: 'Star struck', cat: 'smileys' },
  { ch: '😘', name: 'Blowing kiss', cat: 'smileys' },
  { ch: '😋', name: 'Yummy', cat: 'smileys' },
  { ch: '😛', name: 'Tongue out', cat: 'smileys' },
  { ch: '🤪', name: 'Goofy face', cat: 'smileys' },
  { ch: '🤑', name: 'Money mouth', cat: 'smileys' },
  { ch: '🤗', name: 'Hug face', cat: 'smileys' },
  { ch: '🤭', name: 'Oops smile', cat: 'smileys' },
  { ch: '🤫', name: 'Quiet', cat: 'smileys' },
  { ch: '🤔', name: 'Thinking', cat: 'smileys' },
  { ch: '😎', name: 'Cool sunglasses', cat: 'smileys' },
  { ch: '🥳', name: 'Party face', cat: 'smileys' },
  { ch: '😴', name: 'Sleepy', cat: 'smileys' },
  { ch: '🤯', name: 'Mind blown', cat: 'smileys' },
  { ch: '😭', name: 'Crying loud', cat: 'smileys' },
  { ch: '😤', name: 'Determined', cat: 'smileys' },
  { ch: '🙏', name: 'Thanks / Namaste', cat: 'smileys' },
  { ch: '👍', name: 'Thumbs up', cat: 'smileys' },
  { ch: '👏', name: 'Applause clap', cat: 'smileys' },
  { ch: '🙌', name: 'Celebrate hands', cat: 'smileys' },
  { ch: '💪', name: 'Strong flex', cat: 'smileys' },
  { ch: '🔥', name: 'Fire hot', cat: 'smileys' },
  { ch: '💯', name: 'Hundred percent', cat: 'smileys' },
  { ch: '❤️', name: 'Red heart', cat: 'smileys' },
  { ch: '💙', name: 'Blue heart', cat: 'smileys' },

  // Animals & Nature
  { ch: '🐶', name: 'Dog', cat: 'animals' },
  { ch: '🐱', name: 'Cat', cat: 'animals' },
  { ch: '🦁', name: 'Lion', cat: 'animals' },
  { ch: '🐼', name: 'Panda', cat: 'animals' },
  { ch: '🦊', name: 'Fox', cat: 'animals' },
  { ch: '🦋', name: 'Butterfly', cat: 'animals' },
  { ch: '🌸', name: 'Cherry blossom', cat: 'animals' },
  { ch: '🌻', name: 'Sunflower', cat: 'animals' },
  { ch: '🌿', name: 'Leaf herb', cat: 'animals' },
  { ch: '🌴', name: 'Palm tree', cat: 'animals' },
  { ch: '🌈', name: 'Rainbow', cat: 'animals' },
  { ch: '☀️', name: 'Sunny', cat: 'animals' },
  { ch: '🌙', name: 'Crescent moon', cat: 'animals' },
  { ch: '⭐', name: 'Star', cat: 'animals' },
  { ch: '✨', name: 'Sparkles', cat: 'animals' },
  { ch: '🌊', name: 'Ocean wave', cat: 'animals' },

  // Food & Drink
  { ch: '☕', name: 'Coffee', cat: 'food' },
  { ch: '🍵', name: 'Tea', cat: 'food' },
  { ch: '🍕', name: 'Pizza', cat: 'food' },
  { ch: '🍔', name: 'Burger', cat: 'food' },
  { ch: '🍟', name: 'Fries', cat: 'food' },
  { ch: '🌮', name: 'Taco', cat: 'food' },
  { ch: '🍜', name: 'Noodles', cat: 'food' },
  { ch: '🍣', name: 'Sushi', cat: 'food' },
  { ch: '🍩', name: 'Donut', cat: 'food' },
  { ch: '🍰', name: 'Cake', cat: 'food' },
  { ch: '🍦', name: 'Ice cream', cat: 'food' },
  { ch: '🍫', name: 'Chocolate', cat: 'food' },
  { ch: '🍎', name: 'Apple', cat: 'food' },
  { ch: '🥭', name: 'Mango', cat: 'food' },
  { ch: '🥤', name: 'Cold drink', cat: 'food' },
  { ch: '🍿', name: 'Popcorn', cat: 'food' },

  // Travel & Places
  { ch: '🚗', name: 'Car', cat: 'travel' },
  { ch: '✈️', name: 'Airplane', cat: 'travel' },
  { ch: '🚀', name: 'Rocket launch', cat: 'travel' },
  { ch: '🏍️', name: 'Bike', cat: 'travel' },
  { ch: '🚆', name: 'Train', cat: 'travel' },
  { ch: '🏖️', name: 'Beach', cat: 'travel' },
  { ch: '🏔️', name: 'Mountain', cat: 'travel' },
  { ch: '🏙️', name: 'City skyline', cat: 'travel' },

  // Activities
  { ch: '🏆', name: 'Trophy win', cat: 'activities' },
  { ch: '🎯', name: 'Target goal', cat: 'activities' },
  { ch: '🎉', name: 'Confetti party', cat: 'activities' },
  { ch: '🎊', name: 'Celebration ball', cat: 'activities' },
  { ch: '🎮', name: 'Gaming', cat: 'activities' },
  { ch: '⚽', name: 'Football', cat: 'activities' },
  { ch: '🏏', name: 'Cricket', cat: 'activities' },
  { ch: '🏀', name: 'Basketball', cat: 'activities' },
  { ch: '🎨', name: 'Art palette', cat: 'activities' },
  { ch: '📸', name: 'Camera photo', cat: 'activities' },

  // Objects
  { ch: '💻', name: 'Laptop code', cat: 'objects' },
  { ch: '📱', name: 'Smartphone', cat: 'objects' },
  { ch: '💡', name: 'Idea bulb', cat: 'objects' },
  { ch: '📚', name: 'Books study', cat: 'objects' },
  { ch: '💰', name: 'Money bag', cat: 'objects' },
  { ch: '🎁', name: 'Gift box', cat: 'objects' },
  { ch: '👑', name: 'Crown king', cat: 'objects' },
  { ch: '💎', name: 'Diamond gem', cat: 'objects' },

  // Music & Symbols
  { ch: '🎵', name: 'Music note', cat: 'music' },
  { ch: '🎶', name: 'Melody notes', cat: 'music' },
  { ch: '🎧', name: 'Headphones', cat: 'music' },
  { ch: '🎤', name: 'Microphone', cat: 'music' },
  { ch: '✅', name: 'Check done', cat: 'music' },
  { ch: '⚡', name: 'Lightning bolt', cat: 'music' },
  { ch: '💬', name: 'Speech chat', cat: 'music' },
  { ch: '📢', name: 'Megaphone promo', cat: 'music' },

  // Flags & Highlights
  { ch: '🇮🇳', name: 'India flag', cat: 'flags' },
  { ch: '🇺🇸', name: 'USA flag', cat: 'flags' },
  { ch: '🇬🇧', name: 'UK flag', cat: 'flags' },
  { ch: '🏁', name: 'Finish flag', cat: 'flags' },
  { ch: '🚩', name: 'Milestone flag', cat: 'flags' },
  { ch: '🌟', name: 'Glowing star', cat: 'flags' },
  { ch: '💫', name: 'Dizzy star', cat: 'flags' },
  { ch: '🚀', name: 'Rocket boost', cat: 'flags' },
];

function loadRecentEmojis() {
  try {
    const saved = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(saved) ? saved.slice(0, 16) : [];
  } catch (_err) {
    return [];
  }
}

export default function EmojiPicker({ onSelect, onClose }) {
  const [activeCategory, setActiveCategory] = useState('smileys');
  const [search, setSearch] = useState('');
  const [hovered, setHovered] = useState(null);
  const [recent, setRecent] = useState(loadRecentEmojis);

  const visibleEmojis = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q) {
      return EMOJI_DATA.filter((item) => item.name.toLowerCase().includes(q));
    }
    if (activeCategory === 'recent') {
      return recent.map((ch) => ({ ch, name: ch, cat: 'recent' }));
    }
    return EMOJI_DATA.filter((item) => item.cat === activeCategory);
  }, [activeCategory, search, recent]);

  const handlePick = (item) => {
    const nextRecent = [item.ch, ...recent.filter((ch) => ch !== item.ch)].slice(0, 16);
    setRecent(nextRecent);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(nextRecent));
    } catch (_err) {
      // ignore storage quota errors
    }
    onSelect(item.ch);
  };

  const sectionLabel = search.trim()
    ? `Search results (${visibleEmojis.length})`
    : CATEGORIES.find((cat) => cat.id === activeCategory)?.label || 'Emojis';

  return (
    <div className={styles.picker} role="dialog" aria-label="Emoji picker">
      <div className={styles.searchRow}>
        <div className={styles.searchWrap}>
          <span className={styles.searchIcon} aria-hidden="true">
            <Search size={15} />
          </span>
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search"
            className={styles.searchInput}
            aria-label="Search emojis"
          />
        </div>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={onClose}
          aria-label="Close emoji picker"
        >
          <X size={16} />
        </button>
      </div>

      <div className={styles.categories} role="tablist" aria-label="Emoji categories">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = !search.trim() && activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              title={cat.label}
              onClick={() => {
                setSearch('');
                setActiveCategory(cat.id);
              }}
              className={`${styles.catBtn} ${isActive ? styles.catActive : ''}`}
            >
              <Icon size={17} />
            </button>
          );
        })}
      </div>

      <div className={styles.gridSection}>
        <div className={styles.sectionLabel}>{sectionLabel}</div>
        {visibleEmojis.length === 0 ? (
          <p className={styles.emptyText}>
            {activeCategory === 'recent' && !search.trim()
              ? 'No recent emojis yet.'
              : 'No matching emojis found.'}
          </p>
        ) : (
          <div className={styles.grid}>
            {visibleEmojis.map((item, idx) => (
              <button
                key={`${item.ch}-${idx}`}
                type="button"
                className={styles.emojiBtn}
                onClick={() => handlePick(item)}
                onMouseEnter={() => setHovered(item)}
                onMouseLeave={() => setHovered(null)}
                title={item.name}
                aria-label={item.name}
              >
                {item.ch}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={styles.moodBar}>
        <span className={styles.moodEmoji}>{hovered ? hovered.ch : '😊'}</span>
        <span>{hovered ? hovered.name : "What's Your Mood?"}</span>
      </div>
    </div>
  );
}
