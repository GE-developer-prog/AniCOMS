import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { newsDateLabel } from '../services/news.js';
import { useToast } from '../context/AppProviders.jsx';

/**
 * Peak social share card for a news headline (anime or western).
 * Renders a 1080×1350 portrait card on canvas — photo, category chip,
 * headline, source and AniCOMS branding — that users can download as PNG
 * or share straight to Instagram / X / WhatsApp via the native share sheet.
 * No likes, no comments: sharing is the social feature.
 */

const W = 1080;
const H = 1350;

function wrapText(ctx, text, maxWidth, maxLines) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else {
      line = test;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines) {
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,;:]?$/, '')}…`;
  }
  return lines;
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function drawShareCard(canvas, item, imageUrl) {
  const ctx = canvas.getContext('2d');
  canvas.width = W;
  canvas.height = H;

  // Background: AniCOMS deep ink with blue→purple glow.
  ctx.fillStyle = '#09090F';
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.85, 0, 80, W * 0.85, 0, 900);
  glow.addColorStop(0, 'rgba(139,92,246,0.55)');
  glow.addColorStop(1, 'rgba(139,92,246,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  const glow2 = ctx.createRadialGradient(0, H, 80, 0, H, 800);
  glow2.addColorStop(0, 'rgba(0,171,240,0.4)');
  glow2.addColorStop(1, 'rgba(0,171,240,0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  // Photo area (top 58%).
  const photoH = Math.round(H * 0.58);
  const img = await loadImage(imageUrl);
  if (img) {
    const scale = Math.max(W / img.width, photoH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, photoH);
    ctx.clip();
    ctx.drawImage(img, (W - dw) / 2, (photoH - dh) / 2, dw, dh);
    ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(0, 0, W, photoH);
    grad.addColorStop(0, '#00ABF0');
    grad.addColorStop(1, '#8B5CF6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, photoH);
  }
  // Fade photo into background.
  const fade = ctx.createLinearGradient(0, photoH - 320, 0, photoH);
  fade.addColorStop(0, 'rgba(9,9,15,0)');
  fade.addColorStop(1, '#09090F');
  ctx.fillStyle = fade;
  ctx.fillRect(0, photoH - 320, W, 320);

  // Water-glass panel over the lower photo + text zone: frosted translucent
  // sheet with a glossy streak and droplets, like wet glass.
  const glassY = photoH - 190;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(36, glassY, W - 72, H - glassY - 36, 48);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.38)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, glassY, W, H);
  sheen.addColorStop(0, 'rgba(255,255,255,0.20)');
  sheen.addColorStop(0.35, 'rgba(255,255,255,0.03)');
  sheen.addColorStop(0.7, 'rgba(139,92,246,0.14)');
  sheen.addColorStop(1, 'rgba(0,171,240,0.10)');
  ctx.fillStyle = sheen;
  ctx.fillRect(36, glassY, W - 72, H - glassY - 36);
  ctx.restore();
  // Glossy streak.
  ctx.save();
  ctx.translate(240, glassY + 66);
  ctx.rotate(-0.32);
  const streak = ctx.createLinearGradient(0, -26, 0, 26);
  streak.addColorStop(0, 'rgba(255,255,255,0)');
  streak.addColorStop(0.5, 'rgba(255,255,255,0.5)');
  streak.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = streak;
  ctx.beginPath();
  ctx.roundRect(-170, -26, 340, 52, 26);
  ctx.fill();
  ctx.restore();
  // Water droplets.
  for (const [dx, dy, r] of [[150, glassY + 90, 17], [930, glassY + 60, 13], [880, H - 240, 20], [130, H - 300, 12], [980, glassY + 300, 10], [90, glassY + 340, 9]]) {
    const drop = ctx.createRadialGradient(dx - r * 0.35, dy - r * 0.35, 1, dx, dy, r);
    drop.addColorStop(0, 'rgba(255,255,255,0.95)');
    drop.addColorStop(0.55, 'rgba(255,255,255,0.18)');
    drop.addColorStop(1, 'rgba(0,171,240,0.30)');
    ctx.fillStyle = drop;
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const pad = 84;
  let y = photoH - 40;

  // Category chip.
  const category = (item.categories?.[0] || 'News').toUpperCase();
  ctx.font = '700 30px Inter, Arial, sans-serif';
  const chipW = ctx.measureText(category).width + 56;
  const chipGrad = ctx.createLinearGradient(pad, 0, pad + chipW, 0);
  chipGrad.addColorStop(0, '#00ABF0');
  chipGrad.addColorStop(1, '#8B5CF6');
  ctx.fillStyle = chipGrad;
  ctx.beginPath();
  ctx.roundRect(pad, y - 44, chipW, 56, 28);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.fillText(category, pad + 28, y - 15);
  y += 70;

  // Headline.
  ctx.font = '800 58px "Space Grotesk", Inter, Arial, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  const lines = wrapText(ctx, item.title, W - pad * 2, 4);
  for (const line of lines) {
    ctx.fillText(line, pad, y + 30);
    y += 72;
  }
  y += 26;

  // Source + time.
  ctx.font = '600 32px Inter, Arial, sans-serif';
  ctx.fillStyle = '#A1A1AA';
  ctx.fillText(
    item.rating
      ? `★ ${item.rating} / 10 · ${item.source || 'AniCOMS'}`
      : `${item.source || 'Anime News Network'} · ${newsDateLabel(item.pubDate)}`,
    pad,
    y + 16,
  );

  // Footer branding: AC mark + wordmark + tagline.
  const footY = H - 92;
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, footY - 52);
  ctx.lineTo(W - pad, footY - 52);
  ctx.stroke();
  ctx.font = '800 44px Orbitron, "Space Grotesk", Arial, sans-serif';
  ctx.fillStyle = '#00ABF0';
  ctx.fillText('A', pad, footY);
  const aW = ctx.measureText('A').width;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('NI', pad + aW, footY);
  const niW = ctx.measureText('NI').width;
  ctx.fillStyle = '#8B5CF6';
  ctx.fillText('C', pad + aW + niW, footY);
  const cW = ctx.measureText('C').width;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('OMS', pad + aW + niW + cW, footY);
  ctx.font = '600 26px Inter, Arial, sans-serif';
  ctx.fillStyle = '#A1A1AA';
  const tag = 'Discover your anime';
  ctx.fillText(tag, W - pad - ctx.measureText(tag).width, footY);
}

export default function NewsShareCard({ item, image, onClose }) {
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);
  const toast = useToast();

  useEffect(() => {
    let alive = true;
    drawShareCard(canvasRef.current, item, image).then(() => {
      if (alive) setReady(true);
    });
    const onKey = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      alive = false;
      window.removeEventListener('keydown', onKey);
    };
  }, [item, image, onClose]);

  const fileName = `anicoms-news-${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}.png`;

  const download = () => {
    canvasRef.current.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Share card downloaded', 'Post it to Instagram, X or WhatsApp.');
    }, 'image/png');
  };

  const share = async () => {
    const blob = await new Promise((resolve) => canvasRef.current.toBlob(resolve, 'image/png'));
    const file = new File([blob], fileName, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: item.title,
        text: `${item.title} — via AniCOMS`,
        url: item.link,
      }).catch(() => {});
    } else if (navigator.share) {
      await navigator.share({ title: item.title, text: item.title, url: item.link }).catch(() => {});
    } else {
      await navigator.clipboard?.writeText(item.link).catch(() => {});
      toast.info('Link copied', 'Download the card and paste the link in your post.');
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[140] grid place-items-center overflow-y-auto bg-ink/80 p-4 backdrop-blur-md animate-fade-in"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="News share card"
        className="ring-gradient w-full max-w-sm rounded-[28px] p-5 shadow-card animate-pop-in"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">Share this news</h2>
            <p className="mt-0.5 text-sm text-muted">Peak card, ready for Instagram, X and WhatsApp.</p>
          </div>
          <button
            type="button"
            aria-label="Close share card"
            onClick={onClose}
            className="glass grid h-9 w-9 shrink-0 place-items-center rounded-full"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-hidden rounded-3xl ring-1 ring-white/10">
          <canvas ref={canvasRef} className="block aspect-[4/5] w-full" aria-label="Share card preview" />
        </div>
        {!ready && <p className="mt-3 text-center text-sm text-muted">Designing your card…</p>}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={share}
            disabled={!ready}
            className="bg-brand-gradient btn-shine inline-flex items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white shadow-glow-purple transition hover:scale-[1.02] active:scale-95 disabled:opacity-50"
          >
            <i className="fa-solid fa-share-nodes" aria-hidden="true" />
            Share card
          </button>
          <button
            type="button"
            onClick={download}
            disabled={!ready}
            className="glass inline-flex items-center justify-center gap-2 rounded-full py-3 text-sm font-bold transition hover:border-brand-blue/60 hover:text-brand-blue active:scale-95 disabled:opacity-50"
          >
            <i className="fa-solid fa-download" aria-hidden="true" />
            Download PNG
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
