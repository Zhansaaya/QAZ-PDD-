import { useState } from 'react';
import { Play } from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { useStore } from '../state/store';
import { useSession } from '../state/session';
import { poolFor } from '../lib/quiz';
import { navigate } from '../router';
import type { CategoryId, QuizMode, QuizScope, QuizSettings } from '../types';
import { Button, Card, PageHeader, Segmented, categoryName, useT } from './ui';
import { TYPE_KEY } from '../i18n';

export function QuizSetup() {
  const { state } = useStore();
  const { setPendingSettings } = useSession();
  const tr = useT();
  const [count, setCount] = useState<QuizSettings['count']>(10);
  const [mode, setMode] = useState<QuizMode>('mixed');
  const [scope, setScope] = useState<QuizScope>('all');
  const [category, setCategory] = useState<CategoryId>('warning');

  const settings: QuizSettings = { count, mode, scope, category: scope === 'category' ? category : undefined };
  const pool = poolFor(settings, state.progress);
  const n = count === 'all' ? pool.length : Math.min(count, pool.length);

  const start = () => {
    setPendingSettings(settings);
    navigate(`/quiz/run?t=${Date.now()}`);
  };

  return (
    <div>
      <PageHeader title={tr('quiz_title')} />
      <Card className="mx-auto max-w-2xl space-y-7 p-6 sm:p-8">
        <section>
          <h2 className="mb-3 text-sm font-semibold text-slate-900">{tr('quizCount')}</h2>
          <Segmented<QuizSettings['count']>
            value={count}
            onChange={setCount}
            testId="quiz-count"
            options={[
              { value: 10, label: '10' },
              { value: 20, label: '20' },
              { value: 30, label: '30' },
              { value: 50, label: '50' },
              { value: 'all', label: tr('allSigns') },
            ]}
          />
        </section>
        <section>
          <h2 className="mb-3 text-sm font-semibold text-slate-900">{tr('quizType')}</h2>
          <Segmented<QuizMode>
            value={mode}
            onChange={setMode}
            testId="quiz-mode"
            options={(['mixed', 'image-meaning', 'meaning-image', 'image-kz', 'image-ru'] as QuizMode[]).map((m) => ({
              value: m,
              label: tr(TYPE_KEY[m]),
            }))}
          />
        </section>
        <section>
          <h2 className="mb-3 text-sm font-semibold text-slate-900">{tr('quizScope')}</h2>
          <Segmented<QuizScope>
            value={scope}
            onChange={setScope}
            testId="quiz-scope"
            options={[
              { value: 'all', label: tr('scope_all') },
              { value: 'category', label: tr('scope_category') },
              { value: 'unlearned', label: tr('scope_unlearned') },
              { value: 'mistakes', label: tr('scope_mistakes') },
            ]}
          />
          {scope === 'category' && (
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryId)}
              className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500"
              data-testid="quiz-category"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {categoryName(c.id, state.lang)}
                </option>
              ))}
            </select>
          )}
        </section>
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            {pool.length > 0 ? (
              <>
                {tr('poolSize')}: <b className="text-slate-800" data-testid="pool-size">{pool.length}</b> · {tr('question')}: <b className="text-slate-800">{n}</b>
              </>
            ) : (
              <span className="text-amber-700">{tr('emptyPool')}</span>
            )}
          </p>
          <Button variant="primary" onClick={start} disabled={pool.length === 0} data-testid="btn-start-quiz">
            <Play size={18} /> {tr('start')}
          </Button>
        </div>
      </Card>
    </div>
  );
}
