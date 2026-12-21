import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, RequireAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import Dishes from './pages/Dishes.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Menu from './pages/Menu.jsx';
import Pantry from './pages/Pantry.jsx';
import Profile from './pages/Profile.jsx';
import Register from './pages/Register.jsx';
import ShoppingList from './pages/ShoppingList.jsx';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<RequireAuth />}>
            <Route path="/profile" element={<Profile />} />
            <Route path="/menu" element={<Menu />} />
            <Route path="/shopping" element={<ShoppingList />} />
            <Route path="/pantry" element={<Pantry />} />
            <Route path="/dishes" element={<Dishes />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
