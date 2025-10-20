import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from "../AuthContext";

interface Poll {
  id: string;
  question: string;
  options: string[];
  anonymous?: boolean;
}

const PollList: React.FC = () => {
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [anonymous, setAnonymous] = useState(true);
  const { logout, token } = useAuth();

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch('/polls/')
      .then(res => {
        if (!res.ok) throw new Error('Не удалось загрузить список опросов');
        return res.json();
      })
      .then(data => setPolls(data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const addOption = () => setOptions([...options, '']);

  const changeOption = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const createPoll = () => {
    if (!question.trim() || options.some(o => !o.trim())) {
      alert('Заполните вопрос и варианты');
      return;
    }
    const poll: Poll = {
      id: Date.now().toString(),
      question: question.trim(),
      options: options.map(o => o.trim()),
      anonymous
    };
    fetch('/polls/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      },
      body: JSON.stringify(poll)
    }).then(() => {
      setPolls([...polls, poll]);
      setQuestion('');
      setOptions(['', '']);
      setAnonymous(true);
    });
  };

  return (
    <div className="container">
      <div className="space-between">
        <h1>Опросы</h1>
        <button onClick={logout}>Выйти</button>
      </div>

      {loading && <div className="skeleton" style={{width:'70%'}}></div>}
      {error && <div className="error">{error}</div>}
      <ul>
        {polls.map(poll => (
          <li key={poll.id} style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:12}}>
            <Link to={`/poll/${poll.id}`}>{poll.question || poll.id}</Link>
            <button
              onClick={async () => {
                if (!confirm('Удалить опрос?')) return;
                const res = await fetch(`/polls/${poll.id}`, {
                  method: 'DELETE',
                  headers: {
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                  }
                });
                if (res.ok) setPolls(polls.filter(p => p.id !== poll.id));
              }}
            >Удалить</button>
          </li>
        ))}
      </ul>

      <h2>Создать новый опрос</h2>
      <input
        type="text"
        placeholder="Вопрос"
        value={question}
        onChange={e => setQuestion(e.target.value)}
        style={{ width: '100%', marginBottom: '10px' }}
      />
      <label style={{display:'flex', alignItems:'center', gap:8, margin:'6px 0 10px'}}>
        <input type="checkbox" checked={anonymous} onChange={e => setAnonymous(e.target.checked)} />
        Анонимный опрос
      </label>
      {options.map((opt, i) => (
        <input
          key={i}
          type="text"
          placeholder={`Вариант ${i + 1}`}
          value={opt}
          onChange={e => changeOption(i, e.target.value)}
          style={{ width: '100%', marginBottom: '5px' }}
        />
      ))}
      <div className="row">
        <button onClick={addOption}>Добавить вариант</button>
        <button onClick={createPoll}>
          Создать опрос
        </button>
      </div>
    </div>
  );
};

export default PollList;



