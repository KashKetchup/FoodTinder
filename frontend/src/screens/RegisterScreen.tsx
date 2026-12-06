import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sha256 } from 'js-sha256';
import { Navigation } from '../components/Navigation.tsx';
import './RegisterScreen.css';

interface registerData {
  state_flag: number;
  salt: string;
};

export default function RegisterScreen() {
  const navigate = useNavigate();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');

  // Регистрация
  const handleRegister = async () => {
    if (login.length !== 0 && password.length !== 0) {
          const serverData: registerData = JSON.parse(
            await fetch("/backend/register")
            .then((response) => {
              return response.json();
            })
            .catch((error) => {
              console.error('Ошибка загрузки рецептов:', error);
            }));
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
          const status = JSON.parse(
            await fetch('/backend/register', requestOptions)
            .then(response => response.json()));
        }
  };

  // Переход на страницу входа
  const handleGoToLogin = () => {
    navigate('/login');
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h1 className="auth-title">Регистрация</h1>
        
        <div className="input-group">
          <input
            type="text"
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

        <button className="auth-button register-button" onClick={handleRegister}>
          Зарегистрироваться
        </button>

        <div className="auth-links">
          <button className="auth-link" onClick={handleGoToLogin}>
            Уже есть аккаунт? Войти
          </button>
        </div>
      </div>
      <Navigation />
    </div>
  );
}