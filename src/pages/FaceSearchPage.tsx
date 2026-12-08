import React, { useState } from 'react';
import { Download, Lock, ScanFace, Sparkles, Upload } from 'lucide-react';
import { runFaceSearch } from '../lib/api';

interface MatchedPhoto {
  id: string;
  title: string;
  ceremony: string;
  url: string;
  thumbUrl?: string;
  similarity: number;
}

export function FaceSearchPage() {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [imageBase64, setImageBase64] = useState<string>('');
  const [albumCode, setAlbumCode] = useState('sample-wedding');
  const [guestHint, setGuestHint] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resultMeta, setResultMeta] = useState<{
    provider: string;
    note?: string;
    matches: MatchedPhoto[];
  } | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Please 5 MB se chhoti selfie upload karein.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setPreviewUrl(dataUrl);
      setImageBase64(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!imageBase64) {
      setErrorMsg('Pehle apni ek clear selfie select karein.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await runFaceSearch({ imageBase64, albumCode, guestHint });
      setResultMeta({
        provider: res.provider,
        note: res.note,
        matches: res.matches,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <section className="page-hero">
        <div className="ph-bg">
          <img src="/assets/photos/wedding/thumbs/bride-story.webp" alt="AI Guest Face Search" />
        </div>
        <div className="wrap">
          <span className="eyebrow">AI Guest Photo Finder</span>
          <h1>
            Apni Selfie Se <span className="it">Photos Paayein</span>
          </h1>
          <p className="lead">
            Hazaaron shaadi ki photos scroll karne ki zaroorat nahi — apni ek selfie upload
            karein aur AI turant sirf aapki HD photos filter karke dega.
          </p>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="grid-2" style={{ alignItems: 'start' }}>
            <form className="panel" onSubmit={handleSearch}>
              <span className="eyebrow">Step 1 · Upload Selfie</span>
              <h2 style={{ fontSize: '2rem', margin: '0.45rem 0 1rem' }}>
                Zero-Retention <span className="it">Face Match</span>
              </h2>

              <div className="field">
                <label htmlFor="fs-album">Wedding Album Code</label>
                <select
                  id="fs-album"
                  value={albumCode}
                  onChange={(e) => setAlbumCode(e.target.value)}
                >
                  <option value="sample-wedding">Rewa Demo Wedding Album (sample-wedding)</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="fs-hint">Optional Guest Tag (e.g., bride, groom, haldi)</label>
                <input
                  id="fs-hint"
                  placeholder="Optional filter hint for demo mode"
                  value={guestHint}
                  onChange={(e) => setGuestHint(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="fs-file">Upload Clear Selfie (JPEG / PNG / WebP, max 5 MB)</label>
                <label
                  htmlFor="fs-file"
                  style={{
                    border: '1px dashed rgba(240,210,138,0.45)',
                    borderRadius: 14,
                    padding: '1.5rem',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: 'rgba(255,255,255,0.02)',
                  }}
                >
                  <Upload size={26} color="var(--gold-l)" style={{ margin: '0 auto 0.5rem' }} />
                  <div style={{ fontSize: '0.92rem' }}>
                    Tap to choose selfie or open mobile camera
                  </div>
                  <input
                    id="fs-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="user"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              {previewUrl && (
                <div style={{ marginBottom: '1rem', textAlign: 'center' }}>
                  <img
                    src={previewUrl}
                    alt="Uploaded selfie preview"
                    style={{
                      width: 120,
                      height: 120,
                      borderRadius: '50%',
                      objectFit: 'cover',
                      margin: '0 auto',
                      border: '2px solid var(--gold-l)',
                    }}
                  />
                </div>
              )}

              {errorMsg && (
                <p style={{ color: '#ff9d8f', fontSize: '0.88rem' }}>{errorMsg}</p>
              )}

              <button
                type="submit"
                className="btn btn-gold"
                style={{ width: '100%' }}
                disabled={loading}
              >
                <ScanFace size={16} /> {loading ? 'Matching Faces...' : 'Find My HD Photos'}
              </button>

              <p
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontSize: '0.78rem',
                  color: 'var(--muted)',
                  marginTop: '0.9rem',
                }}
              >
                <Lock size={14} color="var(--gold-l)" />
                Privacy Guarantee: Aapki selfie sirf RAM/memory me process hoti hai aur match ke
                turant baad wipe ho jaati hai.
              </p>
            </form>

            <div className="panel">
              <span className="eyebrow">Step 2 · Matched HD Photos</span>
              <h2 style={{ fontSize: '2rem', margin: '0.45rem 0 1rem' }}>
                Your <span className="it">Gallery</span>
              </h2>

              {!resultMeta ? (
                <p className="lead">
                  Selfie upload karke <strong>Find My HD Photos</strong> dabayein — aapke matches
                  yahan dikhenge.
                </p>
              ) : (
                <>
                  {resultMeta.note && (
                    <p
                      style={{
                        fontSize: '0.8rem',
                        color: 'var(--gold-l)',
                        background: 'rgba(240,210,138,0.08)',
                        border: 'var(--hair)',
                        borderRadius: 10,
                        padding: '0.65rem 0.85rem',
                      }}
                    >
                      <Sparkles size={13} style={{ display: 'inline', marginRight: 5 }} />
                      {resultMeta.note}
                    </p>
                  )}

                  {resultMeta.matches.length === 0 ? (
                    <p className="lead">Is album me koi matching photo nahi mili.</p>
                  ) : (
                    <div className="grid-2" style={{ marginTop: '1rem' }}>
                      {resultMeta.matches.map((m) => (
                        <article key={m.id} className="tilt" style={{ minWidth: 0 }}>
                          <figure>
                            <img src={m.thumbUrl || m.url} alt={m.title} loading="lazy" decoding="async" />
                          </figure>
                          <div className="body" style={{ minWidth: 0 }}>
                            <div className="match-head">
                              <h3>{m.title}</h3>
                              <span className="reel-tag match-badge">{m.similarity}% Match</span>
                            </div>
                            <p style={{ fontSize: '0.82rem' }}>{m.ceremony}</p>
                            <a
                              className="btn btn-gold btn-sm"
                              href={m.url}
                              download
                              style={{ width: '100%', marginTop: '0.75rem' }}
                            >
                              <Download size={14} /> Download HD
                            </a>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
