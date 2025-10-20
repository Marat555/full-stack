import React, { useState } from "react";
import { useAuth } from "../AuthContext";
import { useNavigate, Link } from "react-router-dom";

const Login: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const response = await fetch("/login", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({ email, password }),
    });
    if (response.ok) {
      const data = await response.json();
      login(data.accessToken);
      navigate("/");
    } else {
      const text = await response.text();
      setError(text || "Ошибка входа");
    }
    setLoading(false);
  };

  return (
    <div className="container">
      <h2>Вход</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="name@example.com"
          inputMode="email"
          autoComplete="email"
          pattern="^[^\s@]+@[^\s@]+\.[^\s@]+$"
          title="Введите корректный email"
          required
        />
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Пароль" required/>
        <button type="submit" disabled={loading}>{loading ? 'Входим…' : 'Войти'}</button>
      </form>
      {error && <div className="error" style={{marginTop:8}}>{error}</div>}
      <p>Нет аккаунта? <Link to="/register">Зарегистрироваться</Link></p>
    </div>
  );
};

export default Login;
