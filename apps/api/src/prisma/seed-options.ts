export function getSeedOptions(env: NodeJS.ProcessEnv) {
  const demoUsers = env.SEED_DEMO_USERS === 'true';
  if (demoUsers && env.NODE_ENV === 'production') {
    throw new Error('Demo accounts must not be seeded in production');
  }
  return { demoUsers };
}
