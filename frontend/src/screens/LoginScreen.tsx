import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { sha256 } from 'js-sha256';
import { Navigation } from '../components/Navigation.tsx';
import './LoginScreen.css';

interface loginData {
  state_flag: number;
  salt: string;
  challenge: string;
};

export default function LoginScreen() {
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
      //TODO
      const clientChallenge = "abcdefghijklmnopqrstuvwxyz012345";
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

  // Восстановление пароля
  const handleForgotPassword = () => {
    alert('Функция восстановления пароля будет реализована позже');
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h1 className="auth-title">Вход</h1>
        
        <div className="input-group">
          <input
            type="input"
            className="auth-input"
            placeholder="Логин"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
          />
        </div>

        <div className="input-group">
          <input
            type="password"
            className="auth-input"
            placeholder="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button className="auth-button login-button" onClick={handleLogin}>
          Войти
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
     <Navigation />
    </div>
  );
}