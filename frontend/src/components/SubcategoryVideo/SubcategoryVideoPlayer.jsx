/**
 * SubcategoryVideoPlayer
 * Shows on the product listing page when a subcategory is selected.
 * Fetches the single published video for that category+subcategory pair.
 * Falls back to a "Video coming soon" placeholder if none exists.
 */
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../api/axios";
import "./SubcategoryVideoPlayer.css";

export default function SubcategoryVideoPlayer({ category, subcategory }) {
  const navigate = useNavigate();
  const videoRef = useRef(null);

  const [video,   setVideo]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!category || !subcategory) { setLoading(false); return; }
    setLoading(true);
    setPlaying(false);
    setVideo(null);
    API.get(`/videos/subcategory/${encodeURIComponent(category)}/${encodeURIComponent(subcategory)}`)
      .then(res => setVideo(res.data.video || null))
      .catch(() => setVideo(null))
      .finally(() => setLoading(false));
  }, [category, subcategory]);

  const handlePlay = () => {
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
      setPlaying(true);
    }
  };

  const handleShopNow = () => {
    if (!video) return;
    if (video.buttonLink) {
      navigate(video.buttonLink.startsWith("http") ? "/products" : video.buttonLink);
    } else {
      navigate(`/products?category=${encodeURIComponent(category)}&subcategory=${encodeURIComponent(subcategory)}`);
    }
  };

  if (!category || !subcategory) return null;

  if (loading) {
    return (
      <div className="svp-wrap svp-skeleton">
        <div className="svp-skel-thumb" />
        <div className="svp-skel-info">
          <div className="svp-skel-line tall" />
          <div className="svp-skel-line" />
          <div className="svp-skel-line short" />
        </div>
      </div>
    );
  }

  /* ── "Video coming soon" placeholder ── */
  if (!video) {
    return (
      <div className="svp-wrap svp-placeholder">
        <div className="svp-placeholder-thumb">
          <span className="svp-placeholder-icon">🎬</span>
        </div>
        <div className="svp-placeholder-info">
          <span className="svp-cat-tag">{category} › {subcategory}</span>
          <h4 className="svp-placeholder-title">Promotional Video Coming Soon</h4>
          <p className="svp-placeholder-desc">
            We're preparing an exclusive video for {subcategory} products. Check back soon!
          </p>
        </div>
      </div>
    );
  }

  /* ── Published video ── */
  const fmtDuration = (s) => {
    if (!s || s <= 0) return "";
    const m = Math.floor(s / 60);
    const sec = Math.round(s % 60);
    return `${m}:${String(sec).padStart(2,"0")}`;
  };

  return (
    <div className="svp-wrap svp-active">
      {/* Video player */}
      <div className="svp-player">
        {playing ? (
          <video
            ref={videoRef}
            src={video.videoUrl}
            poster={video.thumbnailUrl || undefined}
            controls playsInline autoPlay
            className="svp-video"
          />
        ) : (
          <div className="svp-thumb" onClick={handlePlay}>
            {video.thumbnailUrl ? (
              <img src={video.thumbnailUrl} alt={video.title} className="svp-thumb-img" loading="lazy" />
            ) : (
              <div className="svp-thumb-fallback">🎬</div>
            )}
            <button className="svp-play-btn" aria-label="Play promotional video">
              <span>▶</span>
            </button>
            {fmtDuration(video.duration) && (
              <span className="svp-duration-badge">{fmtDuration(video.duration)}</span>
            )}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="svp-info">
        <span className="svp-cat-tag">{video.category} › {video.subcategory}</span>
        <h4 className="svp-title">{video.title}</h4>
        {video.description && (
          <p className="svp-desc">{video.description}</p>
        )}
        <div className="svp-actions">
          <button className="svp-shop-btn" onClick={handleShopNow}>
            {video.buttonText || "Shop Now"} →
          </button>
          {!playing && (
            <button className="svp-watch-btn" onClick={handlePlay}>
              ▶ Watch
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
