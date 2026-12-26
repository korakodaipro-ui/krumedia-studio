import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminFirestore } from '@/lib/firebaseAdmin';
import { DEFAULT_LESSONS } from '@/lib/seedData';

const SEED_LESSON_IDS = new Set(DEFAULT_LESSONS.map((l) => l.id));
const localFallbackDelta = new Map<string, number>();
const recentHits = new Map<string, number>();

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { lessonId?: unknown };
    const rawId = typeof body?.lessonId === 'string' ? body.lessonId.trim() : '';

    if (!rawId || rawId.length > 128 || !/^[a-zA-Z0-9_-]+$/.test(rawId)) {
      return NextResponse.json({ ok: false, error: 'Invalid lessonId' }, { status: 400 });
    }

    // Soft per-IP rate limit (5s window per lesson) to prevent spam refreshes
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const hitKey = `${ip}:${rawId}`;
    const nowMs = Date.now();
    const lastHit = recentHits.get(hitKey) || 0;
    if (nowMs - lastHit < 5000) {
      return NextResponse.json({ ok: true, deduped: true });
    }
    recentHits.set(hitKey, nowMs);
    if (recentHits.size > 2000) {
      recentHits.clear();
    }

    const nowIso = new Date().toISOString();
    const adminDb = getAdminFirestore();

    if (adminDb) {
      try {
        const lessonSnap = await adminDb.collection('lessons').doc(rawId).get();
        if (lessonSnap.exists) {
          if (lessonSnap.data()?.published !== true) {
            return NextResponse.json({ ok: false, error: 'Lesson not published' }, { status: 404 });
          }
        } else if (!SEED_LESSON_IDS.has(rawId)) {
          return NextResponse.json({ ok: false, error: 'Lesson not found' }, { status: 404 });
        }
        const ref = adminDb.collection('lessonStats').doc(rawId);
        await ref.set(
          {
            views: FieldValue.increment(1),
            lastViewedAt: nowIso,
          },
          { merge: true },
        );
        const snap = await ref.get();
        const liveViews = Number(snap.data()?.views || 1);
        return NextResponse.json({ ok: true, persisted: true, views: liveViews });
      } catch {
        // Graceful fallback when running locally without GCP ADC credentials
      }
    }

    const nextDelta = (localFallbackDelta.get(rawId) || 0) + 1;
    localFallbackDelta.set(rawId, nextDelta);
    return NextResponse.json({ ok: true, persisted: false, views: nextDelta });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed request' }, { status: 400 });
  }
}
