import { useEffect, useRef, useState } from 'react';
import {
  BarChart2,
  ImagePlus,
  Megaphone,
  Plus,
  Smile,
  Star,
  X,
} from 'lucide-react';
import { createPostRequest } from '../../api/postApi';
import { getApiErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Button from '../ui/Button';
import EmojiPicker from './EmojiPicker';
import styles from './CreatePostCard.module.css';

const MAX_TEXT_LENGTH = 2000;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

const DURATION_OPTIONS = [
  { hours: 24, label: '24h' },
  { hours: 72, label: '3 Days' },
  { hours: 168, label: '7 Days' },
];

const PROMO_CATEGORIES = [
  'App / Website',
  'Refer And Earn',
  'E-Commerce',
  'Community',
  'Crypto',
  'Education',
  'Other',
];

export default function CreatePostCard({
  onPostCreated,
  onRequireAuth,
  textareaRef,
  onFeedModeChange,
  feedMode = 'all',
}) {
  const { isAuthenticated, syncPoints } = useAuth();
  const { showToast } = useToast();

  // Mode: "post" | "poll" | "promotion"
  const [mode, setMode] = useState(feedMode === 'promotion' ? 'promotion' : 'post');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Regular post state
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  // Poll state
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [pollDuration, setPollDuration] = useState(24);

  // Promotion state
  const [promo, setPromo] = useState({
    appName: '',
    title: '',
    description: '',
    buttonText: '',
    category: '',
    buttonLink: '',
  });

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef(null);
  const localQuestionRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleGuard = (label) => {
    if (!isAuthenticated) {
      if (onRequireAuth) onRequireAuth(label);
      return false;
    }
    return true;
  };

  const handleImageSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Please choose a JPEG, PNG, WebP, or GIF image.');
      event.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Image size must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setError('');
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    if (mode !== 'post') setMode('post');
  };

  const handleRemoveImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleInsertEmoji = (emoji) => {
    if (mode === 'poll') {
      setPollQuestion((prev) => prev + emoji);
      localQuestionRef.current?.focus();
    } else if (mode === 'promotion') {
      setPromo((prev) => ({ ...prev, description: prev.description + emoji }));
    } else {
      setText((prev) => (prev.length + emoji.length <= MAX_TEXT_LENGTH ? prev + emoji : prev));
      textareaRef?.current?.focus();
    }
  };

  const handlePollOptionChange = (index, value) => {
    setPollOptions((prev) => prev.map((opt, idx) => (idx === index ? value : opt)));
    if (error) setError('');
  };

  const handleAddPollOption = () => {
    if (pollOptions.length >= 6) return;
    setPollOptions((prev) => [...prev, '']);
  };

  const handleRemovePollOption = (index) => {
    if (pollOptions.length <= 2) return;
    setPollOptions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const switchMode = (nextMode) => {
    setError('');
    setShowEmojiPicker(false);
    setMode(nextMode);
    if (onFeedModeChange) {
      onFeedModeChange(nextMode === 'promotion' ? 'promotion' : 'all');
    }
  };

  const isValidPost = () => {
    if (mode === 'poll') {
      const validOpts = pollOptions.map((o) => o.trim()).filter(Boolean);
      return pollQuestion.trim().length > 0 && validOpts.length >= 2;
    }
    if (mode === 'promotion') {
      return (
        promo.appName.trim() &&
        promo.title.trim() &&
        promo.description.trim() &&
        promo.buttonText.trim() &&
        promo.category.trim() &&
        promo.buttonLink.trim()
      );
    }
    return text.trim().length > 0 || Boolean(imageFile);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!handleGuard('create a post')) return;

    setError('');

    let payload = { postType: mode };

    if (mode === 'poll') {
      const cleanedOpts = pollOptions.map((o) => o.trim()).filter(Boolean);
      if (!pollQuestion.trim()) {
        setError('Please ask a question for your poll.');
        return;
      }
      if (cleanedOpts.length < 2) {
        setError('Please fill in at least 2 poll options.');
        return;
      }
      payload.poll = {
        question: pollQuestion.trim(),
        options: cleanedOpts,
        durationHours: pollDuration,
      };
    } else if (mode === 'promotion') {
      if (!isValidPost()) {
        setError('Please complete all promotion fields.');
        return;
      }
      try {
        const parsed = new URL(promo.buttonLink.trim());
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          throw new Error('bad protocol');
        }
      } catch (_err) {
        setError('Button Link must start with https:// or http://');
        return;
      }
      payload.promotion = {
        appName: promo.appName.trim(),
        title: promo.title.trim(),
        description: promo.description.trim(),
        buttonText: promo.buttonText.trim(),
        category: promo.category.trim(),
        buttonLink: promo.buttonLink.trim(),
      };
    } else {
      const trimmed = text.trim();
      if (!trimmed && !imageFile) {
        setError('Write something or attach an image to share a post.');
        return;
      }
      payload.text = trimmed;
      payload.imageFile = imageFile;
    }

    setIsSubmitting(true);
    try {
      const data = await createPostRequest(payload);
      setShowEmojiPicker(false);

      if (mode === 'poll') {
        setPollQuestion('');
        setPollOptions(['', '']);
        setPollDuration(24);
      } else if (mode === 'promotion') {
        setPromo({
          appName: '',
          title: '',
          description: '',
          buttonText: '',
          category: '',
          buttonLink: '',
        });
      } else {
        setText('');
        handleRemoveImage();
      }
      if (mode !== 'promotion') {
        setMode('post');
      }

      if (typeof data.rewardPoints === 'number') {
        syncPoints(data.rewardPoints);
      }
      const bonusLabel = data.pointsDelta ? ` (+${data.pointsDelta} pts)` : '';
      showToast(`Published!${bonusLabel}`, 'success');
      if (onPostCreated) onPostCreated(data.post);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Could not publish right now.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const headingText =
    mode === 'poll'
      ? 'Create Poll'
      : mode === 'promotion'
        ? 'Create Promotion'
        : 'Create Post';

  return (
    <section className={styles.card} aria-label={headingText}>
      <div className={styles.topRow}>
        <h2 className={styles.heading}>{headingText}</h2>

        <div className={styles.modePillWrap} role="tablist" aria-label="Composer mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode !== 'promotion'}
            onClick={() => switchMode('post')}
            className={`${styles.modePill} ${mode !== 'promotion' ? styles.modePillActive : ''}`}
          >
            All Posts
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'promotion'}
            onClick={() => switchMode('promotion')}
            className={`${styles.modePill} ${mode === 'promotion' ? styles.modePillActive : ''}`}
          >
            Promotions
          </button>
        </div>
      </div>

      <div className={styles.bonusBanner}>
        {mode === 'promotion' ? (
          <>
            <Megaphone size={15} />
            <span>Share your app, website, or offer with the PerkPost community</span>
          </>
        ) : (
          <>
            <Star size={15} fill="currentColor" />
            <span>First post of the day gets +100 Points!</span>
          </>
        )}
      </div>

      <form onSubmit={handleSubmit} className={styles.composerBody} noValidate>
        {/* MODE 1: REGULAR POST */}
        {mode === 'post' && (
          <>
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                if (error) setError('');
              }}
              onFocus={() => handleGuard('create a post')}
              placeholder="What's on your mind?"
              maxLength={MAX_TEXT_LENGTH}
              className={styles.textarea}
              disabled={isSubmitting}
              aria-label="Post text"
            />

            {previewUrl && (
              <div className={styles.previewWrap}>
                <img src={previewUrl} alt="Selected preview" className={styles.previewImage} />
                <button
                  type="button"
                  className={styles.removeImageBtn}
                  onClick={handleRemoveImage}
                  disabled={isSubmitting}
                  aria-label="Remove selected image"
                >
                  <X size={16} />
                </button>
              </div>
            )}
          </>
        )}

        {/* MODE 2: CREATE POLL */}
        {mode === 'poll' && (
          <>
            <textarea
              ref={localQuestionRef}
              value={pollQuestion}
              onChange={(event) => {
                setPollQuestion(event.target.value);
                if (error) setError('');
              }}
              onFocus={() => handleGuard('create a poll')}
              placeholder="Ask a question..."
              maxLength={300}
              className={styles.textarea}
              disabled={isSubmitting}
              aria-label="Poll question"
            />

            <div className={styles.pollOptions}>
              {pollOptions.map((opt, idx) => (
                <div key={idx} className={styles.pollOptionRow}>
                  <input
                    type="text"
                    value={opt}
                    onChange={(event) => handlePollOptionChange(idx, event.target.value)}
                    placeholder={`Option ${idx + 1}`}
                    maxLength={100}
                    className={styles.fieldInput}
                    disabled={isSubmitting}
                  />
                  {pollOptions.length > 2 && (
                    <button
                      type="button"
                      className={styles.removeOptionBtn}
                      onClick={() => handleRemovePollOption(idx)}
                      aria-label={`Remove option ${idx + 1}`}
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              ))}

              {pollOptions.length < 6 && (
                <button
                  type="button"
                  className={styles.addOptionBtn}
                  onClick={handleAddPollOption}
                  disabled={isSubmitting}
                >
                  <Plus size={16} />
                  Add Option
                </button>
              )}
            </div>

            <div className={styles.durationRow}>
              <span className={styles.durationLabel}>Duration:</span>
              {DURATION_OPTIONS.map((item) => (
                <button
                  key={item.hours}
                  type="button"
                  onClick={() => setPollDuration(item.hours)}
                  className={`${styles.durationPill} ${
                    pollDuration === item.hours ? styles.durationActive : ''
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </>
        )}

        {/* MODE 3: CREATE PROMOTION */}
        {mode === 'promotion' && (
          <>
            <input
              type="text"
              value={promo.appName}
              onChange={(event) => setPromo((prev) => ({ ...prev, appName: event.target.value }))}
              placeholder="App/Website Name (e.g. PerkPost)"
              maxLength={80}
              className={styles.fieldInput}
              disabled={isSubmitting}
            />
            <input
              type="text"
              value={promo.title}
              onChange={(event) => setPromo((prev) => ({ ...prev, title: event.target.value }))}
              placeholder="Promotion Title"
              maxLength={120}
              className={`${styles.fieldInput} ${styles.fieldTitle}`}
              disabled={isSubmitting}
            />
            <textarea
              value={promo.description}
              onChange={(event) =>
                setPromo((prev) => ({ ...prev, description: event.target.value }))
              }
              placeholder="Promotion Description..."
              maxLength={600}
              className={styles.textarea}
              disabled={isSubmitting}
            />
            <div className={styles.twoCol}>
              <input
                type="text"
                value={promo.buttonText}
                onChange={(event) =>
                  setPromo((prev) => ({ ...prev, buttonText: event.target.value }))
                }
                placeholder="Button Text (e.g. Shop Now)"
                maxLength={40}
                className={styles.fieldInput}
                disabled={isSubmitting}
              />
              <select
                value={promo.category}
                onChange={(event) =>
                  setPromo((prev) => ({ ...prev, category: event.target.value }))
                }
                className={styles.fieldSelect}
                disabled={isSubmitting}
                aria-label="Promotion category"
              >
                <option value="">Select Category</option>
                {PROMO_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="url"
              value={promo.buttonLink}
              onChange={(event) =>
                setPromo((prev) => ({ ...prev, buttonLink: event.target.value }))
              }
              placeholder="Button Link (https://...)"
              maxLength={500}
              className={styles.fieldInput}
              disabled={isSubmitting}
            />
          </>
        )}

        {error && <p className={styles.errorText}>{error}</p>}

        {/* Bottom Action Toolbar */}
        <div className={styles.toolbar}>
          <div className={styles.toolActions}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleImageSelect}
              className={styles.hiddenInput}
              aria-label="Upload image"
            />
            <button
              type="button"
              className={styles.toolBtn}
              title="Add photo"
              aria-label="Add photo"
              disabled={isSubmitting}
              onClick={() => {
                if (!handleGuard('upload an image')) return;
                fileInputRef.current?.click();
              }}
            >
              <ImagePlus size={20} />
            </button>

            <button
              type="button"
              className={`${styles.toolBtn} ${showEmojiPicker ? styles.toolActive : ''}`}
              title="Add emoji"
              aria-label="Toggle emoji picker"
              disabled={isSubmitting}
              onClick={() => setShowEmojiPicker((prev) => !prev)}
            >
              <Smile size={20} />
            </button>

            <button
              type="button"
              className={`${styles.toolBtn} ${mode === 'poll' ? styles.toolActive : ''}`}
              title="Create poll"
              aria-label="Create poll"
              disabled={isSubmitting}
              onClick={() => switchMode(mode === 'poll' ? 'post' : 'poll')}
            >
              <BarChart2 size={20} />
            </button>

            <button
              type="button"
              className={`${styles.toolBtn} ${styles.promoteToolBtn} ${
                mode === 'promotion' ? styles.toolActive : ''
              }`}
              disabled={isSubmitting}
              onClick={() => switchMode(mode === 'promotion' ? 'post' : 'promotion')}
            >
              <Megaphone size={19} />
              <span>Promote</span>
            </button>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={isSubmitting}
            disabled={isAuthenticated ? !isValidPost() : false}
          >
            {mode === 'promotion' ? 'Promote' : 'Post'}
          </Button>
        </div>

        {showEmojiPicker && (
          <EmojiPicker
            onSelect={handleInsertEmoji}
            onClose={() => setShowEmojiPicker(false)}
          />
        )}
      </form>
    </section>
  );
}
