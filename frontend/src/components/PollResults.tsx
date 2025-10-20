import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';

const PollResults: React.FC = () => {
  const { pollId } = useParams<{ pollId: string }>();
  const [results, setResults] = useState<{ [key: string]: number }>({});
  const [voters, setVoters] = useState<{ email: string; option: string }[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(`/polls/${pollId}/results`)
      .then(res => {
        if (!res.ok) throw new Error('Не удалось загрузить результаты');
        return res.json();
      })
      .then(data => { setResults(data.results); if (data.voters) setVoters(data.voters) })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [pollId]);

  if (loading) return <div className="container"><div className="skeleton" style={{width:'50%'}}></div></div>;
  if (error) return <div className="container"><div className="error">{error}</div></div>;

  const entries = Object.entries(results);
  const total = entries.reduce((acc, [, n]) => acc + n, 0);

  return (
    <div className="container">
      <h2>Результаты опроса: {pollId}</h2>
      {entries.length === 0 && <div className="muted">Пока нет голосов</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {entries.map(([opt, count]) => {
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <div key={opt}>
              <div className="space-between" style={{ marginBottom: 6 }}>
                <div>{opt}</div>
                <div className="muted">{count} · {pct}%</div>
              </div>
              <div className="bar-track" aria-hidden>
                <div className="bar-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="muted" style={{ marginTop: 8 }}>Всего голосов: {total}</div>
      {voters && (
        <div style={{ marginTop: 16 }}>
          <h3>Голосовавшие</h3>
          <ul>
            {voters.map((v, i) => (
              <li key={i} className="muted">{v.email} — {v.option}</li>
            ))}
          </ul>
        </div>
      )}
      <div style={{ marginTop: 16 }}>
        <Link to={`/poll/${pollId}`}>Вернуться к опросу</Link>
        <br />
        <Link to="/">К списку опросов</Link>
      </div>
    </div>
  );
};

export default PollResults;


