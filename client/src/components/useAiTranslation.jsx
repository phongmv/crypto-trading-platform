import React, { useEffect, useState } from 'react';
import { apiJson } from '../utils/apiHelper';

// English text -> Vietnamese, shared by every card for the whole session.
const cache = new Map();

/**
 * Translate AI-written text when lang is 'vi'.
 * Returns tr(text), which gives the translation once it has arrived and the original text otherwise.
 */
export function useAiTranslation(texts, lang) {
  const [, setVersion] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const wanted = lang === 'vi'
    ? [...new Set(texts.filter((t) => typeof t === 'string' && t.trim() && !cache.has(t)))]
    : [];
  const missingKey = JSON.stringify(wanted);

  useEffect(() => {
    const missing = JSON.parse(missingKey);
    if (missing.length === 0) return undefined;

    let cancelled = false;
    setLoading(true);
    setError(null);

    apiJson('/api/translate', { method: 'POST', body: JSON.stringify({ texts: missing, target: 'vi' }) })
      .then((result) => {
        if (!result.ok) throw new Error(result.error || 'Translation failed');
        const out = result.data?.data?.texts || [];
        missing.forEach((text, i) => {
          if (out[i]) cache.set(text, out[i]);
        });
      })
      .catch((e) => {
        if (!cancelled) setError(e.message || 'Translation failed');
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
        setVersion((v) => v + 1);
      });

    return () => {
      cancelled = true;
      setLoading(false);
    };
  }, [missingKey]);

  /** Translated text when available, otherwise the original. */
  const tr = (text) => (lang === 'vi' && typeof text === 'string' && cache.has(text) ? cache.get(text) : text);

  return {
    tr,
    translating: lang === 'vi' && loading,
    translateError: lang === 'vi' ? error : null,
  };
}

/** Small line showing translation progress or failure. */
export function TranslationStatus({ translating, translateError }) {
  if (translating) {
    return <p className="text-xs text-galaxy-muted italic">Đang dịch sang tiếng Việt...</p>;
  }
  if (translateError) {
    return <p className="text-xs text-galaxy-magenta">Không dịch được: {translateError}</p>;
  }
  return null;
}
