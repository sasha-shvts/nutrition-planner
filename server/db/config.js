export function connectionConfig(url) {
  if (!url || !/^postgres(ql)?:\/\//.test(url)) {
    throw new Error(
      'У server/.env немає правильного DATABASE_URL. Рядок має починатися з postgresql://',
    );
  }
  // Neon вимагає захищене з’єднання з перевіркою сертифіката
  return { connectionString: url.replace('sslmode=require', 'sslmode=verify-full') };
}
