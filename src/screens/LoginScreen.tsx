import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom'; // ← НОВОЕ: useLocation
import './LoginScreen.css';

// ==========================================
// ТИПЫ
// ==========================================
interface AuthResponse {
  token: string;
  user: {
    id: number;
    email: string;
  };
}

interface ChallengeResponse {
  salt: string;
  challenge: string;
}

// ==========================================
// ШИФРОВАНИЕ
// ==========================================
const sha256 = async (data: string): Promise<string> => {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
};

// ==========================================
// API ФУНКЦИИ
// ==========================================

// Получение соли и челенджа для логина
const getLoginChallenge = async (email: string): Promise<ChallengeResponse> => {
  // --- ЗАГЛУШКА ---
  // return new Promise((resolve) => {
  //   setTimeout(() => {
  //     resolve({
  //       salt: 'mock-salt-12345',
  //       challenge: 'mock-challenge-67890',
  //     });
  //   }, 300);
  // });

  // --- РЕАЛЬНЫЙ POST ЗАПРОС ---
  try {
    const response = await fetch('https://api.ourdomain.com/auth/login/challenge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (!response.ok) throw new Error(`HTTP ошибка! Статус: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('Ошибка получения челенджа логина (POST):', error);
    throw error;
  }
};

// Логин
const loginUser = async (email: string, passwordHash: string): Promise<AuthResponse> => {
  // --- ЗАГЛУШКА ---
  // return new Promise((resolve, reject) => {
  //   setTimeout(() => {
  //     // Имитация: если email test@test.com — успех, иначе ошибка
  //     if (email === 'test@test.com') {
  //       resolve({
  //         token: 'mock-jwt-token-12345',
  //         user: { id: 1, email },
  //       });
  //     } else {
  //       reject(new Error('Неверный email или пароль'));
  //     }
  //   }, 500);
  // });

  // --- РЕАЛЬНЫЙ POST ЗАПРОС ---
  try {
    const response = await fetch('https://api.ourdomain.com/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, passwordHash }),
    });
    if (response.status === 401) {
      throw new Error('Неверный email или пароль');
    }
    if (!response.ok) throw new Error(`HTTP ошибка! Статус: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('Ошибка входа (POST):', error);
    throw error;
  }
};

// ==========================================
// КОМПОНЕНТ
// ==========================================
export default function LoginScreen() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleNavClick = (path: string) => {
    if (location.pathname !== path) navigate(path);
  };

  // ==========================================
  // ЛОГИКА ВХОДА
  // ==========================================
  const handleLogin = async () => {
    setLoginError('');

    // Валидация
    if (!email.trim()) {
      setLoginError('Введите email');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setLoginError('Некорректный email');
      return;
    }
    if (!password) {
      setLoginError('Введите пароль');
      return;
    }

    setIsLoggingIn(true);

    try {
      // Получаем salt + challenge
      const { salt, challenge } = await getLoginChallenge(email);

      // Хешируем пароль на клиенте
      const passwordHash = await sha256(password + salt + challenge);

      // Отправляем хеш (пароль открытым не покидает браузер)
      const result = await loginUser(email, passwordHash);

      // Сохраняем токен
      localStorage.setItem('token', result.token);
      localStorage.setItem('user', JSON.stringify(result.user));

      // Переходим на главную
      navigate('/');
    } catch (error: any) {
      console.error('Вход не удался:', error);
      setLoginError(error.message || 'Ошибка входа. Попробуйте позже.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoToRegister = () => {
    navigate('/register');
  };

  const handleForgotPassword = () => {
    // TODO: реализовать восстановление пароля
    alert('Функция восстановления пароля будет реализована позже');
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h1 className="auth-title">Вход</h1>

        <div className="input-group">
          <input
            type="email"
            className="auth-input"
            placeholder="Почта"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            disabled={isLoggingIn}
          />
        </div>

        <div className="input-group">
          <input
            type="password"
            className="auth-input"
            placeholder="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            disabled={isLoggingIn}
          />
        </div>

        {loginError && <div className="error-message">{loginError}</div>}

        <button
          className="auth-button login-button"
          onClick={handleLogin}
          disabled={isLoggingIn} // ← НОВОЕ
          style={{ opacity: isLoggingIn ? 0.7 : 1 }} // ← НОВОЕ
        >
          {isLoggingIn ? 'Вход...' : 'Войти'}
        </button>

        <div className="auth-links">
          <button className="auth-link" onClick={handleGoToRegister}>
            Зарегистрироваться
          </button>

          <button className="auth-link forgot-password" onClick={handleForgotPassword}>
            Забыли пароль?
          </button>
        </div>
      </div>

      {/* Нижняя панель навигации */}
      <nav className="bottom-nav">
        <button
          className={`nav-btn ${location.pathname === '/' ? 'active' : ''}`}
          onClick={() => handleNavClick('/')}
        >
          <span className="nav-icon">🏠</span>
          <span>Home</span>
        </button>

        <button
          className={`nav-btn ${location.pathname === '/search' ? 'active' : ''}`}
          onClick={() => handleNavClick('/search')}
        >
          <span className="nav-icon">🔍</span>
          <span>Search</span>
        </button>

        <button
          className={`nav-btn ${location.pathname === '/favorites' ? 'active' : ''}`}
          onClick={() => handleNavClick('/favorites')}
        >
          <span className="nav-icon">❤️</span>
          <span>Favorites</span>
        </button>

        <button
          className={`nav-btn ${location.pathname === '/login' ? 'active' : ''}`}
          onClick={() => handleNavClick('/login')}
        >
          <span className="nav-icon">👤</span>
          <span>Login</span>
        </button>
      </nav>
    </div>
  );
}