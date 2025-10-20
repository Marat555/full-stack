import React, { useEffect } from "react";
import { BrowserRouter, Route, Routes, Navigate, Link } from "react-router-dom";
import Login from "./components/Login";
import PollList from "./components/PollList";
import PollDetails from "./components/PollDetails";
import PollResults from "./components/PollResults";
import Register from "./components/Register";
import { AuthProvider, useAuth } from "./AuthContext";
import "./App.css";

const PrivateRoute: React.FC<{ children: React.JSX.Element }> = ({ children }) => {

  const { token } = useAuth();
  return token ? children : <Navigate to="/login" />;
};

function App() {
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const root = document.documentElement;
    if (savedTheme === 'dark') root.classList.add('theme-dark');
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <SiteHeader />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={
            <PrivateRoute>
              <PollList />
            </PrivateRoute>
          } />
          <Route path="/poll/:pollId" element={
            <PrivateRoute>
              <PollDetails />
            </PrivateRoute>
          }/>
          <Route path="/poll/:pollId/results" element={
            <PrivateRoute>
              <PollResults />
            </PrivateRoute>
          }/>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

const SiteHeader: React.FC = () => {
  const { token, logout } = useAuth();
  const toggleTheme = () => {
    const root = document.documentElement;
    const isDark = root.classList.toggle('theme-dark');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  };
  return (
    <header style={{
      position: 'sticky', top: 0, zIndex: 50, backdropFilter: 'saturate(1.2) blur(6px)',
      background: 'var(--glass)', borderBottom: '1px solid var(--border)'
    }}>
      <div style={{
        maxWidth: 980, margin: '0 auto', padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between'
      }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#111827' }}>
          <span style={{
            width: 28, height: 28, borderRadius: 8,
            background: 'linear-gradient(135deg,#6366f1,#8b5cf6)'
          }} />
          Polling System
        </Link>
        <nav style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={toggleTheme}>Тема</button>
          {!token && (
            <>
              <Link to="/login">Вход</Link>
              <Link to="/register">Регистрация</Link>
            </>
          )}
          {token && (
            <button onClick={logout}>Выйти</button>
          )}
        </nav>
      </div>
    </header>
  );
};
