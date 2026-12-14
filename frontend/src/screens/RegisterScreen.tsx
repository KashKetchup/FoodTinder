import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useOutletContext } from 'react-router-dom';
import type { LayoutContextType } from '../layouts/Layout';
import { sha256 } from 'js-sha256';
import '../styles/RegisterScreen.css';
import '../styles/LoginScreen.css';

interface loginData {
  state_flag: number;
  salt: string;
  challenge: string;
};

interface registerData {
  state_flag: number;
  salt: string;
};

export default function RegisterScreen() {
  const { setTitle } = useOutletContext<LayoutContextType>();

  useEffect(() => {
    setTitle('Регистрация');
  }, [setTitle]);
  const navigate = useNavigate();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const redirect = searchParams.get("redirect") || "";

  // Регистрация
  const handleRegister = async () => {
    if (login.length >= 4 && login.length <= 16 && password.length >= 8
        && /^[A-Za-z0-9_]{4,16}$/.test(login) && /^[A-Aa-z0-9_]{8,}$/) {
          const serverData: registerData = await fetch("/backend/register")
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
          const requestOptions = {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                login: login,
                pass: saltedPass,
              })
          };
          const status = await fetch('/backend/register', requestOptions)
            .then(response => response.json());
          if (status.state_flag === 0) {
            alert("Ошибка сервера");
            return;
          }
          if (status.user_exist === 0) {
            alert("Этот логин уже занят");
            return;
          }
          handleLogin();
        }
  };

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

  // Переход на страницу входа
  const handleGoToLogin = () => {
    navigate(`/login?redirect=${redirect}`);
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <span className="checked-wrapper">
            <input
              type="text"
              className="auth-input checked-value"
              placeholder="Логин"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              pattern='[A-Za-z0-9_]{4,16}'
              required/>
          <span className="checked-hint">Длина должна быть от 4 до 16, разрешены символы A-Za-z0-9_.</span>
      </span>
      <span className="checked-wrapper">
            <input
              type="password"
              className="auth-input checked-value"
              placeholder="Пароль"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              pattern="[A-Za-z0-9_]{8,}"
              required/>
          <span className="checked-hint">Длина должна быть не меньше 8, разрешены символы A-Za-z0-9_.</span>
      </span>

      <button className="auth-button register-button" onClick={handleRegister}>
        Зарегистрироваться
      </button>

      <div className="auth-links">
        <button className="auth-link" onClick={handleGoToLogin}>
          Уже есть аккаунт? Войти
        </button>
      </div>
    </div>
    </div>
  );
}