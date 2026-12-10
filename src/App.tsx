import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomeScreen from './screens/HomeScreen';
import SearchScreen from './screens/SearchScreen';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import FavoriteScreen from './screens/FavoriteScreen';

import './styles/BottomNav.css';


export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/search" element={<SearchScreen />} />
        <Route path="/login" element={<LoginScreen />} />
        <Route path="/register" element={<RegisterScreen />} />
        <Route path="/favorites" element={<FavoriteScreen/>}/>
        {/* Страница не найдена*/}
        <Route path="*" element={<div style={{padding: '20px', textAlign: 'center'}}>Страница не найдена (404)</div>} />
      </Routes>
    </BrowserRouter>
  );
}