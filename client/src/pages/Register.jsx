import AuthForm from '../components/AuthForm.jsx';

export default function Register() {
  return (
    <AuthForm
      key="register"
      mode="register"
      title="Реєстрація"
      submitLabel="Створити запис"
      redirectTo="/profile"
      switchText="Уже є обліковий запис?"
      switchLabel="Увійти"
      switchTo="/login"
    />
  );
}
