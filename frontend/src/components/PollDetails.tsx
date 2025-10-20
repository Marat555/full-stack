import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';

interface Poll {
  question: string;
  options: string[];
  anonymous?: boolean;
}

const PollDetails: React.FC = () => {
  const { pollId } = useParams<{ pollId: string }>();
  const [poll, setPoll] = useState<Poll | null>(null);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { token } = useAuth();

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(`/polls/${pollId}`)
      .then(res => {
        if (!res.ok) throw new Error('Не удалось загрузить опрос');
        return res.json();
      })
      .then(data => setPoll(data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [pollId]);

  const vote = () => {
    if (!selected) {
      alert('Выберите вариант');
      return;
    }
    fetch(`/polls/${pollId}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { 'Authorization': `Bearer ${token}` } : {}) },
      body: JSON.stringify({ option: selected })
    }).then(() => alert('Голос учтен'));
  };

  if (loading) return <div className="container"><div className="skeleton" style={{width:'60%'}}></div></div>;
  if (error) return <div className="container"><div className="error">{error}</div></div>;
  if (!poll) return <div className="container"><div className="error">Опрос не найден</div></div>;

  return (
    <div className="container">
      <h2>{poll.question}</h2>
      {poll.anonymous === false && (
        <div className="muted" style={{marginBottom:10}}>Голоса публичные: увидим, кто голосовал</div>
      )}
      {poll.options.map(opt => (
        <div key={opt}>
          <input
            type="radio"
            name="vote"
            value={opt}
            checked={selected === opt}
            onChange={() => setSelected(opt)}
          />
          {opt}
        </div>
      ))}
      <button onClick={vote}>Проголосовать</button>
      <div><Link to={`/poll/${pollId}/results`}>Посмотреть результаты</Link></div>
      <div><Link to="/">Вернуться к списку опросов</Link></div>
    </div>
  );
};

export default PollDetails;


