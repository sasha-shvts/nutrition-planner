import AuthForm from '../components/AuthForm.jsx';

export default function Login() {
  return (
    <AuthForm
      key="login"
      mode="login"
      title="Вхід"
      submitLabel="Увійти"
      redirectTo="/"
      switchText="Ще немає облікового запису?"
      switchLabel="Зареєструватися"
      switchTo="/register"
    />
  );
}
