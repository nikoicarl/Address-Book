import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PageLayout from '../../components/common/PageLayout';
import { T } from '../../styles/designTokens';

/* ─── static data ───────────────────────────────────────── */
const CARDS = [
  {
    type: 'Recipe',
    img: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600&q=80',
    title: 'Spicy Jollof Rice Perfection',
    desc: 'Aromatic rice cooked in tomato sauce with secret spices passed down through generations.',
    tags: ['#Jollof', '#AfricanCuisine'],
    author: 'Chef Jide', av: 'CJ', avBg: 'linear-gradient(135deg,#D4622A,#8B3A10)',
    time: '2h ago', likes: 142, comments: 38,
  },
  {
    type: 'Video',
    img: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80',
    title: 'Street Food Around the World',
    desc: 'A journey through the most iconic street food dishes from Lagos to Bangkok.',
    tags: ['#StreetFood', '#FoodTravel'],
    author: 'Kwame M.', av: 'KM', avBg: 'linear-gradient(135deg,#7c4a1e,#4a2c10)',
    time: '4h ago', likes: 89, comments: 22,
  },
  {
    type: 'Discussion',
    img: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80',
    title: 'Best Comfort Foods?',
    desc: "What's your go-to comfort meal? Share your favourites from back home.",
    tags: ['#ComfortFood', '#CommunityTalk'],
    author: 'Nkechi A.', av: 'NA', avBg: 'linear-gradient(135deg,#1B6B45,#0d4028)',
    time: '6h ago', likes: 203, comments: 67,
  },
  {
    type: 'Recipe',
    img: 'https://images.unsplash.com/photo-1558030006-450675393462?w=600&q=80',
    title: 'Suya Spice Grilled Chicken',
    desc: 'Authentic Northern Nigerian suya spice blend that packs serious heat and flavour.',
    tags: ['#Suya', '#Grilling'],
    author: 'Fatima O.', av: 'FO', avBg: 'linear-gradient(135deg,#b5541a,#8b3a10)',
    time: '1d ago', likes: 76, comments: 19,
  },
  {
    type: 'Video',
    img: 'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=600&q=80',
    title: 'Sunday Brunch Ideas',
    desc: 'Fresh, colourful and easy brunch dishes to make your weekend mornings special.',
    tags: ['#Brunch', '#WeekendCooking'],
    author: 'Zara Ade', av: 'ZA', avBg: 'linear-gradient(135deg,#2d6a4f,#1b4332)',
    time: '1d ago', likes: 118, comments: 41,
  },
  {
    type: 'Recipe',
    img: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600&q=80',
    title: 'Healthy Bowl Recipes',
    desc: 'Nourishing grain bowls packed with flavour — great for meal prep all week long.',
    tags: ['#HealthyEating', '#MealPrep'],
    author: 'Chef Jide', av: 'CJ', avBg: 'linear-gradient(135deg,#D4622A,#8B3A10)',
    time: '2d ago', likes: 315, comments: 84,
  },
];

const CREATORS = [
  { name: 'Chef Jide',  stat: '4.2k followers', av: 'CJ', bg: 'linear-gradient(135deg,#D4622A,#8B3A10)' },
  { name: 'Nkechi A.', stat: '3.1k followers', av: 'NA', bg: 'linear-gradient(135deg,#1B6B45,#0d4028)' },
  { name: 'Kwame M.',  stat: '2.8k followers', av: 'KM', bg: 'linear-gradient(135deg,#7c4a1e,#4a2c10)' },
];

const HASHTAGS = [
  { tag: '#JollofWars',    count: '8.2k' },
  { tag: '#AfroEats',      count: '6.7k' },
  { tag: '#CommunityTalk', count: '4.1k' },
  { tag: '#LagosFood',     count: '3.5k' },
  { tag: '#AfricanSnacks', count: '2.9k' },
];

const STORIES = [
  { av: 'CJ', label: 'Chef Jide', bg: 'linear-gradient(135deg,#D4622A,#8B3A10)' },
  { av: 'NA', label: 'Nkechi A.', bg: 'linear-gradient(135deg,#1B6B45,#0d4028)' },
  { av: 'KM', label: 'Kwame M.',  bg: 'linear-gradient(135deg,#7c4a1e,#4a2c10)' },
  { av: 'FO', label: 'Fatima O.', bg: 'linear-gradient(135deg,#b5541a,#8b3a10)' },
  { av: 'ZA', label: 'Zara Ade',  bg: 'linear-gradient(135deg,#2d6a4f,#1b4332)' },
];

const TABS = ['Trending', 'Latest', 'Recipes', 'Videos', 'Discussions'];

const TYPE_ICON = {
  Recipe:     'fa-utensils',
  Video:      'fa-play',
  Discussion: 'fa-comments',
};

/* ─── type badge ─────────────────────────────────────────── */
function TypeBadge({ type }) {
  return (
    <div style={{
      position: 'absolute', top: 10, left: 10,
      background: 'rgba(0,0,0,0.52)', color: '#fff',
      fontSize: '0.62rem', fontWeight: 600,
      padding: '3px 9px', borderRadius: 6,
      display: 'flex', alignItems: 'center', gap: 5,
    }}>
      <i className={`fa-solid ${TYPE_ICON[type] ?? 'fa-circle'}`} style={{ fontSize: '0.55rem' }} />
      {type}
    </div>
  );
}

/* ─── action button ─────────────────────────────────────── */
function ActionBtn({ icon, solidIcon, label, active, activeColor, onClick }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 4,
        padding: '4px 8px', borderRadius: 7,
        fontSize: '0.65rem', fontWeight: 600,
        color: active ? activeColor : hov ? T.text : T.muted,
        background: hov ? T.sand : 'none',
        border: 'none', cursor: 'pointer', fontFamily: T.font,
        transition: 'all 0.13s',
      }}
    >
      <i className={`${active && solidIcon ? 'fa-solid' : 'fa-regular'} ${icon}`} style={{ fontSize: '0.75rem' }} />
      {label}
    </button>
  );
}

/* ─── feed card ─────────────────────────────────────────── */
function FeedCard({ card, index, liked, saved, onLike, onSave }) {
  const isLiked = liked.has(index);
  const isSaved = saved.has(index);
  const [hov, setHov] = useState(false);

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: '#fff', borderRadius: 18,
        border: `1.5px solid ${hov ? '#D4A880' : T.border}`,
        overflow: 'hidden', transition: 'all 0.18s',
        transform: hov ? 'translateY(-3px)' : 'none',
        boxShadow: hov ? '0 8px 24px rgba(0,0,0,0.09)' : '0 2px 8px rgba(0,0,0,0.04)',
        fontFamily: T.font,
      }}
    >
      {/* tall portrait image */}
      <div style={{ position: 'relative' }}>
        <img
          src={card.img}
          alt={card.title}
          style={{ width: '100%', height: 340, objectFit: 'cover', display: 'block' }}
        />
        <TypeBadge type={card.type} />
      </div>

      <div style={{ padding: '14px 15px 12px' }}>

        {/* title */}
        <div style={{
          fontWeight: 700, fontSize: '0.95rem', color: T.text,
          lineHeight: 1.3, marginBottom: 6,
          display: '-webkit-box', WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical', overflow: 'hidden',
        }}>
          {card.title}
        </div>

        {/* desc */}
        <div style={{
          fontSize: '0.72rem', color: T.muted, lineHeight: 1.5, marginBottom: 10,
          display: '-webkit-box', WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical', overflow: 'hidden',
        }}>
          {card.desc}
        </div>

        {/* author + hashtags */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 12 }}>
          <div style={{
            width: 28, height: 28, borderRadius: '50%', background: card.avBg,
            flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.6rem', fontWeight: 700, color: '#fff', marginTop: 1,
          }}>
            {card.av}
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', fontWeight: 600, color: T.text, marginBottom: 3 }}>
              {card.author}
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {card.tags.map(t => (
                <span key={t} style={{ fontSize: '0.65rem', fontWeight: 600, color: T.brandHex }}>
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* divider */}
        <div style={{ height: 1, background: T.border, marginBottom: 10 }} />

        {/* actions with text labels */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <ActionBtn icon="fa-heart" solidIcon label="Like" active={isLiked} activeColor={T.brandHex} onClick={onLike} />
          <ActionBtn icon="fa-comment" label="Comment" active={false} activeColor={T.brandHex} onClick={() => {}} />
          <ActionBtn icon="fa-paper-plane" label="Share" active={false} onClick={() => {}} />
          <ActionBtn icon="fa-bookmark" solidIcon label="Save" active={isSaved} activeColor={T.green} onClick={onSave} />
        </div>
      </div>
    </div>
  );
}

/* ─── main page ─────────────────────────────────────────── */
export default function CommunityHub() {
  const [activeTab, setActiveTab] = useState(0);
  const [liked,     setLiked]     = useState(new Set());
  const [saved,     setSaved]     = useState(new Set());
  const [followed,  setFollowed]  = useState(new Set());
  const [cards,     setCards]     = useState(CARDS);

  const toggleLike = (i) => {
    const wasLiked = liked.has(i);
    setLiked(prev => { const n = new Set(prev); wasLiked ? n.delete(i) : n.add(i); return n; });
    setCards(cs => cs.map((c, idx) => idx === i ? { ...c, likes: c.likes + (wasLiked ? -1 : 1) } : c));
  };

  const toggleSave = (i) => {
    setSaved(prev => { const n = new Set(prev); n.has(i) ? n.delete(i) : n.add(i); return n; });
  };

  const toggleFollow = (i) => {
    setFollowed(prev => { const n = new Set(prev); n.has(i) ? n.delete(i) : n.add(i); return n; });
  };

  return (
    <PageLayout>
      <style>{`
        .ch-feed { scrollbar-width: thin; scrollbar-color: ${T.border} transparent; }
        .ch-feed::-webkit-scrollbar { width: 4px; }
        .ch-feed::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 4px; }
        .ch-stories::-webkit-scrollbar { display: none; }
      `}</style>

      <div style={{ display: 'flex', height: '100%', fontFamily: T.font, background: T.cream, overflow: 'hidden' }}>

        {/* ── CENTRE COLUMN ── */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

          {/* page title row */}
          <div style={{
            background: '#fff', borderBottom: `1.5px solid ${T.border}`,
            padding: '16px 24px', flexShrink: 0,
          }}>
            <h1 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: T.text, fontFamily: T.font }}>
              Community Hub
            </h1>
            <p style={{ margin: '3px 0 0', fontSize: '0.72rem', color: T.muted, fontFamily: T.font }}>
              Connect, share &amp; discover African culture
            </p>
          </div>

          {/* tabs */}
          <div style={{
            display: 'flex', background: '#fff',
            borderBottom: `1.5px solid ${T.border}`,
            padding: '0 24px', flexShrink: 0,
            overflowX: 'auto', scrollbarWidth: 'none',
          }}>
            {TABS.map((t, i) => (
              <button
                key={t}
                onClick={() => setActiveTab(i)}
                style={{
                  padding: '11px 18px', fontSize: '0.75rem', fontWeight: 600,
                  cursor: 'pointer', whiteSpace: 'nowrap',
                  background: 'none', border: 'none', fontFamily: T.font,
                  color: activeTab === i ? T.brandHex : T.muted,
                  borderBottom: `2.5px solid ${activeTab === i ? T.brandHex : 'transparent'}`,
                  transition: 'all 0.15s',
                }}
              >
                {t}
              </button>
            ))}
          </div>

          {/* stories */}
          <div
            className="ch-stories"
            style={{
              display: 'flex', gap: 12, padding: '14px 24px',
              overflowX: 'auto', flexShrink: 0,
              background: '#fff', borderBottom: `1px solid ${T.border}`,
            }}
          >
            {/* add story */}
            <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
              <div style={{
                width: 52, height: 52, borderRadius: '50%',
                background: T.sand, border: `1.5px dashed ${T.border}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: T.brandHex,
              }}>
                <i className="fa-solid fa-plus" style={{ fontSize: '1rem' }} />
              </div>
              <span style={{ fontSize: '0.6rem', color: T.brandHex, fontWeight: 600, whiteSpace: 'nowrap' }}>Your Story</span>
            </div>

            {STORIES.map(s => (
              <div key={s.av} style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                <div style={{ width: 52, height: 52, borderRadius: '50%', padding: 2.5, background: `linear-gradient(135deg,${T.brandHex},#f0a060)` }}>
                  <div style={{
                    width: '100%', height: '100%', borderRadius: '50%',
                    border: '2px solid #fff', background: s.bg,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.72rem', fontWeight: 700, color: '#fff',
                  }}>
                    {s.av}
                  </div>
                </div>
                <span style={{ fontSize: '0.6rem', color: T.muted, fontWeight: 500, maxWidth: 54, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textAlign: 'center' }}>
                  {s.label}
                </span>
              </div>
            ))}
          </div>

          {/* card feed */}
          <div className="ch-feed" style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }}>
              {cards.map((card, i) => (
                <FeedCard
                  key={i} card={card} index={i}
                  liked={liked} saved={saved}
                  onLike={() => toggleLike(i)}
                  onSave={() => toggleSave(i)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div style={{
          width: 220, background: '#fff',
          borderLeft: `1.5px solid ${T.border}`,
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden', flexShrink: 0,
        }}>

          {/* top creators */}
          <div style={{ padding: '18px 16px 0' }}>
            <div style={{
              fontSize: '0.63rem', fontWeight: 700,
              letterSpacing: '0.09em', textTransform: 'uppercase',
              color: T.muted, marginBottom: 14,
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <i className="fa-solid fa-star" style={{ color: T.brandHex, fontSize: '0.65rem' }} />
              Top Creators
            </div>

            {CREATORS.map((c, i) => (
              <div key={c.av} style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 13 }}>
                <div style={{
                  width: 34, height: 34, borderRadius: '50%', background: c.bg,
                  flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.65rem', fontWeight: 700, color: '#fff',
                  border: `1.5px solid ${T.border}`,
                }}>
                  {c.av}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.74rem', fontWeight: 600, color: T.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {c.name}
                  </div>
                  <div style={{ fontSize: '0.61rem', color: T.muted }}>{c.stat}</div>
                </div>
                <button
                  onClick={() => toggleFollow(i)}
                  style={{
                    fontSize: '0.62rem', fontWeight: 600, padding: '3px 10px',
                    borderRadius: 6, border: `1.5px solid ${T.brandHex}`,
                    color: followed.has(i) ? '#fff' : T.brandHex,
                    background: followed.has(i) ? T.brandHex : '#fff',
                    cursor: 'pointer', fontFamily: T.font, whiteSpace: 'nowrap',
                    display: 'flex', alignItems: 'center', gap: 4,
                    transition: 'all 0.15s',
                  }}
                >
                  {followed.has(i)
                    ? <><i className="fa-solid fa-check" style={{ fontSize: '0.6rem' }} /> Done</>
                    : 'Follow'
                  }
                </button>
              </div>
            ))}
          </div>

          <div style={{ height: 1, background: T.border, margin: '6px 16px 14px' }} />

          {/* trending hashtags */}
          <div style={{ padding: '0 16px' }}>
            <div style={{
              fontSize: '0.63rem', fontWeight: 700,
              letterSpacing: '0.09em', textTransform: 'uppercase',
              color: T.muted, marginBottom: 12,
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <i className="fa-solid fa-hashtag" style={{ color: T.brandHex, fontSize: '0.65rem' }} />
              Trending
            </div>
            {HASHTAGS.map(h => (
              <div key={h.tag} style={{ display: 'flex', alignItems: 'center', marginBottom: 10, cursor: 'pointer' }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 600, color: T.text, flex: 1 }}>{h.tag}</span>
                <span style={{ fontSize: '0.62rem', color: T.muted, background: T.sand, padding: '2px 8px', borderRadius: 5 }}>
                  {h.count}
                </span>
              </div>
            ))}
          </div>

          {/* CTA */}
          <div style={{
            margin: '14px 12px 12px', marginTop: 'auto',
            borderRadius: 13,
            background: `linear-gradient(140deg,${T.brandHex} 0%,#c25a1a 100%)`,
            padding: '16px 14px', textAlign: 'center',
          }}>
            <div style={{ fontSize: '1.5rem', marginBottom: 7 }}>🍳</div>
            <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#fff', lineHeight: 1.4, marginBottom: 12, fontFamily: T.font }}>
              Share your recipe with the community!
            </div>
            <Link
              to="/community/create"
              style={{
                display: 'block', background: '#fff',
                color: T.brandHex, fontSize: '0.71rem', fontWeight: 700,
                padding: '8px 12px', borderRadius: 8,
                textDecoration: 'none', fontFamily: T.font,
              }}
            >
              <i className="fa-solid fa-plus" style={{ marginRight: 5 }} />
              Share a Recipe
            </Link>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}