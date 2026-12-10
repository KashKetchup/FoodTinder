import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './RegisterScreen.css';

// ==========================================
// ТИПЫ
// ==========================================
interface UserProfile {
  name?: string;
  height_cm?: number;
  weight_kg?: number;
}

interface AuthResponse {
  token: string;
  user: {
    id: number;
    email: string;
  };
}

// ← НОВОЕ: ответ сервера с солью и челенджем
interface ChallengeResponse {
  salt: string;
  challenge: string;
}

// ==========================================
// ШИФРОВАНИЕ
// ==========================================

// SHA-256 хеширование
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

// Получение соли и челенджа от сервера
const getChallenge = async (email: string): Promise<ChallengeResponse> => {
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
    const response = await fetch('https://api.ourdomain.com/auth/register/challenge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (!response.ok) throw new Error(`HTTP ошибка! Статус: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('Ошибка получения челенджа (POST):', error);
    throw error;
  }
};

// Регистрация
const registerUser = async (email: string, passwordHash: string): Promise<AuthResponse> => {
  // --- ЗАГЛУШКА ---
  // return new Promise((resolve) => {
  //   setTimeout(() => {
  //     resolve({
  //       token: 'mock-jwt-token-12345',
  //       user: { id: 1, email },
  //     });
  //   }, 500);
  // });

  // --- РЕАЛЬНЫЙ POST ЗАПРОС ---
  try {
    const response = await fetch('https://api.ourdomain.com/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, passwordHash }),
    });
    if (!response.ok) throw new Error(`HTTP ошибка! Статус: ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('Ошибка регистрации (POST):', error);
    throw error;
  }
};

// POST (онбординг)
const saveUserProfile = async (token: string, profile: UserProfile): Promise<boolean> => {
  // --- ЗАГЛУШКА ---
  // return new Promise((resolve) => {
  //   setTimeout(() => {
  //     console.log('Профиль сохранён (заглушка):', profile);
  //     resolve(true);
  //   }, 300);
  // });

  try {
    const response = await fetch('https://api.ourdomain.com/profile', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(profile),
    });
    if (!response.ok) throw new Error(`HTTP ошибка! Статус: ${response.status}`);
    return true;
  } catch (error) {
    console.error('Ошибка сохранения профиля (POST):', error);
    throw error;
  }
};

// ==========================================
// КОМПОНЕНТ
// ==========================================
export default function RegisterScreen() {
  const navigate = useNavigate();
  const location = useLocation();

  const [step, setStep] = useState<'register' | 'name' | 'body'>('register');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [registerError, setRegisterError] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  const [name, setName] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [onboardingError, setOnboardingError] = useState('');

  const [authToken, setAuthToken] = useState<string | null>(null);

  const handleNavClick = (path: string) => {
    if (location.pathname !== path) navigate(path);
  };

  // ==========================================
  // РЕГИСТРАЦИЯ С СОЛЬЮ И ЧЕЛЕНДЖЕМ
  // ==========================================
  const handleRegister = async () => {
    setRegisterError('');

    // Валидация
    if (!email.trim()) {
      setRegisterError('Введите email');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setRegisterError('Некорректный email');
      return;
    }
    if (password.length < 6) {
      setRegisterError('Пароль должен быть не менее 6 символов');
      return;
    }
    if (password !== confirmPassword) {
      setRegisterError('Пароли не совпадают');
      return;
    }

    setIsRegistering(true);

    try {
      // Получаем соль и челендж
      const { salt, challenge } = await getChallenge(email);

      // Хешируем пароль на клиенте
      // SHA256(password + salt + challenge)
      const passwordHash = await sha256(password + salt + challenge);

      // Отправляем хеш
      const result = await registerUser(email, passwordHash);

      // Сохраняем токен и данные пользователя
      localStorage.setItem('token', result.token);
      localStorage.setItem('user', JSON.stringify(result.user));
      setAuthToken(result.token);

      // Переходим к онбордингу
      setStep('name');
    } catch (error: any) {
      console.error('Регистрация не удалась:', error);
      setRegisterError(error.message || 'Ошибка регистрации. Попробуйте позже.');
    } finally {
      setIsRegistering(false);
    }
  };

  // ==========================================
  // ОНБОРДИНГ
  // ==========================================

  // ИМЯ (опционально)
  const handleNameNext = async () => {
    await saveProfileAndProceed({ name: name.trim() || undefined });
  };

  const handleNameSkip = async () => {
    await saveProfileAndProceed({});
  };

  // РОСТ И ВЕС (опционально)
  const handleBodyNext = async () => {
    setOnboardingError('');

    const heightNum = height ? parseInt(height, 10) : undefined;
    const weightNum = weight ? parseInt(weight, 10) : undefined;

    if (heightNum && (heightNum < 100 || heightNum > 250)) {
      setOnboardingError('Рост должен быть от 100 до 250 см');
      return;
    }
    if (weightNum && (weightNum < 30 || weightNum > 300)) {
      setOnboardingError('Вес должен быть от 30 до 300 кг');
      return;
    }

    await saveProfileAndProceed({
      height_cm: heightNum,
      weight_kg: weightNum,
    });
  };

  const handleBodySkip = async () => {
    await saveProfileAndProceed({});
  };

  const saveProfileAndProceed = async (profileData: UserProfile) => {
    if (!authToken) {
      console.error('Нет токена, невозможно сохранить профиль');
      navigate('/');
      return;
    }

    try {
      await saveUserProfile(authToken, profileData);
    } catch (error) {
      console.error('Не удалось сохранить профиль, но продолжаем:', error);
    } finally {
      navigate('/');
    }
  };

  // ==========================================
  // РЕНДЕР
  // ==========================================
  return (
    <div className="auth-container">
      <div className="auth-box">
        {step !== 'register' && (
          <div className="onboarding-progress">
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: step === 'name' ? '50%' : '100%' }}
              ></div>
            </div>
            <span className="progress-text">
              Шаг {step === 'name' ? '1' : '2'} из 2
            </span>
          </div>
        )}

        {/* РЕГИСТРАЦИЯ */}
        {step === 'register' && (
          <>
            <h1 className="auth-title">Регистрация</h1>

            <div className="input-group">
              <input
                type="email"
                className="auth-input"
                placeholder="Почта"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRegister()}
                disabled={isRegistering}
              />
            </div>

            <div className="input-group">
              <input
                type="password"
                className="auth-input"
                placeholder="Пароль"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRegister()}
                disabled={isRegistering}
              />
            </div>

            <div className="input-group">
              <input
                type="password"
                className="auth-input"
                placeholder="Повторите пароль"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRegister()}
                disabled={isRegistering}
              />
            </div>

            {registerError && <div className="error-message">{registerError}</div>}

            <button
              className="auth-button register-button"
              onClick={handleRegister}
              disabled={isRegistering}
              style={{ opacity: isRegistering ? 0.7 : 1 }}
            >
              {isRegistering ? 'Регистрация...' : 'Зарегистрироваться'}
            </button>

            <div className="auth-links">
              <button className="auth-link" onClick={() => navigate('/login')}>
                Уже есть аккаунт? Войти
              </button>
            </div>
          </>
        )}

        {/* ИМЯ */}
        {step === 'name' && (
          <>
            <h1 className="auth-title">Как вас зовут?</h1>
            <p className="onboarding-subtitle">
              Это необязательно, но нам будет приятно обращаться к вам по имени
            </p>

            <div className="input-group">
              <input
                type="text"
                className="auth-input"
                placeholder="Ваше имя"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleNameNext()}
              />
            </div>

            <div className="onboarding-buttons">
              <button className="skip-button" onClick={handleNameSkip}>
                Пропустить
              </button>
              <button className="auth-button next-button" onClick={handleNameNext}>
                Далее
              </button>
            </div>
          </>
        )}

        {/* РОСТ И ВЕС */}
        {step === 'body' && (
          <>
            <h1 className="auth-title">Расскажите о себе</h1>
            <p className="onboarding-subtitle">
              Это поможет нам точнее подбирать порции и калории
            </p>

            <div className="input-group">
              <input
                type="number"
                className="auth-input"
                placeholder="Рост (см)"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                min={100}
                max={250}
              />
            </div>

            <div className="input-group">
              <input
                type="number"
                className="auth-input"
                placeholder="Вес (кг)"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                min={30}
                max={300}
              />
            </div>

            {onboardingError && <div className="error-message">{onboardingError}</div>}

            <div className="onboarding-buttons">
              <button className="skip-button" onClick={handleBodySkip}>
                Пропустить
              </button>
              <button className="auth-button next-button" onClick={handleBodyNext}>
                Завершить
              </button>
            </div>
          </>
        )}
      </div>

      <nav className="bottom-nav">
        <button className={`nav-btn ${location.pathname === '/' ? 'active' : ''}`} onClick={() => handleNavClick('/')}>
          <span className="nav-icon">🏠</span><span>Home</span>
        </button>
        <button className={`nav-btn ${location.pathname === '/search' ? 'active' : ''}`} onClick={() => handleNavClick('/search')}>
          <span className="nav-icon">🔍</span><span>Search</span>
        </button>
        <button className={`nav-btn ${location.pathname === '/favorites' ? 'active' : ''}`} onClick={() => handleNavClick('/favorites')}>
          <span className="nav-icon">❤️</span><span>Favorites</span>
        </button>
        <button className={`nav-btn ${location.pathname === '/login' ? 'active' : ''}`} onClick={() => handleNavClick('/login')}>
          <span className="nav-icon">👤</span><span>Login</span>
        </button>
      </nav>
    </div>
  );
}