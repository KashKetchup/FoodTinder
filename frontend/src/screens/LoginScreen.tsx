import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useOutletContext } from 'react-router-dom';
import type { LayoutContextType } from '../layouts/Layout';
import { sha256 } from 'js-sha256';
import '../styles/LoginScreen.css';

interface loginData {
  state_flag: number;
  salt: string;
  challenge: string;
};

export default function LoginScreen() {
  const { setTitle } = useOutletContext<LayoutContextType>();

  useEffect(() => {
    setTitle('Вход');
  }, [setTitle]);
  const navigate = useNavigate();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const redirect = searchParams.get("redirect") || "";

  // Вход в акаунт
  const handleLogin = async () => {
    if (login.length !== 0 && password.length !== 0) {
      const serverData: loginData = await fetch("/backend/login")
        .then((response) => {
          return response.json();
        })
        .catch((error) => {
          console.error('Ошибка загрузки рецептов:', error);
        });
      if (serverData.state_flag === 0) {
        console.log("Login error");
        return;
      }
      const saltedPass = sha256(password + serverData.salt);
      const clientChallenge = sha256(Math.random().toString(36));
      const passHash = sha256(saltedPass + clientChallenge + serverData.challenge);
      const requestOptions = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            servChallenge: serverData.challenge,
            login: login,
            password: passHash,
            clientChallenge: clientChallenge,
          })
      };
      const status = await fetch('/backend/login', requestOptions)
        .then(response => response.json());
      if (status.state_flag === 0) {
        alert("Ошибка сервера");
        return;
      }
      if (status.enter_flag === 0) {
        alert("Неверный логин или пароль");
        return;
      }
      navigate(redirect.length === 0 ? "/recipes" : redirect);
    }
  };

  // Переход на страницу регистрации
  const handleGoToRegister = () => {
    navigate(`/register?redirect=${redirect}`);
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
          <input
            type="input"
            className="auth-input"
            placeholder="Логин"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
          />

          <input
            type="password"
            className="auth-input"
            placeholder="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

        <button className="auth-button login-button" onClick={handleLogin}>
          Войти
        </button>

        <div className="auth-links">
          <button className="auth-link" onClick={handleGoToRegister}>
            Зарегистрироваться
          </button>
        </div>
      </div>
    </div>
  );
}