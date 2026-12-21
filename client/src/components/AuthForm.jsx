import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import Button from './Button.jsx';
import Card from './Card.jsx';
import Field from './Field.jsx';
import Message from './Message.jsx';

export default function AuthForm({ mode, title, submitLabel, redirectTo, switchText, switchLabel, switchTo }) {
  const { isLoggedIn, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (isLoggedIn) return <Navigate to={redirectTo} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signIn(mode, { email, password });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Card className="mx-auto max-w-sm">
      <h1 className="text-2xl font-bold">{title}</h1>
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <Field
          label="Електронна пошта"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label="Пароль (від 8 символів)"
          type="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Message>{error}</Message>
        <Button type="submit" disabled={busy} className="w-full">
          {submitLabel}
        </Button>
      </form>
      <p className="mt-4 text-sm text-cocoa-soft">
        {switchText}{' '}
        <Link to={switchTo} className="font-medium text-terracotta underline">
          {switchLabel}
        </Link>
      </p>
    </Card>
  );
}
