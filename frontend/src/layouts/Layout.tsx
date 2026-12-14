import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Navigation } from '../components/Navigation';
import "../styles/Layout.css";

export type LayoutContextType = {
  setTitle: (title: string) => void;
};

export function Layout() {
  const [title, setTitle] = useState("FoodTinder");

  return (
    <div className="main-container">
      <header>{title}</header>
      <main>
        <Outlet context={{ setTitle } satisfies LayoutContextType} />
      </main>

      <Navigation />
    </div>
  );
}
